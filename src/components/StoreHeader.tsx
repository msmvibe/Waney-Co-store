import React from 'react';
import type { AppLanguage } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';

interface StoreHeaderProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onLogoClick: () => void;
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
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E8EAED]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <BrandLogo onClick={onLogoClick} />

        {/* Subtle Corner Language Switcher Pill: UZ · RU · EN */}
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
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-tight transition-colors whitespace-nowrap ${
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
    </header>
  );
};
