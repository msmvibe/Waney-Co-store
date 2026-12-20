import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  t: Translations;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({ t }) => {
  const { isInstallable, isInstalled, isIOS, isDismissed, install, dismiss } =
    usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isDismissed) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <div className="border-b border-[#E8EAED] bg-[#F8F9FA]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/a_clean_vector_style_logo_ish_image_on_a_black_bac_d3696d6a.png"
              alt="CoStore"
              className="w-9 h-9 rounded-xl bg-white object-cover border border-[#E8EAED] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#202124] truncate">
                {t.pwaInstallTitle}
              </p>
              <p className="text-[11px] sm:text-xs text-[#5F6368] truncate">
                {t.pwaInstallSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-3.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-xs font-medium text-white transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.pwaInstallButton}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-3.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-xs font-medium text-white transition-colors whitespace-nowrap"
              >
                <Share className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.pwaInstallIOSButton}</span>
              </button>
            )}

            <button
              type="button"
              onClick={dismiss}
              aria-label={t.pwaDismissAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5F6368] hover:text-[#202124] hover:bg-[#E8EAED]/60 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E8EAED] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/a_clean_vector_style_logo_ish_image_on_a_black_bac_d3696d6a.png"
                  alt="CoStore"
                  className="w-10 h-10 rounded-xl bg-white object-cover border border-[#E8EAED]"
                />
                <h3 className="text-base font-semibold text-[#202124]">
                  {t.pwaIOSGuideTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t.pwaIOSGuideClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-sm text-[#5F6368] list-decimal list-inside">
              <li>{t.pwaIOSGuideStep1}</li>
              <li>{t.pwaIOSGuideStep2}</li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-10 rounded-xl bg-[#047857] hover:bg-[#065F46] text-sm font-medium text-white transition-colors"
            >
              {t.pwaIOSGuideClose}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
