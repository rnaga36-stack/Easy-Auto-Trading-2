import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteBrokerSession,
  getBrokerSession,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveBrokerSession,
  type BrokerId,
  type BrokerSessionEntry,
} from './server/oauthHelpers.ts';
import {
  ALLOWED_SYMBOL_SET,
  buildBrokerAuthUrl,
  completeBrokerOAuthCallback,
  connectServerSessionBroker,
  fetchBrokerPortfolio,
  fetchBrokerQuotes,
  getBrokerDescriptors,
  isValidBrokerId,
  placeBrokerEntryOrder,
  placeBrokerExitOrder,
  revokeBrokerSession,
} from './server/brokers.ts';
import {
  generateSpeechWavBase64,
  generateVoiceAnalysis,
  transcribeVoiceQuery,
} from './server/geminiVoice.ts';

dotenv.config();

const MAX_BUDGET_INR = 100000;

function requireBrokerSession(
  req: Request,
  res: Response
): BrokerSessionEntry | null {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getBrokerSession(sid);
  if (!session) {
    res.status(401).json({ error: 'Not connected to any broker account.' });
    return null;
  }
  return session;
}

const app = express();
// Required behind Nginx reverse proxy so Express emits Secure cookies over X-Forwarded-Proto: https
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

// Matches /auth/callback and /auth/callback/:broker via cookie path prefix
const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

// 1. Check multi-broker configuration & active session status
app.get(['/api/broker/status', '/api/kite/status'], (req, res) => {
  const brokers = getBrokerDescriptors();
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getBrokerSession(sid);

  res.json({
    connected: Boolean(session),
    activeBrokerId: session?.brokerId ?? null,
    activeBrokerName: session?.brokerName ?? null,
    userId: session?.userId ?? null,
    userName: session?.userName ?? null,
    brokers,
  });
});

// 2. Generate OAuth authorization URL for selected broker (Zerodha, Angel One, Upstox, Custom OAuth)
app.get(['/api/broker/auth-url', '/api/kite/auth-url'], (req, res) => {
  const requestedBroker =
    typeof req.query['broker'] === 'string'
      ? req.query['broker'].toLowerCase()
      : 'zerodha';

  if (!isValidBrokerId(requestedBroker)) {
    res.status(400).json({ error: 'Unsupported broker selected.' });
    return;
  }

  try {
    const { state, nonce } = createOAuthState(requestedBroker);
    const url = buildBrokerAuthUrl(requestedBroker, state);

    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_BASE,
      maxAge: 10 * 60 * 1000,
    });

    res.json({ url, brokerId: requestedBroker });
  } catch (err) {
    res.status(400).json({
      error:
        err instanceof Error
          ? err.message
          : 'Unable to generate broker login URL.',
    });
  }
});

// 3. Direct server-side API Key + Secret handshake for brokers without redirect OAuth (Groww, Dhan, Custom)
app.post('/api/broker/connect', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const brokerId =
    typeof req.body?.broker === 'string'
      ? req.body.broker.toLowerCase()
      : '';
  if (!isValidBrokerId(brokerId)) {
    res.status(400).json({ error: 'Unsupported broker selected.' });
    return;
  }

  try {
    const sessionData = await connectServerSessionBroker(brokerId);
    const sessionId = crypto.randomBytes(32).toString('hex');
    saveBrokerSession(sessionId, sessionData);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({
      ok: true,
      brokerId: sessionData.brokerId,
      brokerName: sessionData.brokerName,
      userId: sessionData.userId,
      userName: sessionData.userName,
    });
  } catch (err) {
    res.status(400).json({
      error:
        err instanceof Error
          ? err.message
          : 'Broker API authentication failed.',
    });
  }
});

// 4. Multi-Broker OAuth Callback Handler (with and without trailing slash & broker param)
async function handleOAuthCallback(
  req: Request,
  res: Response,
  routeBrokerParam?: string
) {
  const expectedBroker: BrokerId | undefined = isValidBrokerId(routeBrokerParam)
    ? routeBrokerParam
    : undefined;

  const state =
    typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  const verifiedBrokerId = consumeOAuthState(state, stateNonce, expectedBroker);
  if (!verifiedBrokerId) {
    res
      .status(400)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          'Invalid or expired broker login state. Please try connecting again.'
        )
      );
    return;
  }

  const queryParams: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (typeof v === 'string') queryParams[k] = v;
  }

  try {
    const sessionData = await completeBrokerOAuthCallback(
      verifiedBrokerId,
      queryParams
    );

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveBrokerSession(sessionId, sessionData);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error(`Broker OAuth callback error (${verifiedBrokerId}):`, err);
    // Use 500 (never 502/503/504) so AI Studio Nginx proxy does not intercept
    res
      .status(500)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          err instanceof Error
            ? err.message
            : 'Broker session exchange failed'
        )
      );
  }
}

