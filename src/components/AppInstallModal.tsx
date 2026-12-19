import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Laptop,
  Monitor,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  TabletSmartphone,
  X,
} from 'lucide-react';
import type { ClientOS } from '../hooks/usePWAInstall';
import type { Translations } from '../i18n/translations';
import type { StoreDownloadLinks } from '../services/supabaseStore';

interface AppInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  detectedOS: ClientOS;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallPWA: () => Promise<boolean>;
  downloadLinks: StoreDownloadLinks;
  isSuperAdmin: boolean;
  onSaveDownloadLinks: (
    next: StoreDownloadLinks
  ) => Promise<{ links: StoreDownloadLinks; error?: string }>;
  t: Translations;
}

const OS_TABS: Array<{
  id: ClientOS;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'windows', label: 'Windows', Icon: Monitor },
  { id: 'macos', label: 'macOS', Icon: Laptop },
  { id: 'android', label: 'Android', Icon: Smartphone },
  { id: 'ios', label: 'iOS', Icon: TabletSmartphone },
];

export const AppInstallModal: React.FC<AppInstallModalProps> = ({
  isOpen,
  onClose,
  detectedOS,
  isInstallable,
  isInstalled,
  onInstallPWA,
  downloadLinks,
  isSuperAdmin,
  onSaveDownloadLinks,
  t,
}) => {
  const [selectedOS, setSelectedOS] = useState<ClientOS>(detectedOS);
  const [isPrompting, setIsPrompting] = useState(false);
  const [androidDraft, setAndroidDraft] = useState(downloadLinks.androidApkUrl);
  const [windowsDraft, setWindowsDraft] = useState(
    downloadLinks.windowsInstallerUrl
  );
  const [macosDraft, setMacosDraft] = useState(downloadLinks.macosInstallerUrl);
  const [isSavingLinks, setIsSavingLinks] = useState(false);
  const [linksMessage, setLinksMessage] = useState('');
  const [linksError, setLinksError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedOS(detectedOS);
      setAndroidDraft(downloadLinks.androidApkUrl);
      setWindowsDraft(downloadLinks.windowsInstallerUrl);
      setMacosDraft(downloadLinks.macosInstallerUrl);
      setLinksMessage('');
      setLinksError('');
    }
  }, [isOpen, detectedOS, downloadLinks]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleInstallNow = async () => {
    setIsPrompting(true);
    try {
      const accepted = await onInstallPWA();
      if (accepted) {
        onClose();
      }
    } finally {
      setIsPrompting(false);
    }
  };

  const handleSaveAdminLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingLinks(true);
    setLinksError('');
    setLinksMessage('');
    try {
      const res = await onSaveDownloadLinks({
        androidApkUrl: androidDraft.trim(),
        windowsInstallerUrl: windowsDraft.trim(),
        macosInstallerUrl: macosDraft.trim(),
      });
      if (res.error) {
        setLinksError(res.error);
      } else {
        setLinksMessage(t.adminDirectLinksSaved);
      }
    } finally {
      setIsSavingLinks(false);
    }
  };

  const activeDirectUrl =
    selectedOS === 'android'
      ? downloadLinks.androidApkUrl
      : selectedOS === 'windows'
      ? downloadLinks.windowsInstallerUrl
      : selectedOS === 'macos'
      ? downloadLinks.macosInstallerUrl
      : '';

  const activeDirectLabel =
    selectedOS === 'android'
      ? t.downloadDirectApkButton
      : selectedOS === 'windows'
      ? t.downloadDirectWindowsButton
      : t.downloadDirectMacosButton;

  const activeFallbackText =
    selectedOS === 'windows'
      ? t.windowsFallbackSteps
      : selectedOS === 'macos'
      ? t.macosFallbackSteps
      : t.androidFallbackSteps;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="waney-install-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#030305]/80 backdrop-blur-xl p-3 sm:p-4 overflow-y-auto"
    >
      <div className="modal-enter w-full max-w-lg rounded-[26px] border border-white/[0.14] bg-[rgba(13,14,22,0.95)] shadow-[0_32px_90px_rgba(0,0,0,0.88)] overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Waney & Co Store"
              className="w-10 h-10 rounded-xl object-cover border border-white/[0.12] shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="waney-install-modal-title"
                className="font-display text-base font-semibold text-[#F8FAFC] truncate"
              >
                {t.installModalTitle}
              </h2>
              <p className="text-xs text-[#94A3B8] truncate">
                {t.installModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.pwaIOSGuideClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#94A3B8] hover:text-white hover:bg-white/[0.1] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Platform Tabs */}
        <div className="px-5 pt-4">
          <div
            role="tablist"
            aria-label="Platform"
            className="grid grid-cols-4 gap-1.5 rounded-xl bg-white/[0.04] p-1 border border-white/[0.08]"
          >
            {OS_TABS.map(({ id, label, Icon }) => {
              const active = selectedOS === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedOS(id)}
                  className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-sm'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 space-y-4">
          {selectedOS === 'ios' ? (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#818CF8] shrink-0">
                  <Share className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F8FAFC]">
                    1. {t.iosVisualStep1}
                  </p>
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    Safari → Share
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#F8FAFC] shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F8FAFC]">
                    2. {t.iosVisualStep2}
                  </p>
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    Add to Home Screen
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#4F46E5]/20 border border-[#7C3AED]/30 flex items-center justify-center text-[#C7D2FE] shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-[#F8FAFC] pt-1.5">
                  3. {t.iosVisualStep3}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {isInstalled ? (
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#F8FAFC]">
                      {t.alreadyInstalledTitle}
                    </p>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      {t.alreadyInstalledHint}
                    </p>
                  </div>
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  disabled={isPrompting}
                  onClick={() => void handleInstallNow()}
                  className="spatial-cta-primary w-full h-11 rounded-xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>{t.installNowButton}</span>
                </button>
              ) : null}

              {activeDirectUrl && (
                <a
                  href={activeDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="w-full h-10 rounded-xl border border-white/[0.14] bg-white/[0.04] hover:bg-white/[0.09] text-xs sm:text-sm font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#818CF8]" />
                  <span>{activeDirectLabel}</span>
                </a>
              )}

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#F8FAFC]">
                  {t.browserFallbackHeading} (
                  {OS_TABS.find((o) => o.id === selectedOS)?.label})
                </p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {activeFallbackText}
                </p>
              </div>
            </div>
          )}

          {isSuperAdmin && (
            <form
              onSubmit={handleSaveAdminLinks}
              className="rounded-xl border border-white/[0.1] bg-white/[0.03] p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#A5B4FC]">
                <ShieldCheck className="w-4 h-4" />
                <span>{t.adminDirectLinksHeading}</span>
              </div>

              <div className="space-y-2">
                <input
                  id="admin-android-apk-url"
                  type="url"
                  value={androidDraft}
                  onChange={(e) => setAndroidDraft(e.target.value)}
                  placeholder="Android APK URL (https://.../app.apk)"
                  className="w-full h-9 rounded-lg border border-white/[0.12] bg-[#0B0C12] px-3 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]"
                />
                <input
                  id="admin-windows-exe-url"
                  type="url"
                  value={windowsDraft}
                  onChange={(e) => setWindowsDraft(e.target.value)}
                  placeholder="Windows EXE/MSIX URL"
                  className="w-full h-9 rounded-lg border border-white/[0.12] bg-[#0B0C12] px-3 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]"
                />
                <input
                  id="admin-macos-dmg-url"
                  type="url"
                  value={macosDraft}
                  onChange={(e) => setMacosDraft(e.target.value)}
                  placeholder="macOS DMG/PKG URL"
                  className="w-full h-9 rounded-lg border border-white/[0.12] bg-[#0B0C12] px-3 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              {linksError && (
                <p role="alert" className="text-[11px] font-medium text-rose-400">
                  {linksError}
                </p>
              )}
              {linksMessage && (
                <p className="text-[11px] font-medium text-emerald-300">
                  {linksMessage}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingLinks}
                  className="h-8 px-3.5 rounded-lg bg-[#4F46E5] hover:bg-[#5B52F2] text-xs font-medium text-white transition-colors disabled:opacity-60"
                >
                  {isSavingLinks ? '...' : t.adminDirectLinksSave}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
