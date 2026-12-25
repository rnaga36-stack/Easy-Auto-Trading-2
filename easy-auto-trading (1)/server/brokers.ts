import os from 'node:os';
import {
  getRedirectUri,
  sha256Hex,
  type BrokerId,
  type BrokerSessionEntry,
} from './oauthHelpers.ts';
import { ALL_BLUECHIP_STOCKS } from '../src/data/sectors/index.ts';

interface AutoNetworkIdentity {
  localIp: string;
  publicIp: string;
  macAddress: string;
}

const PUBLIC_IP_TTL_MS = 5 * 60 * 1000;
let cachedPublicIp: { value: string; expiresAt: number } | null = null;

function detectLocalNetwork(): { localIp: string; macAddress: string } {
  try {
    const interfaces = os.networkInterfaces();
    for (const entries of Object.values(interfaces)) {
      if (!entries) continue;
      for (const info of entries) {
        if (info.family === 'IPv4' && !info.internal && info.address) {
          return {
            localIp: info.address,
            macAddress:
              info.mac && info.mac !== '00:00:00:00:00:00'
                ? info.mac
                : '00:00:00:00:00:00',
          };
        }
      }
    }
  } catch {
    // Fallback below if network interface lookup is restricted
  }
  return { localIp: '127.0.0.1', macAddress: '00:00:00:00:00:00' };
}

/**
 * Automatically detects and refreshes the current outbound public IP & local IP
 * every 5 minutes so dynamic IP changes never require manual updates in Settings.
 */
async function resolveAutoNetworkIdentity(): Promise<AutoNetworkIdentity> {
  const { localIp, macAddress } = detectLocalNetwork();
  const now = Date.now();

  if (cachedPublicIp && now < cachedPublicIp.expiresAt) {
    return { localIp, publicIp: cachedPublicIp.value, macAddress };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const resp = await fetch('https://api.ipify.org?format=json', {
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (resp.ok) {
      const data = (await resp.json()) as { ip?: string };
      if (data.ip && typeof data.ip === 'string') {
        cachedPublicIp = {
          value: data.ip.trim(),
          expiresAt: now + PUBLIC_IP_TTL_MS,
        };
        return { localIp, publicIp: cachedPublicIp.value, macAddress };
      }
    }
  } catch {
    // Non-blocking fallback when external IP lookup is unavailable
  }

  return {
    localIp,
    publicIp: cachedPublicIp?.value || localIp,
    macAddress,
  };
}

export interface AllowedStockMeta {
  symbol: string;
  name: string;
  sector: string;
}

export const ALLOWED_STOCKS: AllowedStockMeta[] = ALL_BLUECHIP_STOCKS.map(
  ({ symbol, name, sector }) => ({ symbol, name, sector })
);

export const ALLOWED_SYMBOL_SET = new Set(ALLOWED_STOCKS.map((s) => s.symbol));

export type BrokerAuthType = 'oauth_popup' | 'server_session';

export interface BrokerPublicDescriptor {
  id: BrokerId;
  name: string;
  shortName: string;
  apiProduct: string;
  portalUrl: string;
  authType: BrokerAuthType;
  configured: boolean;
  envKeys: string[];
  redirectUrl: string;
}

export interface NormalizedQuote {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  prevPrice: number;
  momentumScore: number;
  isSafeToBuy: boolean;
}

export interface NormalizedOpenPosition {
  symbol: string;
  quantity: number;
  buyPrice: number;
  currentPrice: number;
  pnl: number;
}

export interface NormalizedCompletedOrder {
  orderId: string;
  symbol: string;
  side: string;
  quantity: number;
  averagePrice: number;
  timestamp: string;
}

export interface NormalizedPortfolio {
  availableCash: number;
  totalDayPnl: number;
  openPosition: NormalizedOpenPosition | null;
  openPositions: NormalizedOpenPosition[];
  completedOrders: NormalizedCompletedOrder[];
}

export interface EntryOrderResult {
  orderId: string;
  slOrderId: string | null;
  symbol: string;
  quantity: number;
  buyPrice: number;
  investedAmount: number;
  stopLossPrice: number;
  targetPrice: number;
}

export const BROKER_IDS: BrokerId[] = [
  'zerodha',
  'angelone',
  'groww',
  'upstox',
  'dhan',
  'custom',
];

export function isValidBrokerId(value: unknown): value is BrokerId {
  return typeof value === 'string' && BROKER_IDS.includes(value as BrokerId);
}

export function roundToNseTick(price: number): number {
  return Math.round(price * 20) / 20;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function readEnv(key: string): string {
  return (process.env[key] || '').trim();
}

// Strict SSRF validation for custom broker endpoints (HTTPS only, blocks loopback/private/link-local/metadata)
export function validateExternalHttpsUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('[') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^fc[0-9a-f]{2}:/i.test(host) ||
    /^fd[0-9a-f]{2}:/i.test(host) ||
    /^fe80:/i.test(host)
  ) {
    return null;
  }
  return parsed.toString().replace(/\/+$/, '');
}

export function getBrokerDescriptors(): BrokerPublicDescriptor[] {
  const customName = readEnv('CUSTOM_BROKER_NAME') || 'Custom Broker';
  const customAuthUrl = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_AUTH_URL'));
  const customTokenUrl = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_TOKEN_URL'));
  const customApiBase = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_API_BASE'));

  return [
    {
      id: 'zerodha',
      name: 'Zerodha Broking',
      shortName: 'Zerodha',
      apiProduct: 'Kite Connect v3',
      portalUrl: 'https://developers.kite.trade',
      authType: 'oauth_popup',
      configured: Boolean(readEnv('KITE_API_KEY') && readEnv('KITE_API_SECRET')),
      envKeys: ['KITE_API_KEY', 'KITE_API_SECRET'],
      redirectUrl: getRedirectUri('/auth/callback'),
    },
    {
      id: 'angelone',
      name: 'Angel One Broking',
      shortName: 'Angel One',
      apiProduct: 'SmartAPI',
      portalUrl: 'https://smartapi.angelone.in',
      authType: 'oauth_popup',
      configured: Boolean(
        readEnv('ANGELONE_API_KEY') && readEnv('ANGELONE_API_SECRET')
      ),
      envKeys: ['ANGELONE_API_KEY', 'ANGELONE_API_SECRET'],
      redirectUrl: getRedirectUri('/auth/callback/angelone'),
    },
    {
      id: 'groww',
      name: 'Groww Broking',
      shortName: 'Groww',
      apiProduct: 'Groww Trade API',
      portalUrl: 'https://groww.in/trade-api',
      authType: 'server_session',
      configured: Boolean(
        readEnv('GROWW_API_KEY') && readEnv('GROWW_API_SECRET')
      ),
      envKeys: ['GROWW_API_KEY', 'GROWW_API_SECRET'],
      redirectUrl: getRedirectUri('/auth/callback/groww'),
    },
    {
      id: 'upstox',
      name: 'Upstox Broking',
      shortName: 'Upstox',
      apiProduct: 'Upstox API v2',
      portalUrl: 'https://account.upstox.com/developer/apps',
      authType: 'oauth_popup',
      configured: Boolean(
        readEnv('UPSTOX_API_KEY') && readEnv('UPSTOX_API_SECRET')
      ),
      envKeys: ['UPSTOX_API_KEY', 'UPSTOX_API_SECRET'],
      redirectUrl: getRedirectUri('/auth/callback/upstox'),
    },
    {
      id: 'dhan',
      name: 'Dhan Broking',
      shortName: 'Dhan',
      apiProduct: 'DhanHQ API v2',
      portalUrl: 'https://dhanhq.co',
      authType: 'server_session',
      configured: Boolean(
        readEnv('DHAN_CLIENT_ID') &&
          (readEnv('DHAN_API_KEY') || readEnv('DHAN_API_SECRET'))
      ),
      envKeys: ['DHAN_CLIENT_ID', 'DHAN_API_KEY', 'DHAN_API_SECRET'],
      redirectUrl: getRedirectUri('/auth/callback/dhan'),
    },
    {
      id: 'custom',
      name: customName,
      shortName: 'Other Broker',
      apiProduct: 'Universal REST / OAuth API',
      portalUrl: '',
      authType: customAuthUrl && customTokenUrl ? 'oauth_popup' : 'server_session',
      configured: Boolean(
        readEnv('CUSTOM_BROKER_API_KEY') &&
          readEnv('CUSTOM_BROKER_API_SECRET') &&
          customApiBase
      ),
      envKeys: [
        'CUSTOM_BROKER_NAME',
        'CUSTOM_BROKER_API_KEY',
        'CUSTOM_BROKER_API_SECRET',
        'CUSTOM_BROKER_API_BASE',
        'CUSTOM_BROKER_AUTH_URL',
        'CUSTOM_BROKER_TOKEN_URL',
      ],
      redirectUrl: getRedirectUri('/auth/callback/custom'),
    },
  ];
}

export function getBrokerName(brokerId: BrokerId): string {
  const found = getBrokerDescriptors().find((b) => b.id === brokerId);
  return found?.name || 'Broker Account';
}

function computeMomentumScore(
  lastPrice: number,
  prevClose: number,
  openPrice: number,
  high: number,
  low: number,
  buyQty: number,
  sellQty: number
): number {
  const changePct =
    prevClose > 0 ? ((lastPrice - prevClose) / prevClose) * 100 : 0;
  const rangePos =
    high > low
      ? (lastPrice - low) / (high - low)
      : lastPrice >= openPrice
        ? 0.6
        : 0.4;
  const bookRatio =
    buyQty + sellQty > 0 ? buyQty / (buyQty + sellQty) : 0.5;

  const rawScore =
    50 + changePct * 12 + (rangePos - 0.5) * 32 + (bookRatio - 0.5) * 24;
  return Math.max(5, Math.min(98, Math.round(rawScore)));
}

// =========================================================================
// 1. OAuth Authorization URL Builders (Popup Flow)
// =========================================================================
export function buildBrokerAuthUrl(brokerId: BrokerId, state: string): string {
  if (brokerId === 'zerodha') {
    const apiKey = readEnv('KITE_API_KEY');
    const apiSecret = readEnv('KITE_API_SECRET');
    if (!apiKey || !apiSecret) {
      throw new Error(
        'KITE_API_KEY and KITE_API_SECRET must be set in AI Studio Settings > Secrets.'
      );
    }
    const params = new URLSearchParams({
      v: '3',
      api_key: apiKey,
      redirect_params: `state=${state}`,
    });
    return `https://kite.zerodha.com/connect/login?${params.toString()}`;
  }

  if (brokerId === 'angelone') {
    const apiKey = readEnv('ANGELONE_API_KEY');
    const apiSecret = readEnv('ANGELONE_API_SECRET');
    if (!apiKey || !apiSecret) {
      throw new Error(
        'ANGELONE_API_KEY and ANGELONE_API_SECRET must be set in AI Studio Settings > Secrets.'
      );
    }
    const params = new URLSearchParams({
      api_key: apiKey,
      state,
    });
    return `https://smartapi.angelone.in/publisher-login?${params.toString()}`;
  }

  if (brokerId === 'upstox') {
    const apiKey = readEnv('UPSTOX_API_KEY');
    const apiSecret = readEnv('UPSTOX_API_SECRET');
    if (!apiKey || !apiSecret) {
      throw new Error(
        'UPSTOX_API_KEY and UPSTOX_API_SECRET must be set in AI Studio Settings > Secrets.'
      );
    }
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: apiKey,
      redirect_uri: getRedirectUri('/auth/callback/upstox'),
      state,
    });
    return `https://api.upstox.com/v2/login/authorization/dialog?${params.toString()}`;
  }

  if (brokerId === 'custom') {
    const apiKey = readEnv('CUSTOM_BROKER_API_KEY');
    const authUrl = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_AUTH_URL'));
    if (!apiKey || !authUrl) {
      throw new Error(
        'CUSTOM_BROKER_API_KEY and a valid HTTPS CUSTOM_BROKER_AUTH_URL must be configured in Settings > Secrets.'
      );
    }
    const target = new URL(authUrl);
    target.searchParams.set('client_id', apiKey);
    target.searchParams.set('redirect_uri', getRedirectUri('/auth/callback/custom'));
    target.searchParams.set('response_type', 'code');
    target.searchParams.set('state', state);
    return target.toString();
  }

  throw new Error(
    `${getBrokerName(brokerId)} uses direct server-side API Key & Secret handshake.`
  );
}