app.get(['/auth/callback', '/auth/callback/'], (req, res) => {
  void handleOAuthCallback(req, res);
});

app.get(['/auth/callback/:broker', '/auth/callback/:broker/'], (req, res) => {
  const brokerParam =
    typeof req.params['broker'] === 'string'
      ? req.params['broker'].toLowerCase()
      : undefined;
  void handleOAuthCallback(req, res, brokerParam);
});

// 5. Logout & revoke active broker session (Origin CSRF verified)
app.post(['/api/broker/logout', '/api/kite/logout'], async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getBrokerSession(sid);

  if (session) {
    await revokeBrokerSession(session);
  }

  deleteBrokerSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// 6. Fetch live NSE market quotes & momentum scores via connected broker
app.get(['/api/broker/quotes', '/api/kite/quotes'], async (req, res) => {
  const session = requireBrokerSession(req, res);
  if (!session) return;

  try {
    const stocks = await fetchBrokerQuotes(session);
    res.json({ stocks, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(400).json({
      error:
        err instanceof Error
          ? err.message
          : `Failed to fetch live quotes from ${session.brokerName}`,
    });
  }
});

// 7. Fetch live equity margins, intraday MIS positions, and completed orders
app.get(['/api/broker/portfolio', '/api/kite/portfolio'], async (req, res) => {
  const session = requireBrokerSession(req, res);
  if (!session) return;

  try {
    const portfolio = await fetchBrokerPortfolio(session);
    res.json(portfolio);
  } catch (err) {
    res.status(400).json({
      error:
        err instanceof Error
          ? err.message
          : `Failed to fetch portfolio from ${session.brokerName}`,
    });
  }
});

// 8. Place LIVE NSE MIS Entry Order + Protective Stop-Loss
app.post(
  ['/api/broker/orders/entry', '/api/kite/orders/entry'],
  async (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }

    const session = requireBrokerSession(req, res);
    if (!session) return;

    const symbol =
      typeof req.body?.symbol === 'string'
        ? req.body.symbol.trim().toUpperCase()
        : '';
    const budget = Number(req.body?.budget);
    const rawSlPct =
      req.body?.stopLossPercent !== undefined
        ? Number(req.body.stopLossPercent)
        : 2;
    const rawTpPct =
      req.body?.takeProfitPercent !== undefined
        ? Number(req.body.takeProfitPercent)
        : 4;

    if (!ALLOWED_SYMBOL_SET.has(symbol)) {
      res.status(400).json({ error: 'Unsupported NSE symbol.' });
      return;
    }
    if (!Number.isFinite(budget) || budget < 100 || budget > MAX_BUDGET_INR) {
      res.status(400).json({
        error: `Budget must be between ₹100 and ₹${MAX_BUDGET_INR.toLocaleString('en-IN')}.`,
      });
      return;
    }

    const stopLossPercent = Number.isFinite(rawSlPct)
      ? Math.min(15, Math.max(0.5, rawSlPct))
      : 2;
    const takeProfitPercent = Number.isFinite(rawTpPct)
      ? Math.min(25, Math.max(1, rawTpPct))
      : 4;
    const rawMpPct =
      req.body?.marketProtectionPercent !== undefined
        ? Number(req.body.marketProtectionPercent)
        : 0;
    const marketProtectionPercent =
      Number.isFinite(rawMpPct) && rawMpPct > 0
        ? Math.min(5, Math.max(0.5, rawMpPct))
        : 0;

    try {
      const result = await placeBrokerEntryOrder(session, {
        symbol,
        budget,
        stopLossPercent,
        takeProfitPercent,
        marketProtectionPercent,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : `Live order placement failed on ${session.brokerName}`,
      });
    }
  }
);

// 9. Exit LIVE NSE MIS Position
app.post(
  ['/api/broker/orders/exit', '/api/kite/orders/exit'],
  async (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }

    const session = requireBrokerSession(req, res);
    if (!session) return;

    const symbol =
      typeof req.body?.symbol === 'string'
        ? req.body.symbol.trim().toUpperCase()
        : '';
    const quantity = Number(req.body?.quantity);
    const slOrderId =
      typeof req.body?.slOrderId === 'string' &&
      /^[a-zA-Z0-9_-]{1,64}$/.test(req.body.slOrderId)
        ? req.body.slOrderId
        : null;

    if (!ALLOWED_SYMBOL_SET.has(symbol)) {
      res.status(400).json({ error: 'Unsupported NSE symbol.' });
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
      res.status(400).json({ error: 'Invalid exit quantity.' });
      return;
    }

    const rawMpPct =
      req.body?.marketProtectionPercent !== undefined
        ? Number(req.body.marketProtectionPercent)
        : 0;
    const marketProtectionPercent =
      Number.isFinite(rawMpPct) && rawMpPct > 0
        ? Math.min(5, Math.max(0.5, rawMpPct))
        : 0;
    const rawRefPrice = Number(req.body?.referencePrice);
    const referencePrice =
      Number.isFinite(rawRefPrice) && rawRefPrice > 0 ? rawRefPrice : 0;

    try {
      const result = await placeBrokerExitOrder(session, {
        symbol,
        quantity,
        slOrderId,
        marketProtectionPercent,
        referencePrice,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : `Live position exit failed on ${session.brokerName}`,
      });
    }
  }
);

// 10. Server-Side Gemini AI Voice Analysis + Auto-Read TTS (Tamil, English, Hindi)
const VALID_AI_LANGS = new Set(['ta', 'en', 'hi']);
const VALID_AI_MODES = new Set(['daily_update', 'stock_analysis', 'question']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
]);

