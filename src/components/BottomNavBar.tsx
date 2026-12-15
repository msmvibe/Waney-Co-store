import React from 'react';
import { BadgeCheck, Layers, LayoutGrid, Search, User } from 'lucide-react';
import type { BottomTab } from '../types/product';
import type { Translations } from '../i18n/translations';

interface BottomNavBarProps {
  activeTab: BottomTab;
  onSelectTab: (tab: BottomTab) => void;
  t: Translations;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
  t,
}) => {
  const tabs: Array<{
    id: BottomTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'all', label: t.tabAll, icon: LayoutGrid },
    { id: 'official', label: t.tabWaneyStore, icon: BadgeCheck },
    { id: 'search', label: t.tabSearch, icon: Search },
    { id: 'community', label: t.tabCommunity, icon: Layers },
    { id: 'profile', label: t.tabProfile, icon: User },
  ];

  return (
    <nav
      aria-label="Primary store navigation"
      className="fixed bottom-0 left-0 right-0 z-50 w-full bg-white/95 backdrop-blur-md border-t border-[#E8EAED] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto w-full max-w-[720px] px-1.5 sm:px-4 h-16 grid grid-cols-5 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group min-w-0 w-full flex flex-col items-center justify-center gap-1 h-12 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] ${
                isActive
                  ? 'text-[#01875F]'
                  : 'text-[#5F6368] hover:text-[#202124]'
              }`}
            >
              <span
                className={`inline-flex items-center justify-center h-7 px-2.5 sm:px-3.5 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[#E8F5E9] text-[#01875F]'
                    : 'group-hover:bg-[#F1F3F4]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium leading-none tracking-tight truncate max-w-full px-0.5">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
