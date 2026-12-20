import React, { useState } from 'react';
import { ArrowUpRight, Loader2, Lock } from 'lucide-react';

interface AdminLoginScreenProps {
  isConfigured: boolean;
  onAuthenticated: (token?: string) => void;
  onNavigateHome: () => void;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({
  isConfigured,
  onAuthenticated,
  onNavigateHome,
}) => {
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setAuthError('Kirish parolini kiriting.');
      return;
    }

    setIsSubmitting(true);
    setAuthError('');

    try {
      const response = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'same-origin',
        body: JSON.stringify({ password }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        authenticated?: boolean;
        token?: string;
        error?: string;
      };

      if (response.ok && data.authenticated) {
        setPassword('');
        onAuthenticated(data.token);
      } else {
        setAuthError(
          data.error || 'Kirish paroli noto‘g‘ri. Qaytadan urinib ko‘ring.'
        );
      }
    } catch {
      setAuthError('Server bilan ulanishda xatolik yuz berdi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#E3E3E3] flex flex-col">
      <header className="w-full bg-[#131314] border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] rounded-lg py-1"
          >
            <img
              src="/assets/aistudio/a_clean_vector_style_logo_ish_image_on_a_black_bac_d3696d6a.png"
              alt="CoStore"
              className="w-9 h-9 rounded-xl bg-white object-cover shrink-0 border border-white/10"
            />
            <span className="text-[16px] font-semibold tracking-tight text-white">
              CoStore
            </span>
          </a>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-white/[0.1] bg-[#1E1F20] hover:bg-[#28292C] text-xs font-medium text-[#C4C7C5] hover:text-white transition-colors whitespace-nowrap"
          >
            <span>Do‘konni ochish</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#131314] border border-white/[0.09] p-7 sm:p-8 space-y-6">
          <div className="space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#01875F]/15 border border-[#01875F]/30 text-[#34D399]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-semibold text-white tracking-tight">
              Creator Console
            </h1>
            <p className="text-sm text-[#9AA0A6] leading-relaxed">
              Katalog, Hero banner va foydalanuvchi sharhlarini boshqarish uchun
              admin parolini kiriting.
            </p>
          </div>

          {!isConfigured && (
            <div className="rounded-xl bg-[#1E1F20] border border-amber-500/30 p-3.5 text-xs text-amber-200 leading-relaxed">
              <span className="font-mono-tabular font-semibold">
                ADMIN_PASSWORD
              </span>{' '}
              hali sozlanmagan. Iltimos, Settings → Secrets bo‘limida doimiy
              admin parolingizni kiriting.
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
              >
                Admin paroli
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (authError) setAuthError('');
                }}
                placeholder="••••••••"
                autoComplete="current-password"
                autoFocus
                disabled={isSubmitting}
                className="w-full h-11 rounded-xl bg-[#1E1F20] border border-white/[0.1] px-3.5 text-sm text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F] transition-colors disabled:opacity-60"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 rounded-xl bg-[#01875F] hover:bg-[#01996B] disabled:opacity-60 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Tekshirilmoqda...</span>
                </>
              ) : (
                <span>Kirish</span>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