// =========================================================================
// 2. OAuth Callback Exchange (Server-Side)
// =========================================================================
export async function completeBrokerOAuthCallback(
  brokerId: BrokerId,
  query: Record<string, string | undefined>
): Promise<Omit<BrokerSessionEntry, 'expiresAt'>> {
  if (brokerId === 'zerodha') {
    const apiKey = readEnv('KITE_API_KEY');
    const apiSecret = readEnv('KITE_API_SECRET');
    const requestToken = query['request_token'];
    if (!apiKey || !apiSecret) {
      throw new Error('Zerodha Kite API secrets are not configured.');
    }
    if (query['status'] !== 'success' || !requestToken) {
      throw new Error('Zerodha Kite login did not return a valid request token.');
    }
    const checksum = sha256Hex(`${apiKey}${requestToken}${apiSecret}`);
    const resp = await fetch('https://api.kite.trade/session/token', {
      method: 'POST',
      headers: {
        'X-Kite-Version': '3',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        api_key: apiKey,
        request_token: requestToken,
        checksum,
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      status?: string;
      message?: string;
      data?: {
        access_token?: string;
        user_id?: string;
        user_name?: string;
        user_shortname?: string;
      };
    };
    if (!resp.ok || !json.data?.access_token) {
      throw new Error(json.message || 'Zerodha Kite session exchange failed');
    }
    return {
      brokerId: 'zerodha',
      brokerName: 'Zerodha Broking',
      accessToken: json.data.access_token,
      userId: json.data.user_id || 'KITE',
      userName:
        json.data.user_shortname ||
        json.data.user_name ||
        json.data.user_id ||
        'Zerodha User',
    };
  }

  if (brokerId === 'angelone') {
    const apiKey = readEnv('ANGELONE_API_KEY');
    const authToken = query['auth_token'] || query['jwtToken'];
    const feedToken = query['feed_token'];
    const refreshToken = query['refresh_token'];
    if (!apiKey) {
      throw new Error('ANGELONE_API_KEY is not configured.');
    }
    if (!authToken) {
      throw new Error('Angel One SmartAPI did not return an auth_token.');
    }

    // Verify token & fetch user profile from Angel One SmartAPI (auto-detected dynamic IP)
    const netId = await resolveAutoNetworkIdentity();
    const profileResp = await fetch(
      'https://apiconnect.angelone.in/rest/secure/angelbroking/user/v1/getProfile',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-UserType': 'USER',
          'X-SourceID': 'WEB',
          'X-PrivateKey': apiKey,
          'X-ClientLocalIP': netId.localIp,
          'X-ClientPublicIP': netId.publicIp,
          'X-MACAddress': netId.macAddress,
        },
      }
    );
    const profileJson = (await profileResp.json().catch(() => ({}))) as {
      status?: boolean;
      message?: string;
      data?: { clientcode?: string; name?: string };
    };
    if (!profileResp.ok || profileJson.status === false) {
      throw new Error(
        profileJson.message || 'Angel One SmartAPI token verification failed'
      );
    }
    return {
      brokerId: 'angelone',
      brokerName: 'Angel One Broking',
      accessToken: authToken,
      feedToken,
      refreshToken,
      userId: profileJson.data?.clientcode || 'ANGELONE',
      userName: profileJson.data?.name || 'Angel One User',
    };
  }

  if (brokerId === 'upstox') {
    const apiKey = readEnv('UPSTOX_API_KEY');
    const apiSecret = readEnv('UPSTOX_API_SECRET');
    const code = query['code'];
    if (!apiKey || !apiSecret) {
      throw new Error('UPSTOX_API_KEY and UPSTOX_API_SECRET are not configured.');
    }
    if (!code) {
      throw new Error('Upstox login did not return an authorization code.');
    }
    const resp = await fetch(
      'https://api.upstox.com/v2/login/authorization/token',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: apiKey,
          client_secret: apiSecret,
          redirect_uri: getRedirectUri('/auth/callback/upstox'),
          grant_type: 'authorization_code',
        }),
      }
    );
    const json = (await resp.json().catch(() => ({}))) as {
      access_token?: string;
      user_id?: string;
      user_name?: string;
      message?: string;
      errors?: Array<{ message?: string }>;
    };
    if (!resp.ok || !json.access_token) {
      throw new Error(
        json.errors?.[0]?.message ||
          json.message ||
          'Upstox token exchange failed'
      );
    }
    return {
      brokerId: 'upstox',
      brokerName: 'Upstox Broking',
      accessToken: json.access_token,
      userId: json.user_id || 'UPSTOX',
      userName: json.user_name || json.user_id || 'Upstox User',
    };
  }

  if (brokerId === 'custom') {
    const apiKey = readEnv('CUSTOM_BROKER_API_KEY');
    const apiSecret = readEnv('CUSTOM_BROKER_API_SECRET');
    const tokenUrl = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_TOKEN_URL'));
    const code = query['code'] || query['request_token'];
    if (!apiKey || !apiSecret || !tokenUrl) {
      throw new Error(
        'CUSTOM_BROKER_API_KEY, CUSTOM_BROKER_API_SECRET, and HTTPS CUSTOM_BROKER_TOKEN_URL are required.'
      );
    }
    if (!code) {
      throw new Error('Custom broker did not return an authorization code.');
    }
    const resp = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: apiKey,
        client_secret: apiSecret,
        code,
        redirect_uri: getRedirectUri('/auth/callback/custom'),
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      access_token?: string;
      data?: { access_token?: string; user_id?: string; user_name?: string };
      user_id?: string;
      user_name?: string;
      error?: string;
      message?: string;
    };
    const token = json.access_token || json.data?.access_token;
    if (!resp.ok || !token) {
      throw new Error(
        json.message || json.error || 'Custom broker token exchange failed'
      );
    }
    return {
      brokerId: 'custom',
      brokerName: getBrokerName('custom'),
      accessToken: token,
      userId: json.user_id || json.data?.user_id || 'BROKER',
      userName: json.user_name || json.data?.user_name || getBrokerName('custom'),
    };
  }

  throw new Error('Unsupported OAuth callback broker.');
}

