import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock,
  Code2,
  ExternalLink,
  ImagePlus,
  Loader2,
  LogOut,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CATEGORY_CONFIG,
  ORDERED_CATEGORIES,
  type DeveloperRegistrationInput,
  type ModerationStatus,
  type ProductCategory,
  type ProductInput,
  type StoreDeveloper,
  type StoreProduct,
} from '../types/product';
import type { Translations } from '../i18n/translations';
import {
  HERO_BACKDROP_IMAGE,
  STUDIO_ICON_PRESETS,
} from '../services/productStore';
import {
  normalizeTelegramUsername,
  SUPER_ADMIN_TELEGRAM_ID,
  uploadStoreMediaFile,
} from '../services/supabaseStore';
import { AppIcon } from './AppIcon';
import { AdminModerationSection } from './AdminModerationSection';

interface ProfileViewProps {
  activeTelegramId: string;
  developer: StoreDeveloper | null;
  developerProducts: StoreProduct[];
  officialProducts: StoreProduct[];
  isLoadingStatus: boolean;
  pendingDevelopers: StoreDeveloper[];
  pendingProducts: StoreProduct[];
  isLoadingModeration: boolean;
  t: Translations;
  initialOpenPublisher?: boolean;
  onResetOpenPublisher?: () => void;
  onConnectTelegramId: (telegramId: string) => void;
  onRefreshStatus: () => void;
  onSubmitApplication: (
    input: DeveloperRegistrationInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onSignOut: () => void;
  onPublishProduct: (
    input: ProductInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateProduct: (
    productId: string,
    input: ProductInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProduct: (id: string) => void;
  onSelectProduct: (product: StoreProduct) => void;
  onRefreshModeration: () => void;
  onModerateDeveloper: (
    telegramId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => Promise<void>;
  onModerateProduct: (
    productId: string,
    status: Extract<ModerationStatus, 'approved' | 'rejected'>
  ) => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'D';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  activeTelegramId,
  developer,
  developerProducts,
  officialProducts,
  isLoadingStatus,
  pendingDevelopers,
  pendingProducts,
  isLoadingModeration,
  t,
  initialOpenPublisher = false,
  onResetOpenPublisher,
  onConnectTelegramId,
  onRefreshStatus,
  onSubmitApplication,
  onSignOut,
  onPublishProduct,
  onUpdateProduct,
  onDeleteProduct,
  onSelectProduct,
  onRefreshModeration,
  onModerateDeveloper,
  onModerateProduct,
}) => {
  const isSuperAdmin = activeTelegramId === SUPER_ADMIN_TELEGRAM_ID;

  // Web Developer ID sign-in toggle
  const [showIdChecker, setShowIdChecker] = useState(false);
  const [manualCheckId, setManualCheckId] = useState(activeTelegramId);

  // Registration Form State
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [fullNameInput, setFullNameInput] = useState('');
  const [studioNameInput, setStudioNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [telegramIdInput, setTelegramIdInput] = useState(
    () => activeTelegramId || ''
  );
  const [phoneInput, setPhoneInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [isSubmittingDev, setIsSubmittingDev] = useState(false);
  const [regError, setRegError] = useState('');

  // Product Publisher / Editor (used for both Super Admin official & Approved Developer community)
  const [isPublisherOpen, setIsPublisherOpen] = useState(initialOpenPublisher);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isSubmittingProd, setIsSubmittingProd] = useState(false);
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [publishedPendingToast, setPublishedPendingToast] = useState(false);
  const [publishedOfficialToast, setPublishedOfficialToast] = useState(false);

  const [category, setCategory] = useState<ProductCategory>('Mobile Apps');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState(
    CATEGORY_CONFIG['Mobile Apps'].defaultPlatform
  );
  const [version, setVersion] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [actionUrl, setActionUrl] = useState('https://');
  const [androidUrl, setAndroidUrl] = useState('');
  const [windowsUrl, setWindowsUrl] = useState('');
  const [macUrl, setMacUrl] = useState('');
  const [iconUrl, setIconUrl] = useState(STUDIO_ICON_PRESETS['Mobile Apps']);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [screenshotUrlDraft, setScreenshotUrlDraft] = useState('');
  const [showScreenshotUrlInput, setShowScreenshotUrlInput] = useState(false);
  const [isFeaturedInput, setIsFeaturedInput] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (activeTelegramId) {
      setTelegramIdInput((prev) => prev || activeTelegramId);
    }
  }, [activeTelegramId]);

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFullName = fullNameInput.trim();
    const cleanStudio = studioNameInput.trim();
    const cleanUsername = normalizeTelegramUsername(usernameInput);
    const cleanTgId = telegramIdInput.trim();
    const cleanPhone = phoneInput.trim();
    const cleanBio = bioInput.trim();

    if (cleanFullName.length < 2) {
      setRegError('Iltimos, to‘liq ismingizni kiriting.');
      return;
    }
    if (cleanStudio.length < 2) {
      setRegError('Iltimos, studiya yoki brend nomini kiriting.');
      return;
    }
    if (!cleanUsername || cleanUsername.length < 3) {
      setRegError('Iltimos, to‘g‘ri Telegram username kiriting.');
      return;
    }
    if (!/^\d{4,20}$/.test(cleanTgId)) {
      setRegError(
        'Iltimos, faqat raqamlardan iborat Telegram ID kiriting (@waneyco_verifybot orqali olishingiz mumkin).'
      );
      return;
    }
    if (cleanPhone.length < 7) {
      setRegError('Iltimos, telefon raqamingizni kiriting.');
      return;
    }

    setIsSubmittingDev(true);
    setRegError('');
    try {
      const result = await onSubmitApplication({
        fullName: cleanFullName,
        studioName: cleanStudio,
        telegramUsername: cleanUsername,
        telegramId: cleanTgId,
        phoneNumber: cleanPhone,
        bio: cleanBio,
      });
      if (!result.ok) {
        setRegError(result.error || 'Ariza yuborishda xatolik yuz berdi.');
        return;
      }
      setShowRegistrationForm(false);
    } finally {
      setIsSubmittingDev(false);
    }
  };

  const handleCategoryChange = (nextCategory: ProductCategory) => {
    const prevDefaultPlatform = CATEGORY_CONFIG[category].defaultPlatform;
    const prevDefaultIcon = STUDIO_ICON_PRESETS[category];
    setCategory(nextCategory);
    if (!platform || platform === prevDefaultPlatform) {
      setPlatform(CATEGORY_CONFIG[nextCategory].defaultPlatform);
    }
    if (!iconUrl || iconUrl === prevDefaultIcon) {
      setIconUrl(STUDIO_ICON_PRESETS[nextCategory]);
    }
  };

  const resetComposerForm = () => {
    setEditingProductId(null);
    setCategory('Mobile Apps');
    setTitle('');
    setPlatform(CATEGORY_CONFIG['Mobile Apps'].defaultPlatform);
    setVersion('');
    setTagline('');
    setDescription('');
    setActionUrl('https://');
    setAndroidUrl('');
    setWindowsUrl('');
    setMacUrl('');
    setIconUrl(STUDIO_ICON_PRESETS['Mobile Apps']);
    setScreenshots([]);
    setScreenshotUrlDraft('');
    setShowScreenshotUrlInput(false);
    setIsFeaturedInput(false);
    setFormError('');
  };

  const openEditorForProduct = (product: StoreProduct) => {
    setEditingProductId(product.id);
    setCategory(product.category);
    setTitle(product.title);
    setPlatform(product.platform);
    setVersion(product.version);
    setTagline(product.tagline);
    setDescription(product.description);
    setActionUrl(product.actionUrl);
    setAndroidUrl(product.androidUrl ?? '');
    setWindowsUrl(product.windowsUrl ?? '');
    setMacUrl(product.macUrl ?? '');
    setIconUrl(product.iconUrl || STUDIO_ICON_PRESETS[product.category]);
    const existingShots =
      product.screenshots && product.screenshots.length > 0
        ? product.screenshots
        : product.screenshotUrl
        ? [product.screenshotUrl]
        : product.previewUrl
        ? [product.previewUrl]
        : [];
    setScreenshots(existingShots.filter(Boolean).slice(0, 3));
    setScreenshotUrlDraft('');
    setShowScreenshotUrlInput(false);
    setIsFeaturedInput(Boolean(product.isFeatured));
    setFormError('');
    setIsPublisherOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingIcon(true);
    setFormError('');
    try {
      const callerId = isSuperAdmin
        ? SUPER_ADMIN_TELEGRAM_ID
        : activeTelegramId || developer?.telegramId || '';
      const uploaded = await uploadStoreMediaFile(file, 'icon', callerId);
      if (!uploaded.url) {
        setFormError(uploaded.error || 'Ikonka faylini yuklab bo‘lmadi.');
        return;
      }
      setFormError('');
      setIconUrl(uploaded.url);
    } finally {
      setIsUploadingIcon(false);
    }
  };

  const handleScreenshotFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const remaining = Math.max(0, 3 - screenshots.length);
    if (remaining === 0) {
      setFormError('Maksimal 3 ta skrinshot qo‘shish mumkin.');
      return;
    }

    const filesToUpload = selectedFiles
      .filter(
        (f) =>
          f.type !== 'image/svg+xml' &&
          !/\.svg$/i.test(f.name) &&
          (f.type.startsWith('image/') ||
            /\.(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(f.name))
      )
      .slice(0, remaining);
    if (filesToUpload.length === 0) {
      setFormError('Iltimos, PNG, JPG yoki WEBP formatidagi rasm tanlang.');
      return;
    }

    setIsUploadingScreenshot(true);
    setFormError('');
    try {
      const callerId = isSuperAdmin
        ? SUPER_ADMIN_TELEGRAM_ID
        : activeTelegramId || developer?.telegramId || '';
      for (const file of filesToUpload) {
        const res = await uploadStoreMediaFile(file, 'screenshot', callerId);
        if (!res.url) {
          setFormError(res.error || 'Skrinshot faylini yuklab bo‘lmadi.');
          break;
        }
        setFormError('');
        setScreenshots((prev) => [...prev, res.url!].slice(0, 3));
      }
    } finally {
      setIsUploadingScreenshot(false);
    }
  };

  const handleAddScreenshotUrl = () => {
    if (screenshots.length >= 3) {
      setFormError('Maksimal 3 ta skrinshot qo‘shish mumkin.');
      return;
    }
    const trimmed = screenshotUrlDraft.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
      setFormError('Skrinshot uchun to‘g‘ri https:// havolasini kiriting.');
      return;
    }
    setScreenshots((prev) => [...prev, trimmed].slice(0, 3));
    setScreenshotUrlDraft('');
    setFormError('');
  };

