import React, { useState } from 'react';
import {
  ExternalLink,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type {
  ModerationStatus,
  StoreDeveloper,
  StoreProduct,
} from '../types/product';
import type { Translations } from '../i18n/translations';
import { AppIcon } from './AppIcon';

interface AdminModerationSectionProps {
  pendingDevelopers: StoreDeveloper[];
  pendingProducts: StoreProduct[];
  isLoading: boolean;
  t: Translations;
  onRefresh: () => void;
  onModerateDeveloper: (
    telegramId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => Promise<void>;
  onModerateProduct: (
    productId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => Promise<void>;
}

export const AdminModerationSection: React.FC<AdminModerationSectionProps> = ({
  pendingDevelopers,
  pendingProducts,
  isLoading,
  t,
  onRefresh,
  onModerateDeveloper,
  onModerateProduct,
}) => {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleDevAction = async (
    telegramId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => {
    setBusyKey(`dev-${telegramId}`);
    try {
      await onModerateDeveloper(telegramId, status);
    } finally {
      setBusyKey(null);
    }
  };

  const handleProductAction = async (
    productId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => {
    setBusyKey(`prod-${productId}`);
    try {
      await onModerateProduct(productId, status);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section
      aria-labelledby="admin-moderation-heading"
      className="glass-obsidian-card rounded-3xl p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="spatial-cta-primary inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#F8FAFC] shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="admin-moderation-heading"
              className="font-display text-base sm:text-lg font-semibold text-[#F8FAFC]"
            >
              {t.adminModerationHeading}
            </h2>
            <p className="text-xs text-[#94A3B8] font-mono-tabular">
              Super Admin · ID 8764505239
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#F8FAFC] transition-colors disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Yangilash</span>
        </button>
      </div>

      {/* Pending Developers */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#A5B4FC]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#F8FAFC]">
            {t.adminPendingDevelopers} ({pendingDevelopers.length})
          </h3>
        </div>

        {pendingDevelopers.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-6 text-center text-xs text-[#94A3B8]">
            {t.adminEmptyQueue}
          </div>
        ) : (
          <div className="space-y-3">
            {pendingDevelopers.map((dev) => {
              const isBusy = busyKey === `dev-${dev.telegramId}`;
              return (
                <div
                  key={dev.telegramId}
                  className="rounded-xl border border-white/[0.1] bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <p className="text-sm font-semibold text-[#F8FAFC]">
                        {dev.studioName}
                      </p>
                      <span className="text-xs text-[#94A3B8]">
                        ({dev.fullName})
                      </span>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
                      <span className="inline-flex items-center gap-1 text-[#A5B4FC] font-medium">
                        <Send className="w-3 h-3" aria-hidden="true" />
                        {dev.telegramUsername}
                      </span>
                      <span className="font-mono-tabular">
                        ID: {dev.telegramId}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        {dev.phoneNumber}
                      </span>
                    </div>

                    {dev.bio && (
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">
                        {dev.bio}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleDevAction(dev.telegramId, 'approved')
                      }
                      className="spatial-cta-primary h-9 px-3.5 rounded-xl text-xs font-medium text-[#F8FAFC] transition-all whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminApproveButton}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleDevAction(dev.telegramId, 'rejected')
                      }
                      className="h-9 px-3.5 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:border-rose-400/35 hover:bg-rose-500/12 hover:text-rose-300 text-xs font-medium text-[#94A3B8] transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminRejectButton}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pending Products */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#F8FAFC]">
          {t.adminPendingProducts} ({pendingProducts.length})
        </h3>

        {pendingProducts.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-6 text-center text-xs text-[#94A3B8]">
            {t.adminEmptyQueue}
          </div>
        ) : (
          <div className="space-y-3">
            {pendingProducts.map((prod) => {
              const isBusy = busyKey === `prod-${prod.id}`;
              const safeActionHref = /^https?:\/\//i.test(prod.actionUrl)
                ? prod.actionUrl
                : '#';
              return (
                <div
                  key={prod.id}
                  className="rounded-xl border border-white/[0.1] bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <AppIcon
                      src={prod.iconUrl}
                      alt={prod.title}
                      category={prod.category}
                      className="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center flex-wrap gap-2">
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          {prod.title}
                        </p>
                        <span className="text-xs font-medium text-[#A5B4FC]">
                          {t.freeLabel}
                        </span>
                      </div>

                      <p className="text-xs text-[#94A3B8]">
                        {prod.category} · {prod.platform}
                        {prod.version ? (
                          <>
                            {' '}·{' '}
                            <span className="font-mono-tabular">{prod.version}</span>
                          </>
                        ) : null}{' '}
                        · {prod.authorName}
                        {prod.authorTelegram ? ` (${prod.authorTelegram})` : ''}
                      </p>

                      {prod.tagline && (
                        <p className="text-xs text-[#CBD5E1] line-clamp-2">
                          {prod.tagline}
                        </p>
                      )}

                      {safeActionHref !== '#' && (
                        <a
                          href={safeActionHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#A5B4FC] hover:text-[#F8FAFC] hover:underline break-all transition-colors"
                        >
                          <span>{prod.actionUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleProductAction(prod.id, 'approved')
                      }
                      className="spatial-cta-primary h-9 px-3.5 rounded-xl text-xs font-medium text-[#F8FAFC] transition-all whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminApproveButton}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleProductAction(prod.id, 'rejected')
                      }
                      className="h-9 px-3.5 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:border-rose-400/35 hover:bg-rose-500/12 hover:text-rose-300 text-xs font-medium text-[#94A3B8] transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminRejectButton}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