// =========================================================================
// 3. Direct Server-Side API Key + Secret Session Handshake (Groww, Dhan, Custom)
// =========================================================================
export async function connectServerSessionBroker(
  brokerId: BrokerId
): Promise<Omit<BrokerSessionEntry, 'expiresAt'>> {
  if (brokerId === 'groww') {
    const apiKey = readEnv('GROWW_API_KEY');
    const apiSecret = readEnv('GROWW_API_SECRET');
    if (!apiKey || !apiSecret) {
      throw new Error(
        'GROWW_API_KEY and GROWW_API_SECRET must be set in AI Studio Settings > Secrets.'
      );
    }
    const timestamp = String(Math.floor(Date.now() / 1000));
    const checksum = sha256Hex(`${apiSecret}${timestamp}`);

    const resp = await fetch('https://api.groww.in/v1/token/api/access', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        key_type: 'approval',
        checksum,
        timestamp,
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      token?: string;
      access_token?: string;
      data?: { token?: string; access_token?: string; user_id?: string; name?: string };
      error?: { message?: string };
      message?: string;
    };
    const token =
      json.token ||
      json.access_token ||
      json.data?.token ||
      json.data?.access_token;

    if (!resp.ok || !token) {
      throw new Error(
        json.error?.message ||
          json.message ||
          'Groww Trade API authentication failed. Verify GROWW_API_KEY and GROWW_API_SECRET.'
      );
    }

    return {
      brokerId: 'groww',
      brokerName: 'Groww Broking',
      accessToken: token,
      userId: json.data?.user_id || 'GROWW',
      userName: json.data?.name || 'Groww Trader',
    };
  }

  if (brokerId === 'dhan') {
    const clientId = readEnv('DHAN_CLIENT_ID');
    const apiKey = readEnv('DHAN_API_KEY');
    const apiSecret = readEnv('DHAN_API_SECRET');
    const accessToken = apiSecret || apiKey;
    if (!clientId || !accessToken) {
      throw new Error(
        'DHAN_CLIENT_ID and DHAN_API_KEY / DHAN_API_SECRET must be set in AI Studio Settings > Secrets.'
      );
    }

    const resp = await fetch('https://api.dhan.co/v2/fundlimit', {
      method: 'GET',
      headers: {
        'access-token': accessToken,
        'client-id': clientId,
        Accept: 'application/json',
      },
    });
    const json = (await resp.json().catch(() => ({}))) as {
      dhanClientId?: string;
      errorMessage?: string;
      message?: string;
    };
    if (!resp.ok) {
      throw new Error(
        json.errorMessage ||
          json.message ||
          'DhanHQ API verification failed. Verify DHAN_CLIENT_ID and DHAN_API_SECRET.'
      );
    }
    return {
      brokerId: 'dhan',
      brokerName: 'Dhan Broking',
      accessToken,
      userId: json.dhanClientId || clientId,
      userName: `Dhan (${clientId})`,
    };
  }

  if (brokerId === 'custom') {
    const apiKey = readEnv('CUSTOM_BROKER_API_KEY');
    const apiSecret = readEnv('CUSTOM_BROKER_API_SECRET');
    const apiBase = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_API_BASE'));
    const tokenUrl = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_TOKEN_URL'));

    if (!apiKey || !apiSecret || !apiBase) {
      throw new Error(
        'CUSTOM_BROKER_API_KEY, CUSTOM_BROKER_API_SECRET, and HTTPS CUSTOM_BROKER_API_BASE must be set in Settings > Secrets.'
      );
    }

    let accessToken = apiSecret;
    let userId = 'CUSTOM';
    let userName = getBrokerName('custom');

    if (tokenUrl) {
      const resp = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          api_key: apiKey,
          api_secret: apiSecret,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        access_token?: string;
        token?: string;
        user_id?: string;
        user_name?: string;
        message?: string;
      };
      const resolvedToken = json.access_token || json.token;
      if (!resp.ok || !resolvedToken) {
        throw new Error(
          json.message || 'Custom broker token authentication failed.'
        );
      }
      accessToken = resolvedToken;
      if (json.user_id) userId = json.user_id;
      if (json.user_name) userName = json.user_name;
    }

    return {
      brokerId: 'custom',
      brokerName: getBrokerName('custom'),
      accessToken,
      userId,
      userName,
    };
  }

  throw new Error(
    `${getBrokerName(brokerId)} requires popup login via OAuth.`
  );
}

