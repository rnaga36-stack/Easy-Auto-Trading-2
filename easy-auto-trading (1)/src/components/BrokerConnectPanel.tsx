import { useEffect, useRef, useState } from 'react';
import {
  Link2,
  LogOut,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import type {
  BrokerDescriptor,
  BrokerId,
  BrokerStatus,
} from '../types/trading';

interface BrokerConnectPanelProps {
  status: BrokerStatus | null;
  loading: boolean;
  onStatusChanged: () => Promise<void>;
  tr: (key: string) => string;
}

const FALLBACK_BROKERS: BrokerDescriptor[] = [
  {
    id: 'angelone',
    name: 'Angel One Broking',
    shortName: 'Angel One',
    apiProduct: 'SmartAPI',
    portalUrl: 'https://smartapi.angelone.in',
    authType: 'oauth_popup',
    configured: false,
    envKeys: ['ANGELONE_API_KEY', 'ANGELONE_API_SECRET'],
    redirectUrl: '',
  },
  {
    id: 'zerodha',
    name: 'Zerodha Broking',
    shortName: 'Zerodha',
    apiProduct: 'Kite Connect v3',
    portalUrl: 'https://developers.kite.trade',
    authType: 'oauth_popup',
    configured: false,
    envKeys: ['KITE_API_KEY', 'KITE_API_SECRET'],
    redirectUrl: '',
  },
  {
    id: 'groww',
    name: 'Groww Broking',
    shortName: 'Groww',
    apiProduct: 'Groww Trade API',
    portalUrl: 'https://groww.in/trade-api',
    authType: 'server_session',
    configured: false,
    envKeys: ['GROWW_API_KEY', 'GROWW_API_SECRET'],
    redirectUrl: '',
  },
  {
    id: 'upstox',
    name: 'Upstox Broking',
    shortName: 'Upstox',
    apiProduct: 'Upstox API v2',
    portalUrl: 'https://account.upstox.com/developer/apps',
    authType: 'oauth_popup',
    configured: false,
    envKeys: ['UPSTOX_API_KEY', 'UPSTOX_API_SECRET'],
    redirectUrl: '',
  },
  {
    id: 'dhan',
    name: 'Dhan Broking',
    shortName: 'Dhan',
    apiProduct: 'DhanHQ API v2',
    portalUrl: 'https://dhanhq.co',
    authType: 'server_session',
    configured: false,
    envKeys: ['DHAN_CLIENT_ID', 'DHAN_API_KEY', 'DHAN_API_SECRET'],
    redirectUrl: '',
  },
  {
    id: 'custom',
    name: 'Other / Custom Broker',
    shortName: 'Other Broker',
    apiProduct: 'Universal REST / OAuth API',
    portalUrl: '',
    authType: 'server_session',
    configured: false,
    envKeys: [
      'CUSTOM_BROKER_NAME',
      'CUSTOM_BROKER_API_KEY',
      'CUSTOM_BROKER_API_SECRET',
      'CUSTOM_BROKER_API_BASE',
    ],
    redirectUrl: '',
  },
];

const SELECTED_BROKER_STORAGE_KEY = 'easy_auto_trade_selected_broker';

function loadSelectedBroker(): BrokerId {
  try {
    const saved = window.localStorage.getItem(SELECTED_BROKER_STORAGE_KEY);
    if (
      saved === 'zerodha' ||
      saved === 'angelone' ||
      saved === 'groww' ||
      saved === 'upstox' ||
      saved === 'dhan' ||
      saved === 'custom'
    ) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'angelone';
}

export function BrokerConnectPanel({
  status,
  loading,
  onStatusChanged,
  tr,
}: BrokerConnectPanelProps) {
  const [selectedBrokerId, setSelectedBrokerId] =
    useState<BrokerId>(loadSelectedBroker);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const brokers =
    status?.brokers && status.brokers.length > 0
      ? status.brokers
      : FALLBACK_BROKERS;

  const selectedBroker =
    brokers.find((b) => b.id === selectedBrokerId) || brokers[0];

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SELECTED_BROKER_STORAGE_KEY,
        selectedBrokerId
      );
    } catch {
      // Ignore storage write errors
    }
  }, [selectedBrokerId]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Strict exact same-origin check (never trust wildcard origins)
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(null);
        void onStatusChanged();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(
          typeof event.data.error === 'string'
            ? event.data.error
            : 'Broker authentication failed'
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [onStatusChanged]);

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleConnect = async () => {
    if (!selectedBroker) return;
    setError(null);
    setConnecting(true);

    try {
      // Direct server-side API Key + API Secret handshake (Groww, Dhan, Custom REST)
      if (selectedBroker.authType === 'server_session') {
        const resp = await fetch('/api/broker/connect', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ broker: selectedBroker.id }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!resp.ok || !data.ok) {
          throw new Error(
            data.error || `Unable to connect ${selectedBroker.name}`
          );
        }
        setConnecting(false);
        await onStatusChanged();
        return;
      }

      // OAuth popup flow (Angel One SmartAPI, Zerodha Kite, Upstox, Custom OAuth)
      const resp = await fetch(
        `/api/broker/auth-url?broker=${encodeURIComponent(selectedBroker.id)}`,
        { credentials: 'include' }
      );
      const data = (await resp.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!resp.ok || !data.url) {
        throw new Error(
          data.error || `Unable to generate login URL for ${selectedBroker.name}`
        );
      }

      const popup = window.open(
        data.url,
        'broker_oauth_popup',
        'width=560,height=680'
      );
      if (!popup) {
        setConnecting(false);
        setError(tr('broker_popup_blocked'));
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        // Re-check status in case COOP severed window.opener
        await onStatusChanged();
      }, 500);
    } catch (err) {
      setConnecting(false);
      setError(err instanceof Error ? err.message : 'Broker connection failed');
    }
  };

  const handleDisconnect = async () => {
    setError(null);
    setDisconnecting(true);
    try {
      await fetch('/api/broker/logout', {
        method: 'POST',
        credentials: 'include',
      });
      await onStatusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logout failed');
    } finally {
      setDisconnecting(false);
    }
  };

  const displayRedirectUrl =
    selectedBroker.redirectUrl ||
    `${window.location.origin}/auth/callback/${selectedBroker.id}`;

  // Connected state view
  if (status?.connected) {
    return (
      <section className="rounded-xl border border-[#C6DED5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
              <h2 className="text-sm font-semibold text-[#111917]">
                {status.activeBrokerName || tr('broker_panel_title')}
              </h2>
            </div>
            <p className="mt-1 text-xs font-medium text-[#15803D]">
              {tr('broker_connected_as')}: {status.userName} ({status.userId})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onStatusChanged()}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] px-3 text-xs font-semibold text-[#3D4A45] transition-colors hover:border-[#0D7A5F] hover:text-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              {tr('broker_sync_portfolio')}
            </button>
            <button
              type="button"
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEEBEB] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              {tr('broker_disconnect_btn')}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B91C1C]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[#D4E3DD] bg-white p-5">
      {/* Top Heading + Active Connect Button */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#111917]">
            {tr('broker_panel_title')}
          </h2>
          <p className="mt-1 text-xs text-[#52605B]">
            {tr('broker_panel_subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleConnect}
          disabled={connecting || !selectedBroker.configured}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0D7A5F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#095945] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Link2 className="h-3.5 w-3.5" />
          {connecting
            ? tr('broker_connecting')
            : `${tr('broker_connect_prefix')} ${selectedBroker.shortName}`}
        </button>
      </div>

      {/* Universal 6-Broker Selector Grid */}
      <div
        className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
        role="radiogroup"
        aria-label={tr('broker_select_label')}
      >
        {brokers.map((broker) => {
          const isSelected = broker.id === selectedBroker.id;
          return (
            <button
              key={broker.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => {
                setSelectedBrokerId(broker.id);
                setError(null);
              }}
              className={`flex flex-col items-start rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#0D7A5F] bg-[#EFF8F5]'
                  : 'border-[#E2E8E5] bg-[#F8FAF9] hover:border-[#0D7A5F]/50 hover:bg-white'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <span
                  className={`truncate text-xs font-bold ${
                    isSelected ? 'text-[#0D7A5F]' : 'text-[#111917]'
                  }`}
                >
                  {broker.shortName}
                </span>
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    broker.configured ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                  }`}
                  title={
                    broker.configured
                      ? tr('broker_ready_label')
                      : tr('broker_needs_keys_label')
                  }
                />
              </div>
              <span className="mt-0.5 truncate text-[11px] text-[#64706B]">
                {broker.apiProduct}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Broker API Key & API Secret Server Setup Guide */}
      <div className="mt-4 rounded-lg border border-[#E5ECE9] bg-[#F8FAF9] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111917]">
            <KeyRound className="h-3.5 w-3.5 text-[#0D7A5F]" />
            <span>
              {selectedBroker.name} — {tr('broker_api_keys_heading')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {selectedBroker.configured ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {tr('broker_ready_label')}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-[#B45309]">
                {tr('broker_needs_keys_label')}
              </span>
            )}

            {selectedBroker.portalUrl && (
              <a
                href={selectedBroker.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D7A5F] hover:underline"
              >
                <span>{tr('broker_api_portal')}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[#52605B]">
          {tr('broker_secrets_instruction')}
        </p>

        {/* Required Server Secret Keys with 1-Click Copy */}
        <div className="mt-2.5 flex flex-wrap gap-2">
          {selectedBroker.envKeys.map((envKey) => (
            <button
              key={envKey}
              type="button"
              onClick={() => void handleCopyText(envKey, envKey)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D5DFDB] bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#111917] transition-colors hover:border-[#0D7A5F] hover:text-[#0D7A5F] cursor-pointer"
              title={tr('copy_url')}
            >
              <span>{envKey}</span>
              {copiedKey === envKey ? (
                <Check className="h-3 w-3 text-[#15803D]" />
              ) : (
                <Copy className="h-3 w-3 text-[#64706B]" />
              )}
            </button>
          ))}
        </div>

        {/* Redirect URL Row (for OAuth brokers) */}
        {selectedBroker.authType === 'oauth_popup' && (
          <div className="mt-3 flex flex-col gap-2 border-t border-[#E5ECE9] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-[#64706B]">
                {tr('broker_redirect_label')} ({selectedBroker.shortName})
              </span>
              <code className="mt-0.5 block truncate font-mono text-xs text-[#111917]">
                {displayRedirectUrl}
              </code>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyText('redirect', displayRedirectUrl)}
              className="inline-flex h-8 items-center gap-1 self-start rounded-md border border-[#D5DFDB] bg-white px-2.5 text-xs font-medium text-[#3D4A45] transition-colors hover:border-[#0D7A5F] hover:text-[#0D7A5F] whitespace-nowrap shrink-0 cursor-pointer sm:self-auto"
            >
              {copiedKey === 'redirect' ? (
                <Check className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'redirect' ? tr('copied_url') : tr('copy_url')}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