  const handleRemoveScreenshot = (idxToRemove: number) => {
    setScreenshots((prev) => prev.filter((_, i) => i !== idxToRemove));
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin && (!developer || developer.status !== 'approved')) return;
    if (!title.trim()) {
      setFormError('Mahsulot nomini kiriting.');
      return;
    }
    const trimmedUrl = actionUrl.trim();
    if (
      !trimmedUrl ||
      trimmedUrl === 'https://' ||
      !/^https?:\/\//i.test(trimmedUrl)
    ) {
      setFormError('To‘g‘ri https:// havolasini kiriting.');
      return;
    }

    const cleanAndroid = androidUrl.trim();
    const cleanWindows = windowsUrl.trim();
    const cleanMac = macUrl.trim();
    if (
      (cleanAndroid && !/^https?:\/\/[^\s]+$/i.test(cleanAndroid)) ||
      (cleanWindows && !/^https?:\/\/[^\s]+$/i.test(cleanWindows)) ||
      (cleanMac && !/^https?:\/\/[^\s]+$/i.test(cleanMac))
    ) {
      setFormError('Platforma havolalari faqat to‘g‘ri http:// yoki https:// bo‘lishi kerak.');
      return;
    }

    const finalScreenshots = screenshots.slice(0, 3);

    setIsSubmittingProd(true);
    setFormError('');
    try {
      const payload: ProductInput = {
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim() || tagline.trim(),
        category,
        platform: platform.trim() || CATEGORY_CONFIG[category].defaultPlatform,
        version: version.trim(),
        iconUrl: iconUrl.trim() || STUDIO_ICON_PRESETS[category],
        previewUrl: finalScreenshots[0] || HERO_BACKDROP_IMAGE,
        screenshots:
          finalScreenshots.length > 0 ? finalScreenshots : [HERO_BACKDROP_IMAGE],
        actionUrl: trimmedUrl,
        androidUrl: cleanAndroid || undefined,
        windowsUrl: cleanWindows || undefined,
        macUrl: cleanMac || undefined,
        features: description.trim()
          ? [description.trim()]
          : tagline.trim()
          ? [tagline.trim()]
          : [],
        requirements:
          platform.trim() || CATEGORY_CONFIG[category].defaultPlatform,
        isFeatured: isSuperAdmin ? isFeaturedInput : false,
        source: isSuperAdmin ? 'official' : 'community',
        authorName: isSuperAdmin
          ? 'Waney & Co'
          : developer?.studioName || 'Developer',
        authorTelegram: isSuperAdmin
          ? undefined
          : developer?.telegramUsername,
        developerTelegramId: isSuperAdmin
          ? SUPER_ADMIN_TELEGRAM_ID
          : developer?.telegramId,
        status: isSuperAdmin ? 'approved' : 'pending',
      };

      const result = editingProductId
        ? await onUpdateProduct(editingProductId, payload)
        : await onPublishProduct(payload);

      if (!result.ok) {
        setFormError(result.error || 'Mahsulot yuborishda xatolik.');
        return;
      }

      resetComposerForm();
      setIsPublisherOpen(false);
      onResetOpenPublisher?.();
      if (isSuperAdmin) {
        setPublishedOfficialToast(true);
        window.setTimeout(() => setPublishedOfficialToast(false), 5000);
      } else {
        setPublishedPendingToast(true);
        window.setTimeout(() => setPublishedPendingToast(false), 5000);
      }
    } finally {
      setIsSubmittingProd(false);
    }
  };

  const handleCheckIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCheckId.trim();
    if (!/^\d{4,20}$/.test(cleaned)) return;
    onConnectTelegramId(cleaned);
    setShowIdChecker(false);
  };

  if (!isSuperAdmin && isLoadingStatus && !developer) {
    return (
      <main className="flex-1 mx-auto w-full max-w-[1100px] py-16 flex items-center justify-center">
        <div className="inline-flex items-center gap-2.5 text-sm text-[#94A3B8]">
          <Loader2 className="w-4 h-4 animate-spin text-[#818CF8]" />
          <span>Tekshirilmoqda...</span>
        </div>
      </main>
    );
  }

  const inputClass =
    'w-full h-10 rounded-xl border border-white/[0.12] bg-[#0B0C12]/80 px-3.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]/80 focus:ring-2 focus:ring-[#4F46E5]/25 transition-colors';
  const inputSmClass =
    'w-full h-9 rounded-xl border border-white/[0.12] bg-[#0B0C12]/80 px-3 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]/80 focus:ring-2 focus:ring-[#4F46E5]/25 transition-colors';
  const inputLgClass =
    'w-full h-11 rounded-xl border border-white/[0.12] bg-[#0B0C12]/80 px-3.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]/80 focus:ring-2 focus:ring-[#4F46E5]/25 transition-colors';
  const labelClass = 'block text-xs font-medium text-[#CBD5E1] mb-1.5';
  const ghostBtnClass =
    'inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors whitespace-nowrap';

  const renderPublishComposer = () => (
    <section className="glass-obsidian-card rounded-2xl p-6 sm:p-7 space-y-5">
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#F8FAFC]">
            {editingProductId ? t.profileEditHeading : t.profilePublishHeading}
          </h2>
          <p className="text-xs text-[#A5B4FC] font-medium">
            {isSuperAdmin
              ? t.superAdminOfficialPublishNotice
              : t.developerFreeOnlyNotice}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetComposerForm();
            setIsPublisherOpen(false);
            onResetOpenPublisher?.();
          }}
          aria-label={t.profileCancelButton}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.1] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handlePublishSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1] mb-2">
            {t.categoryLabel}
          </label>
          <div className="flex flex-wrap gap-2">
            {ORDERED_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'spatial-cta-primary text-[#F8FAFC]'
                      : 'border border-white/[0.1] bg-white/[0.04] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.08]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="comm-title" className={labelClass}>
            Mahsulot nomi
          </label>
          <input
            id="comm-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Masalan: Tashkent Bus Bot"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="comm-platform" className={labelClass}>
              {t.platformLabel}
            </label>
            <input
              id="comm-platform"
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="Android / Web / Telegram"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="comm-url" className={labelClass}>
              {CATEGORY_CONFIG[category].actionLabel} havolasi (Web / Default URL)
            </label>
            <input
              id="comm-url"
              type="url"
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
        </div>

        {/* Optional Cross-Platform Installer Links */}
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-3">
          <p className="text-[11px] font-medium text-[#94A3B8]">
            Smart Download platforma havolalari (ixtiyoriy — foydalanuvchi qurilmasiga mos installer ochiladi)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="comm-android-url"
                className="block text-[11px] font-medium text-[#CBD5E1] mb-1"
              >
                Android (.apk)
              </label>
              <input
                id="comm-android-url"
                type="url"
                value={androidUrl}
                onChange={(e) => setAndroidUrl(e.target.value)}
                placeholder="https://.../app.apk"
                className={inputSmClass}
              />
            </div>
            <div>
              <label
                htmlFor="comm-windows-url"
                className="block text-[11px] font-medium text-[#CBD5E1] mb-1"
              >
                Windows (.msix / .exe)
              </label>
              <input
                id="comm-windows-url"
                type="url"
                value={windowsUrl}
                onChange={(e) => setWindowsUrl(e.target.value)}
                placeholder="https://.../setup.exe"
                className={inputSmClass}
              />
            </div>
            <div>
              <label
                htmlFor="comm-mac-url"
                className="block text-[11px] font-medium text-[#CBD5E1] mb-1"
              >
                macOS (.dmg / .pkg)
              </label>
              <input
                id="comm-mac-url"
                type="url"
                value={macUrl}
                onChange={(e) => setMacUrl(e.target.value)}
                placeholder="https://.../app.dmg"
                className={inputSmClass}
              />
            </div>
          </div>
        </div>

        {/* App Icon */}
        <div className="space-y-1.5">
          <label
            htmlFor="comm-icon"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Ikonka rasm yoki URL
          </label>
          <div className="flex items-center gap-2.5">
            <AppIcon
              src={iconUrl}
              alt={title || 'Preview'}
              category={category}
              className="w-10 h-10 rounded-xl shrink-0"
            />
            <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#F8FAFC] cursor-pointer shrink-0 transition-colors">
              {isUploadingIcon ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#818CF8]" />
                  <span>{t.uploadingMediaLabel}</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-[#818CF8]" />
                  <span>{t.uploadImageButton}</span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                disabled={isUploadingIcon}
                onChange={(e) => void handleIconFile(e)}
                className="sr-only"
              />
            </label>
            <input
              id="comm-icon"
              type="text"
              value={iconUrl}
              onChange={(e) => setIconUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 min-w-0 h-10 rounded-xl border border-white/[0.12] bg-[#0B0C12]/80 px-3 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]/80 focus:ring-2 focus:ring-[#4F46E5]/25 transition-colors"
            />
          </div>
        </div>

        {/* Screenshots Uploader (Max 3) */}
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#F8FAFC] tabular-nums">
              {t.screenshotsLimitLabel(screenshots.length)}
            </span>
            {screenshots.length >= 3 && (
              <span className="text-[11px] font-medium text-[#A5B4FC]">
                {t.mediaMaxReachedNote}
              </span>
            )}
          </div>

          {screenshots.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {screenshots.map((shotUrl, idx) => (
                <div
                  key={`${idx}-${shotUrl.slice(-16)}`}
                  className="relative aspect-video rounded-xl overflow-hidden border border-white/[0.12] bg-[#0B0C12]"
                >
                  <img
                    src={shotUrl}
                    alt={`Screenshot ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveScreenshot(idx)}
                    aria-label={`Remove screenshot ${idx + 1}`}
                    className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white hover:bg-rose-600 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {screenshots.length < 3 && (
            <div className="space-y-2.5">
              <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#6366F1]/45 bg-[#0B0C12]/60 hover:bg-[#4F46E5]/10 px-4 py-4 text-center cursor-pointer transition-colors">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A5B4FC]">
                  {isUploadingScreenshot ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t.uploadingMediaLabel}</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-4 h-4" />
                      <span>{t.uploadImageButton}</span>
                    </>
                  )}
                </div>
                <span className="text-[11px] text-[#94A3B8]">
                  {t.chooseImagesDeviceHint}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isUploadingScreenshot}
                  onChange={(e) => void handleScreenshotFiles(e)}
                  className="sr-only"
                />
              </label>

              <div>
                <button
                  type="button"
                  onClick={() => setShowScreenshotUrlInput((prev) => !prev)}
                  className="text-[11px] font-medium text-[#94A3B8] hover:text-[#A5B4FC] underline underline-offset-2 transition-colors"
                >
                  {t.orAddViaUrlToggle}
                </button>
              </div>

              {showScreenshotUrlInput && (
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={screenshotUrlDraft}
                    onChange={(e) => setScreenshotUrlDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddScreenshotUrl();
                      }
                    }}
                    placeholder={t.addScreenshotPlaceholder}
                    className={`flex-1 ${inputSmClass}`}
                  />
                  <button
                    type="button"
                    onClick={handleAddScreenshotUrl}
                    className="h-9 px-3.5 rounded-xl border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-[#F8FAFC] shrink-0 transition-colors"
                  >
                    {t.addUrlButton}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="comm-desc" className={labelClass}>
            To‘liq ma’lumot
          </label>
          <textarea
            id="comm-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ilova yoki bot imkoniyatlari haqida..."
            className="w-full rounded-xl border border-white/[0.12] bg-[#0B0C12]/80 p-3.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]/80 focus:ring-2 focus:ring-[#4F46E5]/25 transition-colors"
          />
        </div>

        {isSuperAdmin && (
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isFeaturedInput}
              onChange={(e) => setIsFeaturedInput(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#0B0C12] accent-[#6366F1]"
            />
            <span className="text-xs font-medium text-[#CBD5E1]">
              {t.superAdminFeaturedToggle}
            </span>
          </label>
        )}

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
          >
            {formError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              resetComposerForm();
              setIsPublisherOpen(false);
              onResetOpenPublisher?.();
            }}
            className="h-10 px-4 rounded-xl text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
          >
            {t.profileCancelButton}
          </button>
          <button
            type="submit"
            disabled={isSubmittingProd || isUploadingIcon || isUploadingScreenshot}
            className="spatial-cta-primary inline-flex items-center gap-1.5 h-10 px-6 rounded-xl text-xs sm:text-sm font-medium text-[#F8FAFC] transition-all disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>
              {isSubmittingProd
                ? '...'
                : editingProductId
                ? t.profileSaveChangesButton
                : isSuperAdmin
                ? t.superAdminPublishButton.replace(/^\+\s*/, '')
                : t.profileSubmitAppButton}
            </span>
          </button>
        </div>
      </form>
    </section>
  );

  // 1) Registration Form (from "Siz developer emassiz")
  if (!isSuperAdmin && showRegistrationForm) {
    return (
      <main className="flex-1 mx-auto w-full max-w-[1100px] py-4 flex items-center justify-center">
        <div className="glass-obsidian-card w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setShowRegistrationForm(false);
                setRegError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.backButton}</span>
            </button>

            <div className="space-y-1.5">
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F8FAFC] tracking-tight">
                {t.developerRegisterHeading}
              </h1>
              <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                {t.developerRegisterSubtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleRegistrationSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dev-full-name" className={labelClass}>
                  {t.developerFullNameLabel}
                </label>
                <input
                  id="dev-full-name"
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder={t.developerFullNamePlaceholder}
                  className={inputLgClass}
                />
              </div>

              <div>
                <label htmlFor="dev-studio-name" className={labelClass}>
                  {t.developerNameLabel}
                </label>
                <input
                  id="dev-studio-name"
                  type="text"
                  value={studioNameInput}
                  onChange={(e) => setStudioNameInput(e.target.value)}
                  placeholder={t.developerNamePlaceholder}
                  className={inputLgClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dev-tg-username" className={labelClass}>
                  {t.developerTelegramLabel}
                </label>
                <input
                  id="dev-tg-username"
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder={t.developerTelegramPlaceholder}
                  className={inputLgClass}
                />
              </div>

              <div>
                <label htmlFor="dev-tg-id" className={labelClass}>
                  {t.developerTelegramIdLabel}
                </label>
                <input
                  id="dev-tg-id"
                  type="text"
                  inputMode="numeric"
                  value={telegramIdInput}
                  onChange={(e) => setTelegramIdInput(e.target.value)}
                  placeholder={t.developerTelegramIdPlaceholder}
                  className={`${inputLgClass} font-mono-tabular`}
                />
                <a
                  href="https://t.me/waneyco_verifybot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#A5B4FC] hover:text-[#F8FAFC] hover:underline transition-colors"
                >
                  <span>{t.developerGetIdBotLink}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>

            <div>
              <label htmlFor="dev-phone" className={labelClass}>
                {t.developerPhoneLabel}
              </label>
              <input
                id="dev-phone"
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder={t.developerPhonePlaceholder}
                className={`${inputLgClass} font-mono-tabular`}
              />
            </div>

            <div>
              <label htmlFor="dev-bio" className={labelClass}>
                {t.developerBioLabel}
              </label>
              <textarea
                id="dev-bio"
                rows={3}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder={t.developerBioPlaceholder}
                className="w-full rounded-xl border border-white/[0.12] bg-[#0B0C12]/80 p-3.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#7C3AED]/80 focus:ring-2 focus:ring-[#4F46E5]/25 transition-colors"
              />
            </div>

            {regError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
              >
                {regError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmittingDev}
              className="spatial-cta-primary w-full min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-medium text-[#F8FAFC] transition-all disabled:opacity-60"
            >
              {isSubmittingDev ? '...' : t.developerRegisterSubmit}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // 1.5) Strict Single Super Admin Dashboard & Moderation Panel (ONLY Telegram ID 8764505239)
  if (isSuperAdmin) {
    return (
      <main className="flex-1 mx-auto w-full max-w-[1040px] py-2 space-y-7">
        <section className="glass-obsidian-card rounded-3xl p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="spatial-cta-primary w-14 h-14 rounded-2xl text-[#F8FAFC] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center flex-wrap gap-2">
                  <h1 className="font-display text-lg sm:text-xl font-semibold text-[#F8FAFC]">
                    {t.superAdminTitle}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#6366F1]/35 bg-[#4F46E5]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#C7D2FE] font-mono-tabular">
                    ID {SUPER_ADMIN_TELEGRAM_ID}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-xl">
                  {t.superAdminSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isPublisherOpen && !editingProductId) {
                    setIsPublisherOpen(false);
                  } else {
                    resetComposerForm();
                    setIsPublisherOpen(true);
                  }
                }}
                className="spatial-cta-primary inline-flex items-center gap-2 h-10 px-5 rounded-xl text-xs sm:text-sm font-medium text-[#F8FAFC] transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.superAdminPublishButton.replace(/^\+\s*/, '')}</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className={ghostBtnClass}
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.profileSignOutButton}</span>
              </button>
            </div>
          </div>
        </section>

        {publishedOfficialToast && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.superAdminOfficialSuccess}</span>
          </div>
        )}

        {isPublisherOpen && renderPublishComposer()}

        <AdminModerationSection
          pendingDevelopers={pendingDevelopers}
          pendingProducts={pendingProducts}
          isLoading={isLoadingModeration}
          t={t}
          onRefresh={onRefreshModeration}
          onModerateDeveloper={onModerateDeveloper}
          onModerateProduct={onModerateProduct}
        />

        <section className="space-y-4">
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#F8FAFC]">
            {t.superAdminOfficialListHeading}
          </h2>
          <div className="glass-obsidian-card divide-y divide-white/[0.08] rounded-2xl overflow-hidden">
            {officialProducts.map((product) => (
              <div
                key={product.id}
                className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                >
                  <AppIcon
                    src={product.iconUrl}
                    alt={product.title}
                    category={product.category}
                    className="w-12 h-12 rounded-xl shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center flex-wrap gap-2">
                      <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {product.title}
                      </p>
                      <span className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                        {t.statusApproved}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate">
                      {product.category} · {product.platform}
                      {product.version && (
                        <>
                          {' '}·{' '}
                          <span className="font-mono-tabular">{product.version}</span>
                        </>
                      )}{' '}
                      · <span className="text-[#A5B4FC] font-medium">{t.freeLabel}</span>
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditorForProduct(product)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-white/[0.12] bg-white/[0.04] text-xs font-medium text-[#F8FAFC] hover:bg-white/[0.1] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.profileEditApp}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(product.id)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-white/[0.12] bg-white/[0.04] text-xs font-medium text-[#94A3B8] hover:text-rose-300 hover:border-rose-400/30 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.profileDeleteApp}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  }

  // 2) Not a developer OR rejected
  if (!developer || developer.status === 'rejected') {
    return (
      <main className="flex-1 mx-auto w-full max-w-[1000px] py-8 sm:py-12">
        <div className="flex items-center justify-center">
          <div className="glass-obsidian-card w-full max-w-md rounded-3xl p-7 sm:p-9 text-center space-y-5">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.12] bg-white/[0.05] text-[#A5B4FC]">
              <Code2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F8FAFC] tracking-tight">
                {t.notDeveloperHeading}
              </h1>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                {developer?.status === 'rejected'
                  ? t.notDeveloperRejectedNote
                  : t.notDeveloperSubtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowRegistrationForm(true)}
              className="spatial-cta-primary w-full min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-medium text-[#F8FAFC] transition-all"
            >
              {t.applyDeveloperButton}
            </button>

            <div className="pt-3 border-t border-white/[0.08] space-y-3">
              {!showIdChecker ? (
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowIdChecker(true)}
                    className="text-xs font-medium text-[#A5B4FC] hover:text-[#F8FAFC] hover:underline transition-colors"
                  >
                    {t.checkTelegramIdToggle}
                  </button>
                  {activeTelegramId && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                    >
                      ({activeTelegramId} · {t.profileSignOutButton})
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleCheckIdSubmit} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={manualCheckId}
                    onChange={(e) => setManualCheckId(e.target.value)}
                    placeholder={t.checkTelegramIdPlaceholder}
                    className={`flex-1 ${inputSmClass} font-mono-tabular`}
                  />
                  <button
                    type="submit"
                    className="spatial-cta-primary h-9 px-3.5 rounded-xl text-[#F8FAFC] text-xs font-medium transition-all shrink-0"
                  >
                    {t.checkTelegramIdButton}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  // 3) Pending Developer Application
  if (developer.status === 'pending') {
    return (
      <main className="flex-1 mx-auto w-full max-w-[1000px] py-8 sm:py-10">
        <div className="flex items-center justify-center">
          <div className="glass-obsidian-card w-full max-w-lg rounded-3xl p-7 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/12 text-amber-300 shrink-0">
                  <Clock className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="inline-flex items-center rounded-full border border-amber-400/25 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                    {t.developerPendingBadge}
                  </span>
                  <h1 className="font-display mt-1.5 text-lg sm:text-xl font-semibold text-[#F8FAFC]">
                    {t.developerPendingHeading}
                  </h1>
                </div>
              </div>
            </div>

            <p className="text-sm text-[#94A3B8] leading-relaxed">
              {t.developerPendingSubtitle}
            </p>

            <dl className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">{t.developerNameLabel}</dt>
                <dd className="font-semibold text-[#F8FAFC] text-right">
                  {developer.studioName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">{t.developerFullNameLabel}</dt>
                <dd className="font-medium text-[#F8FAFC] text-right">
                  {developer.fullName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">{t.developerTelegramLabel}</dt>
                <dd className="font-medium text-[#A5B4FC] text-right">
                  {developer.telegramUsername}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">{t.developerTelegramIdLabel}</dt>
                <dd className="font-mono-tabular text-[#F8FAFC] text-right">
                  {developer.telegramId}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#94A3B8]">{t.developerPhoneLabel}</dt>
                <dd className="font-mono-tabular text-[#F8FAFC] text-right">
                  {developer.phoneNumber}
                </dd>
              </div>
              {developer.bio && (
                <div className="pt-2.5 border-t border-white/[0.08]">
                  <dt className="text-[#94A3B8] mb-1">{t.developerBioLabel}</dt>
                  <dd className="text-[#CBD5E1] leading-relaxed">
                    {developer.bio}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onRefreshStatus}
                className="spatial-cta-primary inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-medium text-[#F8FAFC] transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Holatni yangilash</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className={ghostBtnClass}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.profileSignOutButton}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const tgHandleRaw = developer.telegramUsername.replace(/^@+/, '');

  // 4) Approved Developer Dashboard
  return (
    <main className="flex-1 mx-auto w-full max-w-[1040px] py-2 space-y-7">
      {/* Developer Profile Card */}
      <section className="glass-obsidian-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="spatial-cta-primary w-14 h-14 rounded-2xl text-[#F8FAFC] flex items-center justify-center font-display text-lg font-semibold shrink-0">
              {getInitials(developer.studioName)}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="font-display text-lg sm:text-xl font-semibold text-[#F8FAFC] truncate">
                  {developer.studioName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.developerVerifiedBadge}</span>
                </span>
              </div>

              <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs sm:text-sm text-[#94A3B8]">
                <span>{developer.fullName}</span>
                <a
                  href={`https://t.me/${tgHandleRaw}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#A5B4FC] hover:text-[#F8FAFC] hover:underline transition-colors"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{developer.telegramUsername}</span>
                </a>
                <span className="inline-flex items-center gap-1 font-mono-tabular">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{developer.phoneNumber}</span>
                </span>
              </div>

              {developer.bio && (
                <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-xl pt-0.5">
                  {developer.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isPublisherOpen && !editingProductId) {
                  setIsPublisherOpen(false);
                } else {
                  resetComposerForm();
                  setIsPublisherOpen(true);
                }
              }}
              className="spatial-cta-primary inline-flex items-center gap-2 h-10 px-5 rounded-xl text-xs sm:text-sm font-medium text-[#F8FAFC] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.profilePublishButton.replace(/^\+\s*/, '')}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className={ghostBtnClass}
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.profileSignOutButton}</span>
            </button>
          </div>
        </div>
      </section>

      {publishedPendingToast && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.developerSubmitPendingSuccess}</span>
        </div>
      )}

      {/* Free-Only App & Bot Publish Composer */}
      {isPublisherOpen && renderPublishComposer()}

      {/* Developer's Published Free Apps & Bots with status badges */}
      <section className="space-y-4">
        <h2 className="font-display text-base sm:text-lg font-semibold text-[#F8FAFC]">
          {t.profileMyAppsHeading}
        </h2>

        {developerProducts.length === 0 ? (
          <div className="glass-obsidian-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
            {t.profileNoAppsYet}
          </div>
        ) : (
          <div className="glass-obsidian-card divide-y divide-white/[0.08] rounded-2xl overflow-hidden">
            {developerProducts.map((product) => {
              const status = product.status ?? 'approved';
              const statusBadgeStyle =
                status === 'approved'
                  ? 'border border-emerald-400/25 bg-emerald-500/12 text-emerald-300'
                  : status === 'rejected'
                  ? 'border border-rose-400/25 bg-rose-500/12 text-rose-300'
                  : 'border border-amber-400/25 bg-amber-500/12 text-amber-300';
              const statusLabel =
                status === 'approved'
                  ? t.statusApproved
                  : status === 'rejected'
                  ? t.statusRejected
                  : t.statusPending;

              return (
                <div
                  key={product.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <AppIcon
                      src={product.iconUrl}
                      alt={product.title}
                      category={product.category}
                      className="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center flex-wrap gap-2">
                        <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                          {product.title}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusBadgeStyle}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] truncate">
                        {product.category} · {product.platform}
                        {product.version && (
                          <>
                            {' '}·{' '}
                            <span className="font-mono-tabular">{product.version}</span>
                          </>
                        )}{' '}
                        ·{' '}
                        <span className="text-[#A5B4FC] font-medium">
                          {t.freeLabel}
                        </span>
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditorForProduct(product)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-white/[0.12] bg-white/[0.04] text-xs font-medium text-[#F8FAFC] hover:bg-white/[0.1] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{t.profileEditApp}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-white/[0.12] bg-white/[0.04] text-xs font-medium text-[#94A3B8] hover:text-rose-300 hover:border-rose-400/30 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{t.profileDeleteApp}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};