// =========================================================================
// 4. Zerodha Kite Internal Helper
// =========================================================================
async function kiteRequest<T>(
  endpoint: string,
  session: BrokerSessionEntry,
  options: {
    method?: 'GET' | 'POST' | 'DELETE';
    formBody?: Record<string, string>;
  } = {}
): Promise<T> {
  const apiKey = readEnv('KITE_API_KEY');
  if (!apiKey) {
    throw new Error('KITE_API_KEY is not configured');
  }

  const headers: Record<string, string> = {
    'X-Kite-Version': '3',
    Authorization: `token ${apiKey}:${session.accessToken}`,
  };

  let body: URLSearchParams | undefined;
  if (options.formBody) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(options.formBody);
  }

  const response = await fetch(`https://api.kite.trade${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    status?: string;
    data?: T;
    message?: string;
  };
  if (!response.ok || payload.status === 'error') {
    throw new Error(payload.message || `Kite API error (${response.status})`);
  }
  return payload.data as T;
}

// =========================================================================
// 5. Angel One SmartAPI Internal Helper
// =========================================================================
async function angelRequest<T>(
  endpoint: string,
  session: BrokerSessionEntry,
  options: { method?: 'GET' | 'POST'; jsonBody?: unknown } = {}
): Promise<T> {
  const apiKey = readEnv('ANGELONE_API_KEY');
  if (!apiKey) throw new Error('ANGELONE_API_KEY is not configured');

  const netId = await resolveAutoNetworkIdentity();
  const response = await fetch(`https://apiconnect.angelone.in${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-UserType': 'USER',
      'X-SourceID': 'WEB',
      'X-PrivateKey': apiKey,
      'X-ClientLocalIP': netId.localIp,
      'X-ClientPublicIP': netId.publicIp,
      'X-MACAddress': netId.macAddress,
    },
    body: options.jsonBody ? JSON.stringify(options.jsonBody) : undefined,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    status?: boolean;
    message?: string;
    data?: T;
  };
  if (!response.ok || payload.status === false) {
    throw new Error(
      payload.message || `Angel One SmartAPI error (${response.status})`
    );
  }
  return payload.data as T;
}

// =========================================================================
// 6. Groww Trade API Internal Helper
// =========================================================================
async function growwRequest<T>(
  endpoint: string,
  session: BrokerSessionEntry,
  options: { method?: 'GET' | 'POST'; jsonBody?: unknown } = {}
): Promise<T> {
  const response = await fetch(`https://api.groww.in${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-API-VERSION': '1.0',
    },
    body: options.jsonBody ? JSON.stringify(options.jsonBody) : undefined,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    status?: string;
    payload?: T;
    data?: T;
    error?: { message?: string };
    message?: string;
  };
  if (!response.ok || payload.status === 'FAILURE') {
    throw new Error(
      payload.error?.message ||
        payload.message ||
        `Groww API error (${response.status})`
    );
  }
  return (payload.payload ?? payload.data ?? payload) as T;
}

// =========================================================================
// 7. Upstox API v2 Internal Helper
// =========================================================================
async function upstoxRequest<T>(
  endpoint: string,
  session: BrokerSessionEntry,
  options: { method?: 'GET' | 'POST' | 'DELETE'; jsonBody?: unknown } = {}
): Promise<T> {
  const response = await fetch(`https://api.upstox.com${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: options.jsonBody ? JSON.stringify(options.jsonBody) : undefined,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    status?: string;
    data?: T;
    errors?: Array<{ message?: string }>;
    message?: string;
  };
  if (!response.ok || payload.status === 'error') {
    throw new Error(
      payload.errors?.[0]?.message ||
        payload.message ||
        `Upstox API error (${response.status})`
    );
  }
  return payload.data as T;
}

// =========================================================================
// 8. DhanHQ API v2 Internal Helper
// =========================================================================
async function dhanRequest<T>(
  endpoint: string,
  session: BrokerSessionEntry,
  options: { method?: 'GET' | 'POST' | 'DELETE'; jsonBody?: unknown } = {}
): Promise<T> {
  const clientId = readEnv('DHAN_CLIENT_ID') || session.userId;
  const response = await fetch(`https://api.dhan.co${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      'access-token': session.accessToken,
      'client-id': clientId,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: options.jsonBody ? JSON.stringify(options.jsonBody) : undefined,
  });
  const payload = (await response.json().catch(() => ({}))) as T & {
    errorMessage?: string;
    message?: string;
  };
  if (!response.ok) {
    throw new Error(
      payload?.errorMessage ||
        payload?.message ||
        `DhanHQ API error (${response.status})`
    );
  }
  return payload as T;
}

// =========================================================================
// 9. Custom Broker Generic HTTPS REST Helper (SSRF-Validated)
// =========================================================================
async function customBrokerRequest<T>(
  endpoint: string,
  session: BrokerSessionEntry,
  options: { method?: 'GET' | 'POST' | 'DELETE'; jsonBody?: unknown } = {}
): Promise<T> {
  const apiBase = validateExternalHttpsUrl(readEnv('CUSTOM_BROKER_API_BASE'));
  const apiKey = readEnv('CUSTOM_BROKER_API_KEY');
  if (!apiBase) {
    throw new Error('CUSTOM_BROKER_API_BASE must be a valid external HTTPS URL.');
  }
  const response = await fetch(`${apiBase}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      'X-API-Key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: options.jsonBody ? JSON.stringify(options.jsonBody) : undefined,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: T;
    message?: string;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(
      payload.message || payload.error || `Broker API error (${response.status})`
    );
  }
  return (payload.data ?? payload) as T;
}

