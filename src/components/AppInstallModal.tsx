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
  badge: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'windows', label: 'Windows', badge: '10 / 11', Icon: Monitor },
  { id: 'macos', label: 'macOS', badge: 'Apple Silicon / Intel', Icon: Laptop },
  { id: 'android', label: 'Android', badge: 'Chrome / APK', Icon: Smartphone },
  { id: 'ios', label: 'iOS', badge: 'Safari', Icon: TabletSmartphone },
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
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#E8EAED] flex items-center justify-between gap-3 bg-[#F8F9FA]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Waney & Co Store"
              className="w-10 h-10 rounded-xl object-cover border border-[#E8EAED] shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="waney-install-modal-title"
                className="text-base font-semibold text-[#202124] truncate"
              >
                {t.installModalTitle}
              </h2>
              <p className="text-xs text-[#5F6368] truncate">
                {t.installModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.pwaIOSGuideClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:text-[#202124] hover:bg-[#E8EAED]/70 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Platform Tabs */}
        <div className="px-5 pt-4">
          <div
            role="tablist"
            aria-label="Platform"
            className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#F1F3F4] p-1 border border-[#E8EAED]"
          >
            {OS_TABS.map(({ id, label, Icon }) => {
              const active = selectedOS === id;
              const isCurrent = detectedOS === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedOS(id)}
                  className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? 'bg-white text-[#01875F] shadow-xs'
                      : 'text-[#5F6368] hover:text-[#202124]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#01875F]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Platform Panel Content */}
        <div className="p-5 space-y-4">
          {selectedOS === 'ios' ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#DADCE0] flex items-center justify-center text-[#007AFF] shrink-0 shadow-2xs">
                    <Share className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#202124]">
                      1. {t.iosVisualStep1}
                    </p>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#E8EAED] px-2.5 py-1 text-[11px] text-[#5F6368]">
                      <Share className="w-3.5 h-3.5 text-[#007AFF]" />
                      <span>Safari → Share</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#DADCE0] flex items-center justify-center text-[#202124] shrink-0 shadow-2xs">
                    <PlusSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#202124]">
                      2. {t.iosVisualStep2}
                    </p>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#E8EAED] px-2.5 py-1 text-[11px] font-medium text-[#202124]">
                      <PlusSquare className="w-3.5 h-3.5 text-[#01875F]" />
                      <span>Add to Home Screen</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#01875F]/10 border border-[#01875F]/20 flex items-center justify-center text-[#01875F] shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-[#202124] pt-1.5">
                    3. {t.iosVisualStep3}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {isInstalled ? (
                <div className="rounded-xl border border-[#01875F]/25 bg-[#F1F8F5] p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#01875F] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#202124]">
                      {t.alreadyInstalledTitle}
                    </p>
                    <p className="text-xs text-[#5F6368] leading-relaxed">
                      {t.alreadyInstalledHint}
                    </p>
                  </div>
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  disabled={isPrompting}
                  onClick={() => void handleInstallNow()}
                  className="w-full h-11 rounded-xl bg-[#01875F] hover:bg-[#017553] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-xs transition-colors disabled:opacity-60"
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
                  className="w-full h-10 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F8F9FA] text-xs sm:text-sm font-medium text-[#202124] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#01875F]" />
                  <span>{activeDirectLabel}</span>
                </a>
              )}

              <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#202124]">
                  {t.browserFallbackHeading} (
                  {OS_TABS.find((o) => o.id === selectedOS)?.label})
                </p>
                <p className="text-xs text-[#5F6368] leading-relaxed">
                  {activeFallbackText}
                </p>
              </div>
            </div>
          )}

          {/* Super Admin Direct Installer Links (.apk / .exe / .msix / .dmg) */}
          {isSuperAdmin && (
            <form
              onSubmit={handleSaveAdminLinks}
              className="rounded-xl border border-[#DADCE0] bg-[#F8F9FA] p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#01875F]">
                <ShieldCheck className="w-4 h-4" />
                <span>{t.adminDirectLinksHeading}</span>
              </div>

              <div className="space-y-2">
                <div>
                  <label
                    htmlFor="admin-android-apk-url"
                    className="block text-[11px] font-medium text-[#5F6368] mb-1"
                  >
                    Android (.apk)
                  </label>
                  <input
                    id="admin-android-apk-url"
                    type="url"
                    value={androidDraft}
                    onChange={(e) => setAndroidDraft(e.target.value)}
                    placeholder="https://.../waney-co-store.apk"
                    className="w-full h-9 rounded-lg border border-[#DADCE0] bg-white px-3 text-xs text-[#202124] focus:outline-none focus:border-[#01875F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-windows-exe-url"
                    className="block text-[11px] font-medium text-[#5F6368] mb-1"
                  >
                    Windows (.exe / .msix)
                  </label>
                  <input
                    id="admin-windows-exe-url"
                    type="url"
                    value={windowsDraft}
                    onChange={(e) => setWindowsDraft(e.target.value)}
                    placeholder="https://.../waney-co-store-setup.exe"
                    className="w-full h-9 rounded-lg border border-[#DADCE0] bg-white px-3 text-xs text-[#202124] focus:outline-none focus:border-[#01875F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-macos-dmg-url"
                    className="block text-[11px] font-medium text-[#5F6368] mb-1"
                  >
                    macOS (.dmg / .pkg)
                  </label>
                  <input
                    id="admin-macos-dmg-url"
                    type="url"
                    value={macosDraft}
                    onChange={(e) => setMacosDraft(e.target.value)}
                    placeholder="https://.../waney-co-store.dmg"
                    className="w-full h-9 rounded-lg border border-[#DADCE0] bg-white px-3 text-xs text-[#202124] focus:outline-none focus:border-[#01875F]"
                  />
                </div>
              </div>

              {linksError && (
                <p role="alert" className="text-[11px] font-medium text-red-600">
                  {linksError}
                </p>
              )}
              {linksMessage && (
                <p className="text-[11px] font-medium text-[#01875F]">
                  {linksMessage}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingLinks}
                  className="h-8 px-3.5 rounded-lg bg-[#202124] hover:bg-black text-xs font-medium text-white transition-colors disabled:opacity-60"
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
