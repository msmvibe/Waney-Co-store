import React from 'react';
import {
  ArrowUpRight,
  Bot,
  Gamepad2,
  Globe,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { ORDERED_CATEGORIES, type ProductCategory } from '../../types/product';

export type AdminSection =
  | 'overview'
  | 'hero'
  | ProductCategory
  | 'reviews';

interface AdminSidebarProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onCreateNew: () => void;
  onNavigateHome: () => void;
  onLogout: () => void;
  categoryCounts: Record<ProductCategory, number>;
  heroCount: number;
  reviewCount: number;
}

const CATEGORY_ICONS: Record<ProductCategory, React.FC<{ className?: string }>> = {
  'Mobile Apps': Smartphone,
  'PC Apps': Monitor,
  Games: Gamepad2,
  Websites: Globe,
  'Telegram Bots': Bot,
};

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSelectSection,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  searchQuery,
  onSearchChange,
  onCreateNew,
  onNavigateHome,
  onLogout,
  categoryCounts,
  heroCount,
  reviewCount,
}) => {
  const handleSelect = (section: AdminSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const renderNavItem = (opts: {
    id: AdminSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }) => {
    const active = activeSection === opts.id;
    return (
      <button
        key={opts.id}
        type="button"
        onClick={() => handleSelect(opts.id)}
        title={isCollapsed ? opts.label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center ${
          isCollapsed ? 'justify-center px-0' : 'justify-between px-3'
        } h-9 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] ${
          active
            ? 'bg-[#1E1F20] text-white'
            : 'text-[#C4C7C5] hover:bg-[#1E1F20]/70 hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={`shrink-0 ${
              active ? 'text-[#34D399]' : 'text-[#9AA0A6]'
            }`}
          >
            {opts.icon}
          </span>
          {!isCollapsed && <span className="truncate">{opts.label}</span>}
        </span>

        {!isCollapsed && typeof opts.count === 'number' && (
          <span
            className={`text-[11px] font-mono-tabular tabular-nums ml-2 ${
              active ? 'text-[#34D399]' : 'text-[#747775]'
            }`}
          >
            {opts.count}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (mobileMode: boolean) => {
    const collapsed = mobileMode ? false : isCollapsed;

    return (
      <div className="flex h-full flex-col bg-[#131314] text-[#E3E3E3] border-r border-white/[0.08] select-none">
        {/* Sidebar Header */}
        <div
          className={`h-16 px-3 flex items-center shrink-0 border-b border-white/[0.06] ${
            collapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          {!collapsed && (
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] rounded-lg py-1"
            >
              <img
                src="/assets/aistudio/a_clean_vector_style_logo_ish_image_on_a_black_bac_d3696d6a.png"
                alt="CoStore"
                className="w-8 h-8 rounded-xl bg-white object-cover shrink-0 border border-white/10"
              />
              <span className="text-[14px] font-semibold tracking-tight text-white truncate">
                CoStore
              </span>
            </button>
          )}

          {mobileMode ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Menyuni yopish"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9AA0A6] hover:text-white hover:bg-[#1E1F20] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Yon panelni kengaytirish' : 'Yon panelni yig‘ish'}
              title={collapsed ? 'Kengaytirish' : 'Yig‘ish'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#9AA0A6] hover:text-white hover:bg-[#1E1F20] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F]"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Quick Primary Action + Search */}
        <div className="px-3 pt-3 pb-2 space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onCreateNew();
              onCloseMobile();
            }}
            title={collapsed ? 'Yangi mahsulot' : undefined}
            className={`w-full h-10 rounded-xl bg-[#01875F] hover:bg-[#01996B] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
              collapsed ? 'px-0' : 'px-3.5'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Yangi mahsulot</span>}
          </button>

          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Qidirish..."
              aria-label="Qidirish"
              className="w-full h-9 rounded-full bg-[#1E1F20] border border-white/[0.08] text-[#9AA0A6] hover:text-white flex items-center justify-center transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#747775]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Qidirish..."
                aria-label="Katalog bo‘yicha qidirish"
                className="w-full h-9 rounded-full bg-[#1E1F20] border border-white/[0.08] pl-8 pr-7 text-[12px] text-[#E3E3E3] placeholder:text-[#747775] focus:outline-none focus:border-[#01875F] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Qidiruvni tozalash"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#747775] hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Organized Navigation Groups */}
        <nav
          aria-label="Admin navigation"
          className="flex-1 overflow-y-auto px-3 py-2 space-y-5"
        >
          {/* ASOSIY */}
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-semibold tracking-[0.08em] uppercase text-[#747775]">
                Asosiy
              </p>
            )}
            {renderNavItem({
              id: 'overview',
              label: 'Boshqaruv',
              icon: <LayoutDashboard className="w-4 h-4" />,
            })}
            {renderNavItem({
              id: 'hero',
              label: 'Hero Banner',
              icon: <Sparkles className="w-4 h-4" />,
              count: heroCount,
            })}
          </div>

          {/* BO‘LIMLAR */}
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-semibold tracking-[0.08em] uppercase text-[#747775]">
                Bo‘limlar
              </p>
            )}
            {ORDERED_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category];
              return renderNavItem({
                id: category,
                label: category,
                icon: <Icon className="w-4 h-4" />,
                count: categoryCounts[category] ?? 0,
              });
            })}
          </div>

          {/* MODERATION */}
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-semibold tracking-[0.08em] uppercase text-[#747775]">
                Moderation
              </p>
            )}
            {renderNavItem({
              id: 'reviews',
              label: 'Sharhlar',
              icon: <MessageSquare className="w-4 h-4" />,
              count: reviewCount,
            })}
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/[0.08] space-y-1 shrink-0">
          <button
            type="button"
            onClick={onNavigateHome}
            title={collapsed ? 'Do‘konni ochish' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3'
            } h-9 rounded-xl text-[13px] font-medium text-[#C4C7C5] hover:bg-[#1E1F20] hover:text-white transition-colors whitespace-nowrap`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ArrowUpRight className="w-4 h-4 shrink-0 text-[#9AA0A6]" />
              {!collapsed && <span>Do‘konni ochish</span>}
            </span>
            {!collapsed && (
              <span className="text-[11px] text-[#747775]" aria-hidden="true">
                ↗
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Chiqish' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
            } h-9 rounded-xl text-[13px] font-medium text-[#9AA0A6] hover:bg-[#1E1F20] hover:text-red-300 transition-colors whitespace-nowrap`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Chiqish</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar Rail */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 ease-out ${
          isCollapsed ? 'w-[68px]' : 'w-[260px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw] h-full">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