// =========================================================================
// 10. Unified Live Quotes Adapter
// =========================================================================
export async function fetchBrokerQuotes(
  session: BrokerSessionEntry
): Promise<NormalizedQuote[]> {
  if (session.brokerId === 'zerodha') {
    interface KiteQuotePayload {
      last_price?: number;
      ohlc?: { open?: number; high?: number; low?: number; close?: number };
      buy_quantity?: number;
      sell_quantity?: number;
    }
    const query = ALLOWED_STOCKS.map(
      (s) => `i=${encodeURIComponent(`NSE:${s.symbol}`)}`
    ).join('&');
    const quotes = await kiteRequest<Record<string, KiteQuotePayload>>(
      `/quote?${query}`,
      session
    );

    return ALLOWED_STOCKS.map((meta) => {
      const q = quotes?.[`NSE:${meta.symbol}`] || {};
      const lastPrice = round2(Number(q.last_price) || 0);
      const prevClose = round2(Number(q.ohlc?.close) || lastPrice);
      const openPrice = Number(q.ohlc?.open) || prevClose;
      const high = Number(q.ohlc?.high) || lastPrice;
      const low = Number(q.ohlc?.low) || lastPrice;
      const buyQty = Number(q.buy_quantity) || 0;
      const sellQty = Number(q.sell_quantity) || 0;
      const momentumScore = computeMomentumScore(
        lastPrice,
        prevClose,
        openPrice,
        high,
        low,
        buyQty,
        sellQty
      );
      return {
        symbol: meta.symbol,
        name: meta.name,
        sector: meta.sector,
        price: lastPrice,
        prevPrice: prevClose,
        momentumScore,
        isSafeToBuy: lastPrice > 0 && momentumScore >= 65,
      };
    });
  }

  if (session.brokerId === 'groww') {
    const symbols = ALLOWED_STOCKS.map((s) => `NSE_${s.symbol}`).join(',');
    const data = await growwRequest<
      Record<string, number | { ltp?: number; close?: number; open?: number; high?: number; low?: number }>
    >(`/v1/live-data/ltp?segment=CASH&exchange_symbols=${encodeURIComponent(symbols)}`, session);

    return ALLOWED_STOCKS.map((meta) => {
      const entry = data?.[`NSE_${meta.symbol}`];
      const lastPrice = round2(
        typeof entry === 'number' ? entry : Number(entry?.ltp) || 0
      );
      const prevClose = round2(
        typeof entry === 'object' && entry?.close ? Number(entry.close) : lastPrice
      );
      const openPrice =
        typeof entry === 'object' && entry?.open ? Number(entry.open) : prevClose;
      const high =
        typeof entry === 'object' && entry?.high ? Number(entry.high) : lastPrice;
      const low =
        typeof entry === 'object' && entry?.low ? Number(entry.low) : lastPrice;
      const momentumScore = computeMomentumScore(
        lastPrice,
        prevClose,
        openPrice,
        high,
        low,
        0,
        0
      );
      return {
        symbol: meta.symbol,
        name: meta.name,
        sector: meta.sector,
        price: lastPrice,
        prevPrice: prevClose,
        momentumScore,
        isSafeToBuy: lastPrice > 0 && momentumScore >= 65,
      };
    });
  }

  if (session.brokerId === 'upstox') {
    const keys = ALLOWED_STOCKS.map((s) => `NSE_EQ|${s.symbol}`).join(',');
    const data = await upstoxRequest<
      Record<
        string,
        {
          last_price?: number;
          ohlc?: { open?: number; high?: number; low?: number; close?: number };
          total_buy_quantity?: number;
          total_sell_quantity?: number;
        }
      >
    >(`/v2/market-quote/quotes?symbol=${encodeURIComponent(keys)}`, session);

    return ALLOWED_STOCKS.map((meta) => {
      const q =
        data?.[`NSE_EQ:${meta.symbol}`] || data?.[`NSE_EQ|${meta.symbol}`] || {};
      const lastPrice = round2(Number(q.last_price) || 0);
      const prevClose = round2(Number(q.ohlc?.close) || lastPrice);
      const openPrice = Number(q.ohlc?.open) || prevClose;
      const high = Number(q.ohlc?.high) || lastPrice;
      const low = Number(q.ohlc?.low) || lastPrice;
      const momentumScore = computeMomentumScore(
        lastPrice,
        prevClose,
        openPrice,
        high,
        low,
        Number(q.total_buy_quantity) || 0,
        Number(q.total_sell_quantity) || 0
      );
      return {
        symbol: meta.symbol,
        name: meta.name,
        sector: meta.sector,
        price: lastPrice,
        prevPrice: prevClose,
        momentumScore,
        isSafeToBuy: lastPrice > 0 && momentumScore >= 65,
      };
    });
  }

  if (session.brokerId === 'angelone') {
    // Angel One SmartAPI requires symbol tokens; fetch live quote if mapped or read from open positions
    const data = await angelRequest<{
      fetched?: Array<{
        tradingSymbol?: string;
        ltp?: number;
        close?: number;
        open?: number;
        high?: number;
        low?: number;
        totBuyQuan?: number;
        totSellQuan?: number;
      }>;
    }>('/rest/secure/angelbroking/market/v1/quote/', session, {
      method: 'POST',
      jsonBody: {
        mode: 'FULL',
        exchangeTokens: { NSE: ALLOWED_STOCKS.map((s) => `${s.symbol}-EQ`) },
      },
    });
    const bySymbol = new Map<string, NonNullable<typeof data.fetched>[number]>();
    for (const row of data?.fetched || []) {
      const clean = (row.tradingSymbol || '').replace(/-EQ$/i, '').toUpperCase();
      if (clean) bySymbol.set(clean, row);
    }
    return ALLOWED_STOCKS.map((meta) => {
      const q = bySymbol.get(meta.symbol);
      const lastPrice = round2(Number(q?.ltp) || 0);
      const prevClose = round2(Number(q?.close) || lastPrice);
      const openPrice = Number(q?.open) || prevClose;
      const high = Number(q?.high) || lastPrice;
      const low = Number(q?.low) || lastPrice;
      const momentumScore = computeMomentumScore(
        lastPrice,
        prevClose,
        openPrice,
        high,
        low,
        Number(q?.totBuyQuan) || 0,
        Number(q?.totSellQuan) || 0
      );
      return {
        symbol: meta.symbol,
        name: meta.name,
        sector: meta.sector,
        price: lastPrice,
        prevPrice: prevClose,
        momentumScore,
        isSafeToBuy: lastPrice > 0 && momentumScore >= 65,
      };
    });
  }

  if (session.brokerId === 'custom') {
    const query = ALLOWED_STOCKS.map((s) => s.symbol).join(',');
    const data = await customBrokerRequest<
      Array<{
        symbol: string;
        price?: number;
        ltp?: number;
        prevClose?: number;
        open?: number;
        high?: number;
        low?: number;
      }>
    >(`/quotes?symbols=${encodeURIComponent(query)}`, session);
    const map = new Map(
      (Array.isArray(data) ? data : []).map((d) => [d.symbol?.toUpperCase(), d])
    );
    return ALLOWED_STOCKS.map((meta) => {
      const q = map.get(meta.symbol);
      const lastPrice = round2(Number(q?.price ?? q?.ltp) || 0);
      const prevClose = round2(Number(q?.prevClose) || lastPrice);
      const momentumScore = computeMomentumScore(
        lastPrice,
        prevClose,
        Number(q?.open) || prevClose,
        Number(q?.high) || lastPrice,
        Number(q?.low) || lastPrice,
        0,
        0
      );
      return {
        symbol: meta.symbol,
        name: meta.name,
        sector: meta.sector,
        price: lastPrice,
        prevPrice: prevClose,
        momentumScore,
        isSafeToBuy: lastPrice > 0 && momentumScore >= 65,
      };
    });
  }

  // DhanHQ fallback: read quotes via Dhan marketfeed endpoint
  const dhanData = await dhanRequest<
    Record<string, { last_price?: number; close?: number }>
  >('/v2/marketfeed/ltp', session, {
    method: 'POST',
    jsonBody: { NSE_EQ: ALLOWED_STOCKS.map((s) => s.symbol) },
  });
  return ALLOWED_STOCKS.map((meta) => {
    const q = dhanData?.[meta.symbol];
    const lastPrice = round2(Number(q?.last_price) || 0);
    const prevClose = round2(Number(q?.close) || lastPrice);
    const momentumScore = computeMomentumScore(
      lastPrice,
      prevClose,
      prevClose,
      lastPrice,
      lastPrice,
      0,
      0
    );
    return {
      symbol: meta.symbol,
      name: meta.name,
      sector: meta.sector,
      price: lastPrice,
      prevPrice: prevClose,
      momentumScore,
      isSafeToBuy: lastPrice > 0 && momentumScore >= 65,
    };
  });
}

