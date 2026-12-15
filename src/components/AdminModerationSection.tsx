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
      className="rounded-2xl border border-[#01875F]/25 bg-[#F8FBF9] p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#01875F]/15">
        <div className="flex items-center gap-2.5">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#01875F] text-white shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="admin-moderation-heading"
              className="text-base sm:text-lg font-semibold text-[#202124]"
            >
              {t.adminModerationHeading}
            </h2>
            <p className="text-xs text-[#5F6368] font-mono-tabular">
              Super Admin · ID 8764505239
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-xs font-medium text-[#202124] transition-colors disabled:opacity-60"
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
          <UserCheck className="w-4 h-4 text-[#01875F]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#202124]">
            {t.adminPendingDevelopers} ({pendingDevelopers.length})
          </h3>
        </div>

        {pendingDevelopers.length === 0 ? (
          <div className="rounded-xl border border-[#E8EAED] bg-white px-4 py-6 text-center text-xs text-[#5F6368]">
            {t.adminEmptyQueue}
          </div>
        ) : (
          <div className="space-y-3">
            {pendingDevelopers.map((dev) => {
              const isBusy = busyKey === `dev-${dev.telegramId}`;
              return (
                <div
                  key={dev.telegramId}
                  className="rounded-xl border border-[#E8EAED] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <p className="text-sm font-semibold text-[#202124]">
                        {dev.studioName}
                      </p>
                      <span className="text-xs text-[#5F6368]">
                        ({dev.fullName})
                      </span>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#5F6368]">
                      <span className="inline-flex items-center gap-1 text-[#01875F] font-medium">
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
                      <p className="text-xs text-[#5F6368] leading-relaxed">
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
                      className="h-9 px-3.5 rounded-xl bg-[#01875F] hover:bg-[#017553] text-xs font-medium text-white transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminApproveButton}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleDevAction(dev.telegramId, 'rejected')
                      }
                      className="h-9 px-3.5 rounded-xl border border-[#DADCE0] bg-white hover:bg-red-50 hover:text-red-600 text-xs font-medium text-[#5F6368] transition-colors whitespace-nowrap disabled:opacity-60"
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
        <h3 className="text-sm font-semibold text-[#202124]">
          {t.adminPendingProducts} ({pendingProducts.length})
        </h3>

        {pendingProducts.length === 0 ? (
          <div className="rounded-xl border border-[#E8EAED] bg-white px-4 py-6 text-center text-xs text-[#5F6368]">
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
                  className="rounded-xl border border-[#E8EAED] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                        <p className="text-sm font-semibold text-[#202124]">
                          {prod.title}
                        </p>
                        <span className="text-xs font-medium text-[#01875F]">
                          {t.freeLabel}
                        </span>
                      </div>

                      <p className="text-xs text-[#5F6368]">
                        {prod.category} · {prod.platform} ·{' '}
                        <span className="font-mono-tabular">{prod.version}</span>{' '}
                        · {prod.authorName}
                        {prod.authorTelegram ? ` (${prod.authorTelegram})` : ''}
                      </p>

                      <p className="text-xs text-[#5F6368] line-clamp-2">
                        {prod.tagline}
                      </p>

                      {safeActionHref !== '#' && (
                        <a
                          href={safeActionHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#01875F] hover:underline break-all"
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
                      className="h-9 px-3.5 rounded-xl bg-[#01875F] hover:bg-[#017553] text-xs font-medium text-white transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {t.adminApproveButton}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleProductAction(prod.id, 'rejected')
                      }
                      className="h-9 px-3.5 rounded-xl border border-[#DADCE0] bg-white hover:bg-red-50 hover:text-red-600 text-xs font-medium text-[#5F6368] transition-colors whitespace-nowrap disabled:opacity-60"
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
