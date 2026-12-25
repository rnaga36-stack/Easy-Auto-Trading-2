import { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Smartphone,
  X,
  CheckCircle2,
  Copy,
  Check,
  Package,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  tr: (key: string) => string;
}

interface ApkStatusResponse {
  hasDirectApk: boolean;
  downloadUrl: string | null;
  fileSizeBytes: number | null;
  packageName: string;
  appUrl: string;
  manifestUrl: string;
}

export function PWAInstallButton({ tr }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isEmbedded, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [apkStatus, setApkStatus] = useState<ApkStatusResponse | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/pwa/apk-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApkStatusResponse | null) => {
        if (active && data) {
          setApkStatus(data);
        }
      })
      .catch(() => {
        // Keep fallback client URL when offline
      });
    return () => {
      active = false;
    };
  }, []);

  if (isInstalled && !justInstalled) {
    return null;
  }

  const standaloneUrl =
    apkStatus?.appUrl ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const pwaBuilderUrl = standaloneUrl
    ? `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(standaloneUrl)}`
    : 'https://www.pwabuilder.com/';

  const handleCopyUrl = async () => {
    if (!standaloneUrl) return;
    try {
      await navigator.clipboard.writeText(standaloneUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  const handleClick = async () => {
    if (apkStatus?.hasDirectApk && apkStatus.downloadUrl) {
      const link = document.createElement('a');
      link.href = apkStatus.downloadUrl;
      link.setAttribute('download', 'EasyAutoTrading.apk');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    if (isInstallable) {
      const result = await install();
      if (result === 'accepted') {
        setJustInstalled(true);
        return;
      }
      if (result === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  if (justInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F4FDF7] px-3 py-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        {tr('install_completed_badge')}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D7A5F] bg-[#0D7A5F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#095945] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        {apkStatus?.hasDirectApk
          ? tr('install_download_apk_btn')
          : tr('install_app')}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-[#E2E8E5] bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 shrink-0 text-[#0D7A5F]" />
                <h2
                  id="install-guide-title"
                  className="text-base font-semibold text-[#111917]"
                >
                  {tr('install_guide_title')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={tr('close_label')}
                className="rounded-md p-1 text-[#64706B] hover:bg-[#F1F5F3] hover:text-[#111917] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs leading-relaxed text-[#3D4A45]">
              {apkStatus?.hasDirectApk && apkStatus.downloadUrl && (
                <a
                  href={apkStatus.downloadUrl}
                  download="EasyAutoTrading.apk"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D7A5F] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#095945]"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {tr('install_download_apk_btn')}
                </a>
              )}

              {isEmbedded && (
                <div className="rounded-lg border border-[#BCE3D5] bg-[#EFF8F5] p-3">
                  <p className="font-medium text-[#095945]">
                    {tr('install_iframe_hint')}
                  </p>
                  <a
                    href={standaloneUrl || '/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0D7A5F] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#095945]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    {tr('install_open_browser_btn')}
                  </a>
                </div>
              )}

              {isIOS ? (
                <p>{tr('install_guide_ios')}</p>
              ) : (
                <>
                  <p className="font-medium text-[#111917]">
                    {tr('install_guide_android')}
                  </p>

                  <div className="space-y-2.5 rounded-lg border border-[#E2E8E5] bg-[#F8FAF9] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#111917]">
                      <Package className="h-4 w-4 shrink-0 text-[#0D7A5F]" />
                      <span>{tr('install_apk_section_title')}</span>
                    </div>
                    <p className="text-[#52605B]">{tr('install_guide_apk')}</p>

                    {standaloneUrl && (
                      <div className="flex items-center gap-2 rounded-md border border-[#D5DFDB] bg-white px-2.5 py-1.5">
                        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#3D4A45]">
                          {standaloneUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl()}
                          className="inline-flex shrink-0 items-center gap-1 rounded bg-[#E9F5F1] px-2 py-1 text-[11px] font-semibold text-[#0D7A5F] transition-colors hover:bg-[#D5ECE4] cursor-pointer"
                        >
                          {copiedUrl ? (
                            <>
                              <Check className="h-3 w-3" />
                              {tr('install_copied_url_btn')}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              {tr('install_copy_url_btn')}
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <a
                      href={pwaBuilderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#0D7A5F] bg-white px-3 py-2 text-xs font-bold text-[#0D7A5F] transition-colors hover:bg-[#0D7A5F] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      {tr('install_apk_builder_btn')}
                    </a>

                    <p className="text-[11px] text-[#64706B]">
                      {tr('install_apk_steps')}
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-lg border border-[#D5DFDB] bg-[#F8FAF9] py-2 text-xs font-semibold text-[#3D4A45] transition-colors hover:border-[#0D7A5F] hover:text-[#111917] cursor-pointer"
            >
              {tr('close_label')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