// =========================================================================
// 11. Unified Portfolio Adapter (Margins, Open MIS Positions, Orders)
// =========================================================================
export async function fetchBrokerPortfolio(
  session: BrokerSessionEntry
): Promise<NormalizedPortfolio> {
  if (session.brokerId === 'zerodha') {
    const [margins, positionsData, orders] = await Promise.all([
      kiteRequest<{ available?: { cash?: number; live_balance?: number }; net?: number }>(
        '/user/margins/equity',
        session
      ),
      kiteRequest<{
        net?: Array<{
          exchange?: string;
          tradingsymbol?: string;
          product?: string;
          quantity?: number;
          average_price?: number;
          last_price?: number;
          pnl?: number;
        }>;
      }>('/portfolio/positions', session),
      kiteRequest<
        Array<{
          order_id?: string;
          tradingsymbol?: string;
          transaction_type?: string;
          status?: string;
          quantity?: number;
          average_price?: number;
          order_timestamp?: string;
        }>
      >('/orders', session),
    ]);

    const availableCash = round2(
      Number(
        margins?.available?.live_balance ??
          margins?.available?.cash ??
          margins?.net ??
          0
      )
    );
    const netPositions = (positionsData?.net || []).filter(
      (p) => p.exchange === 'NSE' && p.product === 'MIS'
    );
    const openPositions: NormalizedOpenPosition[] = netPositions
      .filter((p) => Number(p.quantity) > 0)
      .map((p) => ({
        symbol: p.tradingsymbol || '',
        quantity: Number(p.quantity) || 0,
        buyPrice: round2(Number(p.average_price) || 0),
        currentPrice: round2(Number(p.last_price) || 0),
        pnl: round2(Number(p.pnl) || 0),
      }));
    const totalDayPnl = round2(
      netPositions.reduce((sum, p) => sum + (Number(p.pnl) || 0), 0)
    );
    const completedOrders: NormalizedCompletedOrder[] = (orders || [])
      .filter((o) => o.status === 'COMPLETE')
      .slice(0, 20)
      .map((o) => ({
        orderId: o.order_id || '',
        symbol: o.tradingsymbol || '',
        side: o.transaction_type || '',
        quantity: Number(o.quantity) || 0,
        averagePrice: round2(Number(o.average_price) || 0),
        timestamp: o.order_timestamp || '',
      }));

    return {
      availableCash,
      totalDayPnl,
      openPosition: openPositions[0] ?? null,
      openPositions,
      completedOrders,
    };
  }

  if (session.brokerId === 'angelone') {
    const [rms, positions, orders] = await Promise.all([
      angelRequest<{ availablecash?: string | number; net?: string | number }>(
        '/rest/secure/angelbroking/user/v1/getRMS',
        session
      ),
      angelRequest<
        Array<{
          exchange?: string;
          tradingsymbol?: string;
          producttype?: string;
          netqty?: string | number;
          avgnetprice?: string | number;
          ltp?: string | number;
          pnl?: string | number;
        }>
      >('/rest/secure/angelbroking/order/v1/getPosition', session),
      angelRequest<
        Array<{
          orderid?: string;
          tradingsymbol?: string;
          transactiontype?: string;
          status?: string;
          quantity?: string | number;
          averageprice?: string | number;
          updatetime?: string;
        }>
      >('/rest/secure/angelbroking/order/v1/getOrderBook', session),
    ]);

    const availableCash = round2(Number(rms?.availablecash ?? rms?.net ?? 0));
    const intraday = (Array.isArray(positions) ? positions : []).filter(
      (p) => p.exchange === 'NSE' && p.producttype === 'INTRADAY'
    );
    const openPositions = intraday
      .filter((p) => Number(p.netqty) > 0)
      .map((p) => ({
        symbol: (p.tradingsymbol || '').replace(/-EQ$/i, ''),
        quantity: Number(p.netqty) || 0,
        buyPrice: round2(Number(p.avgnetprice) || 0),
        currentPrice: round2(Number(p.ltp) || 0),
        pnl: round2(Number(p.pnl) || 0),
      }));
    const totalDayPnl = round2(
      intraday.reduce((sum, p) => sum + (Number(p.pnl) || 0), 0)
    );
    const completedOrders = (Array.isArray(orders) ? orders : [])
      .filter((o) => (o.status || '').toLowerCase() === 'complete')
      .slice(0, 20)
      .map((o) => ({
        orderId: o.orderid || '',
        symbol: (o.tradingsymbol || '').replace(/-EQ$/i, ''),
        side: o.transactiontype || '',
        quantity: Number(o.quantity) || 0,
        averagePrice: round2(Number(o.averageprice) || 0),
        timestamp: o.updatetime || '',
      }));

    return {
      availableCash,
      totalDayPnl,
      openPosition: openPositions[0] ?? null,
      openPositions,
      completedOrders,
    };
  }

  if (session.brokerId === 'groww') {
    const [margin, posResp] = await Promise.all([
      growwRequest<{ clear_cash?: number; net_margin_used?: number; available_cash?: number }>(
        '/v1/margins/detail/user',
        session
      ),
      growwRequest<{
        positions?: Array<{
          trading_symbol?: string;
          product?: string;
          quantity?: number;
          net_price?: number;
          ltp?: number;
          realised_pnl?: number;
        }>;
      }>('/v1/positions/user?segment=CASH', session),
    ]);

    const availableCash = round2(
      Number(margin?.clear_cash ?? margin?.available_cash ?? 0)
    );
    const list = posResp?.positions || [];
    const openPositions = list
      .filter((p) => Number(p.quantity) > 0)
      .map((p) => ({
        symbol: p.trading_symbol || '',
        quantity: Number(p.quantity) || 0,
        buyPrice: round2(Number(p.net_price) || 0),
        currentPrice: round2(Number(p.ltp ?? p.net_price) || 0),
        pnl: round2(Number(p.realised_pnl) || 0),
      }));
    const totalDayPnl = round2(
      list.reduce((sum, p) => sum + (Number(p.realised_pnl) || 0), 0)
    );

    return {
      availableCash,
      totalDayPnl,
      openPosition: openPositions[0] ?? null,
      openPositions,
      completedOrders: [],
    };
  }

  if (session.brokerId === 'upstox') {
    const [funds, positions] = await Promise.all([
      upstoxRequest<{ equity?: { available_margin?: number } }>(
        '/v2/user/get-funds-and-margin?segment=SEC',
        session
      ),
      upstoxRequest<
        Array<{
          tradingsymbol?: string;
          product?: string;
          quantity?: number;
          average_price?: number;
          last_price?: number;
          pnl?: number;
        }>
      >('/v2/portfolio/short-term-positions', session),
    ]);

    const availableCash = round2(Number(funds?.equity?.available_margin ?? 0));
    const list = (Array.isArray(positions) ? positions : []).filter(
      (p) => p.product === 'I'
    );
    const openPositions = list
      .filter((p) => Number(p.quantity) > 0)
      .map((p) => ({
        symbol: p.tradingsymbol || '',
        quantity: Number(p.quantity) || 0,
        buyPrice: round2(Number(p.average_price) || 0),
        currentPrice: round2(Number(p.last_price) || 0),
        pnl: round2(Number(p.pnl) || 0),
      }));
    const totalDayPnl = round2(
      list.reduce((sum, p) => sum + (Number(p.pnl) || 0), 0)
    );

    return {
      availableCash,
      totalDayPnl,
      openPosition: openPositions[0] ?? null,
      openPositions,
      completedOrders: [],
    };
  }

  if (session.brokerId === 'dhan') {
    const [funds, positions] = await Promise.all([
      dhanRequest<{ availabelBalance?: number; availableBalance?: number }>(
        '/v2/fundlimit',
        session
      ),
      dhanRequest<
        Array<{
          tradingSymbol?: string;
          productType?: string;
          netQty?: number;
          costPrice?: number;
          ltp?: number;
          realizedProfit?: number;
          unrealizedProfit?: number;
        }>
      >('/v2/positions', session),
    ]);
    const availableCash = round2(
      Number(funds?.availableBalance ?? funds?.availabelBalance ?? 0)
    );
    const list = (Array.isArray(positions) ? positions : []).filter(
      (p) => p.productType === 'INTRADAY'
    );
    const openPositions = list
      .filter((p) => Number(p.netQty) > 0)
      .map((p) => ({
        symbol: p.tradingSymbol || '',
        quantity: Number(p.netQty) || 0,
        buyPrice: round2(Number(p.costPrice) || 0),
        currentPrice: round2(Number(p.ltp ?? p.costPrice) || 0),
        pnl: round2(
          (Number(p.realizedProfit) || 0) + (Number(p.unrealizedProfit) || 0)
        ),
      }));
    const totalDayPnl = round2(
      list.reduce(
        (sum, p) =>
          sum +
          (Number(p.realizedProfit) || 0) +
          (Number(p.unrealizedProfit) || 0),
        0
      )
    );

    return {
      availableCash,
      totalDayPnl,
      openPosition: openPositions[0] ?? null,
      openPositions,
      completedOrders: [],
    };
  }

  // Custom Broker REST adapter
  const data = await customBrokerRequest<Partial<NormalizedPortfolio>>(
    '/portfolio',
    session
  );
  const openPositions = Array.isArray(data.openPositions)
    ? data.openPositions
    : [];
  return {
    availableCash: round2(Number(data.availableCash) || 0),
    totalDayPnl: round2(Number(data.totalDayPnl) || 0),
    openPosition: openPositions[0] ?? null,
    openPositions,
    completedOrders: Array.isArray(data.completedOrders)
      ? data.completedOrders
      : [],
  };
}

