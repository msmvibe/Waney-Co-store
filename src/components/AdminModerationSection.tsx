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
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DDD2]">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B3B2B] text-[#FBF9F5] shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="admin-moderation-heading"
              className="font-display text-base sm:text-lg font-semibold text-[#1C1917]"
            >
              {t.adminModerationHeading}
            </h2>
            <p className="text-xs text-[#78716C] font-mono-tabular">
              Super Admin · ID 8764505239
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] hover:border-[#D3CBBD] hover:bg-[#EFEBE2] text-xs font-medium text-[#1C1917] transition-colors disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#1B3B2B] ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Yangilash</span>
        </button>
      </div>

      {/* Pending Developers */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#1B3B2B]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#1C1917]">
            {t.adminPendingDevelopers} ({pendingDevelopers.length})
          </h3>
        </div>

        {pendingDevelopers.length === 0 ? (
          <div className="rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] px-4 py-6 text-center text-xs text-[#78716C]">
            {t.adminEmptyQueue}
          </div>
        ) : (
          <div className="space-y-3">
            {pendingDevelopers.map((dev) => {
              const isBusy = busyKey === `dev-${dev.telegramId}`;
              return (
                <div
                  key={dev.telegramId}
                  className="rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {dev.studioName}
                      </p>
                      <span className="text-xs text-[#78716C]">
                        ({dev.fullName})
                      </span>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#78716C]">
                      <span className="inline-flex items-center gap-1 text-[#C25934] font-medium">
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
                      <p className="text-xs text-[#78716C] leading-relaxed">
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
                      className="spatial-cta-primary h-9 px-3.5 rounded-xl text-xs font-medium text-[#FBF9F5] transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminApproveButton}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleDevAction(dev.telegramId, 'rejected')
                      }
                      className="h-9 px-3.5 rounded-xl border border-[#E2DDD2] bg-[#FBF9F5] hover:border-[#D9A39A] hover:bg-[#FAF1EF] hover:text-[#B42318] text-xs font-medium text-[#78716C] transition-colors whitespace-nowrap disabled:opacity-60"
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
        <h3 className="text-sm font-semibold text-[#1C1917]">
          {t.adminPendingProducts} ({pendingProducts.length})
        </h3>

        {pendingProducts.length === 0 ? (
          <div className="rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] px-4 py-6 text-center text-xs text-[#78716C]">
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
                  className="rounded-xl border border-[#E2DDD2] bg-[#F4F1EA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                        <p className="text-sm font-semibold text-[#1C1917]">
                          {prod.title}
                        </p>
                        <span className="inline-flex items-center rounded-full border border-[#E8CFC5] bg-[#F5EBE6] px-2 py-0.5 text-[10px] font-semibold text-[#C25934]">
                          {t.freeLabel}
                        </span>
                      </div>

                      <p className="text-xs text-[#78716C]">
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
                        <p className="text-xs text-[#78716C] line-clamp-2">
                          {prod.tagline}
                        </p>
                      )}

                      {safeActionHref !== '#' && (
                        <a
                          href={safeActionHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B2B] hover:underline break-all transition-colors"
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
                      className="spatial-cta-primary h-9 px-3.5 rounded-xl text-xs font-medium text-[#FBF9F5] transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminApproveButton}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleProductAction(prod.id, 'rejected')
                      }
                      className="h-9 px-3.5 rounded-xl border border-[#E2DDD2] bg-[#FBF9F5] hover:border-[#D9A39A] hover:bg-[#FAF1EF] hover:text-[#B42318] text-xs font-medium text-[#78716C] transition-colors whitespace-nowrap disabled:opacity-60"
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