app.post('/api/ai/voice-analyze', async (req, res) => {
  const rawLang = typeof req.body?.lang === 'string' ? req.body.lang : 'ta';
  const lang = (VALID_AI_LANGS.has(rawLang) ? rawLang : 'ta') as
    | 'ta'
    | 'en'
    | 'hi';
  const rawMode =
    typeof req.body?.mode === 'string' ? req.body.mode : 'question';
  const mode = (VALID_AI_MODES.has(rawMode) ? rawMode : 'question') as
    | 'daily_update'
    | 'stock_analysis'
    | 'question';
  const question =
    typeof req.body?.question === 'string'
      ? req.body.question.trim().slice(0, 600)
      : '';
  const autoSpeak = req.body?.autoSpeak !== false;
  const dailySnapshot =
    req.body?.dailySnapshot && typeof req.body.dailySnapshot === 'object'
      ? (req.body.dailySnapshot as Record<string, unknown>)
      : {};
  const stockSnapshot =
    req.body?.stockSnapshot && typeof req.body.stockSnapshot === 'object'
      ? (req.body.stockSnapshot as Record<string, unknown>)
      : null;

  try {
    const analysis = await generateVoiceAnalysis({
      lang,
      mode,
      question:
        question ||
        (mode === 'daily_update'
          ? 'Give me today trading update.'
          : 'Analyze this stock across 1D to 1Y timeframes and give an overall outlook.'),
      dailySnapshot,
      stockSnapshot,
    });

    let audioBase64: string | null = null;
    let ttsError: string | null = null;
    if (autoSpeak && analysis.spokenSummary) {
      try {
        audioBase64 = await generateSpeechWavBase64(
          analysis.spokenSummary,
          lang
        );
      } catch (ttsErr) {
        console.error('Gemini TTS generation error:', ttsErr);
        ttsError =
          ttsErr instanceof Error ? ttsErr.message : 'TTS audio unavailable';
      }
    }

    res.json({
      analysis,
      audioBase64,
      audioMimeType: audioBase64 ? 'audio/wav' : null,
      ttsError,
    });
  } catch (err) {
    console.error('Gemini voice analysis error:', err);
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'AI Voice analysis failed. Please check GEMINI_API_KEY in Settings > Secrets.',
    });
  }
});

// 11. Standalone Gemini Text-to-Speech (Read Aloud / Replay)
app.post('/api/ai/tts', async (req, res) => {
  const rawLang = typeof req.body?.lang === 'string' ? req.body.lang : 'ta';
  const lang = (VALID_AI_LANGS.has(rawLang) ? rawLang : 'ta') as
    | 'ta'
    | 'en'
    | 'hi';
  const text =
    typeof req.body?.text === 'string'
      ? req.body.text.trim().slice(0, 1200)
      : '';

  if (!text) {
    res.status(400).json({ error: 'Text is required for speech synthesis.' });
    return;
  }

  try {
    const audioBase64 = await generateSpeechWavBase64(text, lang);
    if (!audioBase64) {
      res.status(500).json({ error: 'No audio returned by Gemini TTS.' });
      return;
    }
    res.json({ audioBase64, audioMimeType: 'audio/wav' });
  } catch (err) {
    console.error('Gemini TTS endpoint error:', err);
    res.status(500).json({
      error:
        err instanceof Error ? err.message : 'Unable to generate voice audio.',
    });
  }
});