// =========================================================================
// 12. Unified Live Entry Order + Protective Stop-Loss Placement
// =========================================================================
export async function placeBrokerEntryOrder(
  session: BrokerSessionEntry,
  params: {
    symbol: string;
    budget: number;
    stopLossPercent: number;
    takeProfitPercent: number;
    marketProtectionPercent?: number;
  }
): Promise<EntryOrderResult> {
  const {
    symbol,
    budget,
    stopLossPercent,
    takeProfitPercent,
    marketProtectionPercent = 0,
  } = params;

  // Fetch live price via the active broker's quotes adapter
  const quotes = await fetchBrokerQuotes(session);
  const quote = quotes.find((q) => q.symbol === symbol);
  const lastPrice = round2(Number(quote?.price) || 0);
  if (lastPrice <= 0) {
    throw new Error(
      `Unable to read live NSE price for ${symbol} from ${session.brokerName}.`
    );
  }

  const quantity = Math.floor(budget / lastPrice);
  if (quantity < 1) {
    throw new Error(
      `Budget ₹${budget} is lower than 1 share of ${symbol} (₹${lastPrice.toFixed(2)}).`
    );
  }

  const stopLossPrice = roundToNseTick(lastPrice * (1 - stopLossPercent / 100));
  const targetPrice = roundToNseTick(lastPrice * (1 + takeProfitPercent / 100));
  const protectionPct =
    Number.isFinite(marketProtectionPercent) && marketProtectionPercent > 0
      ? Math.min(5, Math.max(0.5, marketProtectionPercent))
      : 0;
  const protectedBuyPrice =
    protectionPct > 0
      ? roundToNseTick(lastPrice * (1 + protectionPct / 100))
      : 0;

  if (session.brokerId === 'zerodha') {
    const buyForm: Record<string, string> = {
      exchange: 'NSE',
      tradingsymbol: symbol,
      transaction_type: 'BUY',
      quantity: String(quantity),
      product: 'MIS',
      order_type: 'MARKET',
      validity: 'DAY',
      tag: 'EASYAUTOTRADE',
    };
    if (protectionPct > 0) {
      buyForm['market_protection'] = String(protectionPct);
    }

    const buyOrder = await kiteRequest<{ order_id: string }>(
      '/orders/regular',
      session,
      {
        method: 'POST',
        formBody: buyForm,
      }
    );

    let slOrderId: string | null = null;
    try {
      const slOrder = await kiteRequest<{ order_id: string }>(
        '/orders/regular',
        session,
        {
          method: 'POST',
          formBody: {
            exchange: 'NSE',
            tradingsymbol: symbol,
            transaction_type: 'SELL',
            quantity: String(quantity),
            product: 'MIS',
            order_type: 'SL-M',
            trigger_price: stopLossPrice.toFixed(2),
            validity: 'DAY',
            tag: 'EASYAUTOSL',
          },
        }
      );
      slOrderId = slOrder.order_id;
    } catch {
      // Exchange SL-M warning
    }

    return {
      orderId: buyOrder.order_id,
      slOrderId,
      symbol,
      quantity,
      buyPrice: lastPrice,
      investedAmount: round2(quantity * lastPrice),
      stopLossPrice,
      targetPrice,
    };
  }

  if (session.brokerId === 'angelone') {
    const order = await angelRequest<{ orderid?: string }>(
      '/rest/secure/angelbroking/order/v1/placeOrder',
      session,
      {
        method: 'POST',
        jsonBody: {
          variety: 'NORMAL',
          tradingsymbol: `${symbol}-EQ`,
          transactiontype: 'BUY',
          exchange: 'NSE',
          ordertype: protectionPct > 0 ? 'LIMIT' : 'MARKET',
          price: protectionPct > 0 ? protectedBuyPrice.toFixed(2) : '0',
          producttype: 'INTRADAY',
          duration: 'DAY',
          quantity: String(quantity),
        },
      }
    );
    return {
      orderId: order?.orderid || `ANGEL-${Date.now()}`,
      slOrderId: null,
      symbol,
      quantity,
      buyPrice: lastPrice,
      investedAmount: round2(quantity * lastPrice),
      stopLossPrice,
      targetPrice,
    };
  }

  if (session.brokerId === 'groww') {
    const order = await growwRequest<{ groww_order_id?: string }>(
      '/v1/order/create',
      session,
      {
        method: 'POST',
        jsonBody: {
          trading_symbol: symbol,
          quantity,
          validity: 'DAY',
          exchange: 'NSE',
          segment: 'CASH',
          product: 'MIS',
          order_type: protectionPct > 0 ? 'LIMIT' : 'MARKET',
          ...(protectionPct > 0 ? { price: protectedBuyPrice } : {}),
          transaction_type: 'BUY',
        },
      }
    );
    return {
      orderId: order?.groww_order_id || `GROWW-${Date.now()}`,
      slOrderId: null,
      symbol,
      quantity,
      buyPrice: lastPrice,
      investedAmount: round2(quantity * lastPrice),
      stopLossPrice,
      targetPrice,
    };
  }

  if (session.brokerId === 'upstox') {
    const order = await upstoxRequest<{ order_id?: string }>(
      '/v2/order/place',
      session,
      {
        method: 'POST',
        jsonBody: {
          quantity,
          product: 'I',
          validity: 'DAY',
          price: protectionPct > 0 ? protectedBuyPrice : 0,
          tag: 'EASYAUTOTRADE',
          instrument_token: `NSE_EQ|${symbol}`,
          order_type: protectionPct > 0 ? 'LIMIT' : 'MARKET',
          transaction_type: 'BUY',
          disclosed_quantity: 0,
          trigger_price: 0,
          is_amo: false,
        },
      }
    );
    return {
      orderId: order?.order_id || `UPSTOX-${Date.now()}`,
      slOrderId: null,
      symbol,
      quantity,
      buyPrice: lastPrice,
      investedAmount: round2(quantity * lastPrice),
      stopLossPrice,
      targetPrice,
    };
  }

  if (session.brokerId === 'dhan') {
    const order = await dhanRequest<{ orderId?: string }>(
      '/v2/orders',
      session,
      {
        method: 'POST',
        jsonBody: {
          dhanClientId: readEnv('DHAN_CLIENT_ID') || session.userId,
          transactionType: 'BUY',
          exchangeSegment: 'NSE_EQ',
          productType: 'INTRADAY',
          orderType: protectionPct > 0 ? 'LIMIT' : 'MARKET',
          ...(protectionPct > 0 ? { price: protectedBuyPrice } : {}),
          validity: 'DAY',
          tradingSymbol: symbol,
          quantity,
        },
      }
    );
    return {
      orderId: order?.orderId || `DHAN-${Date.now()}`,
      slOrderId: null,
      symbol,
      quantity,
      buyPrice: lastPrice,
      investedAmount: round2(quantity * lastPrice),
      stopLossPrice,
      targetPrice,
    };
  }

  // Custom Broker REST order placement
  const customOrder = await customBrokerRequest<{ orderId?: string }>(
    '/orders/entry',
    session,
    {
      method: 'POST',
      jsonBody: {
        exchange: 'NSE',
        symbol,
        side: 'BUY',
        product: 'MIS',
        quantity,
        stopLossPrice,
        targetPrice,
        marketProtectionPercent: protectionPct,
        protectedPrice: protectionPct > 0 ? protectedBuyPrice : undefined,
      },
    }
  );
  return {
    orderId: customOrder?.orderId || `CUSTOM-${Date.now()}`,
    slOrderId: null,
    symbol,
    quantity,
    buyPrice: lastPrice,
    investedAmount: round2(quantity * lastPrice),
    stopLossPrice,
    targetPrice,
  };
}

