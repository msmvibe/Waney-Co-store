import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { AppLanguage } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';

interface StoreHeaderProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onLogoClick: () => void;
  downloadLabel: string;
  moreOptionsAria: string;
  showDownloadButton: boolean;
  isSuperAdmin: boolean;
  onDownloadClick: () => void;
  onOpenInstallModal: () => void;
}

const LANGUAGES: Array<{ code: AppLanguage; label: string }> = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  language,
  onChangeLanguage,
  onLogoClick,
  downloadLabel,
  moreOptionsAria,
  showDownloadButton,
  isSuperAdmin,
  onDownloadClick,
  onOpenInstallModal,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E8EAED]">
      <div className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <BrandLogo onClick={onLogoClick} />

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {(showDownloadButton || isSuperAdmin) && (
            <div className="inline-flex items-center gap-1">
              {showDownloadButton && (
                <button
                  type="button"
                  data-pwa-install-trigger="true"
                  onClick={onDownloadClick}
                  aria-label={downloadLabel}
                  className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-3 sm:px-4 rounded-xl bg-[#01875F] hover:bg-[#017553] text-white text-[11px] sm:text-xs font-semibold tracking-tight shadow-[0_4px_14px_rgba(1,135,95,0.28)] hover:shadow-[0_6px_18px_rgba(1,135,95,0.36)] hover:-translate-y-0.5 transition-all whitespace-nowrap"
                >
                  <span aria-hidden="true" className="text-xs leading-none">
                    📲
                  </span>
                  <span>Install App</span>
                </button>
              )}

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  aria-label={moreOptionsAria}
                  title={moreOptionsAria}
                  className="inline-flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-[#5F6368] hover:text-[#202124] transition-colors shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Subtle Corner Language Switcher: UZ · RU · EN */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center h-8 px-1 rounded-full bg-[#F1F3F4] border border-[#E8EAED] shrink-0"
          >
            {LANGUAGES.map((lang, idx) => {
              const active = language === lang.code;
              return (
                <React.Fragment key={lang.code}>
                  <button
                    type="button"
                    onClick={() => onChangeLanguage(lang.code)}
                    aria-pressed={active}
                    className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-tight transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#01875F] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                        : 'text-[#5F6368] hover:text-[#202124]'
                    }`}
                  >
                    {lang.label}
                  </button>
                  {idx < LANGUAGES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="text-[10px] text-[#BDC1C6] select-none px-0.5"
                    >
                      ·
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};