// 12. Server-Side Gemini Voice Transcription (Tamil, English, Hindi speech-to-text)
app.post('/api/ai/transcribe', async (req, res) => {
  const rawLang = typeof req.body?.lang === 'string' ? req.body.lang : 'ta';
  const lang = (VALID_AI_LANGS.has(rawLang) ? rawLang : 'ta') as
    | 'ta'
    | 'en'
    | 'hi';
  const audioBase64 =
    typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
  const rawMime =
    typeof req.body?.mimeType === 'string'
      ? req.body.mimeType.split(';')[0].trim().toLowerCase()
      : 'audio/webm';
  const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';

  if (!audioBase64 || audioBase64.length > 4_500_000) {
    res.status(400).json({ error: 'Valid voice recording is required.' });
    return;
  }

  try {
    const transcript = await transcribeVoiceQuery(audioBase64, mimeType, lang);
    res.json({ transcript });
  } catch (err) {
    console.error('Gemini transcription error:', err);
    res.status(500).json({
      error:
        err instanceof Error ? err.message : 'Unable to transcribe audio.',
    });
  }
});

// 13. Android Digital Asset Links (for pure TWA .apk full-screen mode with zero browser URL bar)
const LOCAL_APK_PATH = path.resolve('public/downloads/easy-auto-trading.apk');

function isValidApkBinary(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;
    const stats = fs.statSync(filePath);
    if (!stats.isFile() || stats.size < 1024) return false;
    const fd = fs.openSync(filePath, 'r');
    const header = Buffer.alloc(4);
    fs.readSync(fd, header, 0, 4, 0);
    fs.closeSync(fd);
    // Genuine Android APK files are ZIP archives starting with PK\x03\x04
    return (
      header[0] === 0x50 &&
      header[1] === 0x4b &&
      header[2] === 0x03 &&
      header[3] === 0x04
    );
  } catch {
    return false;
  }
}

function getSafeExternalApkUrl(): string | null {
  const raw = (process.env['ANDROID_APK_URL'] ?? '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

app.get('/.well-known/assetlinks.json', (_req, res) => {
  const packageName = (
    process.env['ANDROID_PACKAGE_NAME'] ?? 'com.easyautotrading.app'
  ).trim();
  const fingerprintsRaw = (process.env['ANDROID_SHA256_FINGERPRINT'] ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=300');

  if (fingerprintsRaw.length === 0) {
    res.json([]);
    return;
  }

  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: packageName,
        sha256_cert_fingerprints: fingerprintsRaw,
      },
    },
  ]);
});

// 14. Check whether a compiled signed Android .apk binary is available for direct download
app.get('/api/pwa/apk-status', (req, res) => {
  const localValid = isValidApkBinary(LOCAL_APK_PATH);
  const externalUrl = getSafeExternalApkUrl();
  const hasDirectApk = localValid || Boolean(externalUrl);
  const configuredAppUrl = (process.env['APP_URL'] ?? '').trim();
  const host = req.get('host') ?? '';
  const proto = req.get('x-forwarded-proto')?.split(',')[0].trim() || req.protocol;
  const fallbackOrigin = host ? `${proto}://${host}` : '';
  const publicOrigin =
    configuredAppUrl.startsWith('https://') && !configuredAppUrl.includes('MY_APP_URL')
      ? configuredAppUrl
      : fallbackOrigin;

  res.json({
    hasDirectApk,
    downloadUrl: hasDirectApk ? '/api/pwa/apk-download' : null,
    fileSizeBytes: localValid ? fs.statSync(LOCAL_APK_PATH).size : null,
    packageName: (
      process.env['ANDROID_PACKAGE_NAME'] ?? 'com.easyautotrading.app'
    ).trim(),
    appUrl: publicOrigin,
    manifestUrl: publicOrigin ? `${publicOrigin.replace(/\/$/, '')}/manifest.webmanifest` : '/manifest.webmanifest',
  });
});

// 15. Serve genuine signed Android .apk binary if present (never serves a fake file)
app.get('/api/pwa/apk-download', (_req, res) => {
  if (isValidApkBinary(LOCAL_APK_PATH)) {
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="EasyAutoTrading.apk"'
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(LOCAL_APK_PATH);
    return;
  }

  const externalUrl = getSafeExternalApkUrl();
  if (externalUrl) {
    res.redirect(302, externalUrl);
    return;
  }

  res.status(404).json({
    error:
      'No signed .apk binary is currently uploaded on this server. Use the PWA/WebAPK install or generate a signed .apk using PWABuilder with your published URL.',
  });
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  const httpServer = http.createServer(app);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Easy Auto Trading server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