// =========================================================================
// 13. Unified Live Exit Order Adapter
// =========================================================================
export async function placeBrokerExitOrder(
  session: BrokerSessionEntry,
  params: {
    symbol: string;
    quantity: number;
    slOrderId: string | null;
    marketProtectionPercent?: number;
    referencePrice?: number;
  }
): Promise<{ exitOrderId: string; symbol: string; quantity: number }> {
  const {
    symbol,
    quantity,
    slOrderId,
    marketProtectionPercent = 0,
    referencePrice = 0,
  } = params;

  const protectionPct =
    Number.isFinite(marketProtectionPercent) && marketProtectionPercent > 0
      ? Math.min(5, Math.max(0.5, marketProtectionPercent))
      : 0;
  const protectedSellPrice =
    protectionPct > 0 && Number.isFinite(referencePrice) && referencePrice > 0
      ? roundToNseTick(referencePrice * (1 - protectionPct / 100))
      : 0;

  if (session.brokerId === 'zerodha') {
    if (slOrderId) {
      try {
        await kiteRequest(
          `/orders/regular/${encodeURIComponent(slOrderId)}`,
          session,
          { method: 'DELETE' }
        );
      } catch {
        // SL order may already have triggered
      }
    }
    const exitForm: Record<string, string> = {
      exchange: 'NSE',
      tradingsymbol: symbol,
      transaction_type: 'SELL',
      quantity: String(quantity),
      product: 'MIS',
      order_type: 'MARKET',
      validity: 'DAY',
      tag: 'EASYAUTOEXIT',
    };
    if (protectionPct > 0) {
      exitForm['market_protection'] = String(protectionPct);
    }

    const exitOrder = await kiteRequest<{ order_id: string }>(
      '/orders/regular',
      session,
      {
        method: 'POST',
        formBody: exitForm,
      }
    );
    return { exitOrderId: exitOrder.order_id, symbol, quantity };
  }

  if (session.brokerId === 'angelone') {
    const order = await angelRequest<{ orderid?: string }>(
      '/rest/secure/angelbroking/order/v1/placeOrder',
      session,
      {
        method: 'POST',
        jsonBody: {
          variety: 'NORMAL',
          tradingsymbol: `${symbol}-EQ`,
          transactiontype: 'SELL',
          exchange: 'NSE',
          ordertype: protectedSellPrice > 0 ? 'LIMIT' : 'MARKET',
          price: protectedSellPrice > 0 ? protectedSellPrice.toFixed(2) : '0',
          producttype: 'INTRADAY',
          duration: 'DAY',
          quantity: String(quantity),
        },
      }
    );
    return {
      exitOrderId: order?.orderid || `ANGEL-EXIT-${Date.now()}`,
      symbol,
      quantity,
    };
  }

  if (session.brokerId === 'groww') {
    const order = await growwRequest<{ groww_order_id?: string }>(
      '/v1/order/create',
      session,
      {
        method: 'POST',
        jsonBody: {
          trading_symbol: symbol,
          quantity,
          validity: 'DAY',
          exchange: 'NSE',
          segment: 'CASH',
          product: 'MIS',
          order_type: protectedSellPrice > 0 ? 'LIMIT' : 'MARKET',
          ...(protectedSellPrice > 0 ? { price: protectedSellPrice } : {}),
          transaction_type: 'SELL',
        },
      }
    );
    return {
      exitOrderId: order?.groww_order_id || `GROWW-EXIT-${Date.now()}`,
      symbol,
      quantity,
    };
  }

  if (session.brokerId === 'upstox') {
    const order = await upstoxRequest<{ order_id?: string }>(
      '/v2/order/place',
      session,
      {
        method: 'POST',
        jsonBody: {
          quantity,
          product: 'I',
          validity: 'DAY',
          price: protectedSellPrice > 0 ? protectedSellPrice : 0,
          tag: 'EASYAUTOEXIT',
          instrument_token: `NSE_EQ|${symbol}`,
          order_type: protectedSellPrice > 0 ? 'LIMIT' : 'MARKET',
          transaction_type: 'SELL',
          disclosed_quantity: 0,
          trigger_price: 0,
          is_amo: false,
        },
      }
    );
    return {
      exitOrderId: order?.order_id || `UPSTOX-EXIT-${Date.now()}`,
      symbol,
      quantity,
    };
  }

  if (session.brokerId === 'dhan') {
    const order = await dhanRequest<{ orderId?: string }>(
      '/v2/orders',
      session,
      {
        method: 'POST',
        jsonBody: {
          dhanClientId: readEnv('DHAN_CLIENT_ID') || session.userId,
          transactionType: 'SELL',
          exchangeSegment: 'NSE_EQ',
          productType: 'INTRADAY',
          orderType: protectedSellPrice > 0 ? 'LIMIT' : 'MARKET',
          ...(protectedSellPrice > 0 ? { price: protectedSellPrice } : {}),
          validity: 'DAY',
          tradingSymbol: symbol,
          quantity,
        },
      }
    );
    return {
      exitOrderId: order?.orderId || `DHAN-EXIT-${Date.now()}`,
      symbol,
      quantity,
    };
  }

  const customOrder = await customBrokerRequest<{ exitOrderId?: string }>(
    '/orders/exit',
    session,
    {
      method: 'POST',
      jsonBody: {
        exchange: 'NSE',
        symbol,
        side: 'SELL',
        product: 'MIS',
        quantity,
        slOrderId,
        marketProtectionPercent: protectionPct,
        protectedPrice: protectedSellPrice > 0 ? protectedSellPrice : undefined,
      },
    }
  );
  return {
    exitOrderId: customOrder?.exitOrderId || `CUSTOM-EXIT-${Date.now()}`,
    symbol,
    quantity,
  };
}

// =========================================================================
// 14. Upstream Session Revocation on Logout (Best Effort)
// =========================================================================
export async function revokeBrokerSession(
  session: BrokerSessionEntry
): Promise<void> {
  try {
    if (session.brokerId === 'zerodha') {
      const apiKey = readEnv('KITE_API_KEY');
      if (!apiKey) return;
      const params = new URLSearchParams({
        api_key: apiKey,
        access_token: session.accessToken,
      });
      await fetch(`https://api.kite.trade/session/token?${params.toString()}`, {
        method: 'DELETE',
        headers: { 'X-Kite-Version': '3' },
      });
    } else if (session.brokerId === 'angelone') {
      await angelRequest(
        '/rest/secure/angelbroking/user/v1/logout',
        session,
        { method: 'POST', jsonBody: { clientcode: session.userId } }
      );
    }
  } catch {
    // Always clear local session even if upstream revocation fails
  }
}
