import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock,
  Code2,
  ExternalLink,
  Film,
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
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [publishedPendingToast, setPublishedPendingToast] = useState(false);
  const [publishedOfficialToast, setPublishedOfficialToast] = useState(false);

  const [category, setCategory] = useState<ProductCategory>('Mobile Apps');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState(
    CATEGORY_CONFIG['Mobile Apps'].defaultPlatform
  );
  const [version, setVersion] = useState('v1.0.0');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [actionUrl, setActionUrl] = useState('https://');
  const [iconUrl, setIconUrl] = useState(STUDIO_ICON_PRESETS['Mobile Apps']);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [screenshotUrlDraft, setScreenshotUrlDraft] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoUrlDraft, setVideoUrlDraft] = useState('');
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
    setVersion('v1.0.0');
    setTagline('');
    setDescription('');
    setActionUrl('https://');
    setIconUrl(STUDIO_ICON_PRESETS['Mobile Apps']);
    setScreenshots([]);
    setScreenshotUrlDraft('');
    setVideoUrl('');
    setVideoUrlDraft('');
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
    setVideoUrl(product.videoUrl || '');
    setVideoUrlDraft('');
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
      setIconUrl(uploaded.url);
    } finally {
      setIsUploadingIcon(false);
    }
  };

  const handleScreenshotFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    e.target.value = '';
    if (!fileList || fileList.length === 0) return;

    const remaining = Math.max(0, 3 - screenshots.length);
    if (remaining === 0) {
      setFormError('Maksimal 3 ta skrinshot qo‘shish mumkin.');
      return;
    }

    const filesToUpload = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remaining);
    if (filesToUpload.length === 0) return;

    setIsUploadingScreenshot(true);
    setFormError('');
    try {
      const callerId = isSuperAdmin
        ? SUPER_ADMIN_TELEGRAM_ID
        : activeTelegramId || developer?.telegramId || '';
      const uploadedUrls: string[] = [];
      for (const file of filesToUpload) {
        const res = await uploadStoreMediaFile(file, 'screenshot', callerId);
        if (!res.url) {
          setFormError(res.error || 'Skrinshot faylini yuklab bo‘lmadi.');
          break;
        }
        uploadedUrls.push(res.url);
      }
      if (uploadedUrls.length > 0) {
        setScreenshots((prev) => [...prev, ...uploadedUrls].slice(0, 3));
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

  const handleVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (videoUrl) {
      setFormError('Faqat 1 ta preview video qo‘shish mumkin.');
      return;
    }
    setIsUploadingVideo(true);
    setFormError('');
    try {
      const callerId = isSuperAdmin
        ? SUPER_ADMIN_TELEGRAM_ID
        : activeTelegramId || developer?.telegramId || '';
      const res = await uploadStoreMediaFile(file, 'video', callerId);
      if (!res.url) {
        setFormError(res.error || 'Videoni yuklab bo‘lmadi.');
        return;
      }
      setVideoUrl(res.url);
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleAddVideoUrl = () => {
    if (videoUrl) {
      setFormError('Faqat 1 ta preview video qo‘shish mumkin.');
      return;
    }
    const trimmed = videoUrlDraft.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
      setFormError('Video uchun to‘g‘ri https:// havolasini kiriting.');
      return;
    }
    setVideoUrl(trimmed);
    setVideoUrlDraft('');
    setFormError('');
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin && (!developer || developer.status !== 'approved')) return;
    if (!title.trim()) {
      setFormError('Mahsulot nomini kiriting.');
      return;
    }
    if (!tagline.trim()) {
      setFormError('Qisqa ta’rifni kiriting.');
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

    const finalScreenshots = screenshots.slice(0, 3);
    const finalVideoUrl = videoUrl.trim() || undefined;

    setIsSubmittingProd(true);
    setFormError('');
    try {
      const payload: ProductInput = {
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim() || tagline.trim(),
        category,
        platform: platform.trim() || CATEGORY_CONFIG[category].defaultPlatform,
        version: version.trim() || 'v1.0.0',
        iconUrl: iconUrl.trim() || STUDIO_ICON_PRESETS[category],
        previewUrl: finalScreenshots[0] || HERO_BACKDROP_IMAGE,
        screenshots:
          finalScreenshots.length > 0 ? finalScreenshots : [HERO_BACKDROP_IMAGE],
        videoUrl: finalVideoUrl,
        actionUrl: trimmedUrl,
        features: [tagline.trim()],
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
      <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8 py-16 flex items-center justify-center">
        <div className="inline-flex items-center gap-2.5 text-sm text-[#5F6368]">
          <Loader2 className="w-4 h-4 animate-spin text-[#01875F]" />
          <span>Tekshirilmoqda...</span>
        </div>
      </main>
    );
  }

  const renderPublishComposer = () => (
    <section className="rounded-2xl border border-[#E8EAED] bg-white p-6 space-y-5 shadow-xs">
      <div className="flex items-start justify-between gap-4 border-b border-[#F1F3F4] pb-3.5">
        <div className="space-y-0.5">
          <h2 className="text-base sm:text-lg font-semibold text-[#202124]">
            {editingProductId ? t.profileEditHeading : t.profilePublishHeading}
          </h2>
          <p className="text-xs text-[#01875F] font-medium">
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
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handlePublishSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-medium text-[#202124] mb-2">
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
                  className={`h-9 px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#01875F] text-white'
                      : 'bg-[#F1F3F4] text-[#5F6368] hover:text-[#202124]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="comm-title"
              className="block text-xs font-medium text-[#202124] mb-1.5"
            >
              Mahsulot nomi
            </label>
            <input
              id="comm-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: Tashkent Bus Bot"
              className="w-full h-10 rounded-xl border border-[#DADCE0] px-3.5 text-sm text-[#202124] focus:outline-none focus:border-[#01875F]"
            />
          </div>

          <div>
            <label
              htmlFor="comm-version"
              className="block text-xs font-medium text-[#202124] mb-1.5"
            >
              {t.versionLabel}
            </label>
            <input
              id="comm-version"
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="v1.0.0"
              className="w-full h-10 rounded-xl border border-[#DADCE0] px-3.5 text-sm font-mono-tabular text-[#202124] focus:outline-none focus:border-[#01875F]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="comm-tagline"
            className="block text-xs font-medium text-[#202124] mb-1.5"
          >
            Qisqa ta’rif
          </label>
          <input
            id="comm-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Bir qatorli qisqa tavsif..."
            className="w-full h-10 rounded-xl border border-[#DADCE0] px-3.5 text-sm text-[#202124] focus:outline-none focus:border-[#01875F]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="comm-platform"
              className="block text-xs font-medium text-[#202124] mb-1.5"
            >
              {t.platformLabel}
            </label>
            <input
              id="comm-platform"
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="Android / Web / Telegram"
              className="w-full h-10 rounded-xl border border-[#DADCE0] px-3.5 text-sm text-[#202124] focus:outline-none focus:border-[#01875F]"
            />
          </div>

          <div>
            <label
              htmlFor="comm-url"
              className="block text-xs font-medium text-[#202124] mb-1.5"
            >
              {CATEGORY_CONFIG[category].actionLabel} havolasi (URL)
            </label>
            <input
              id="comm-url"
              type="url"
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 rounded-xl border border-[#DADCE0] px-3.5 text-sm text-[#202124] focus:outline-none focus:border-[#01875F]"
            />
          </div>
        </div>

        {/* App Icon */}
        <div className="space-y-1.5">
          <label
            htmlFor="comm-icon"
            className="block text-xs font-medium text-[#202124]"
          >
            Ikonka URL yoki rasm
          </label>
          <div className="flex items-center gap-2.5">
            <AppIcon
              src={iconUrl}
              alt={title || 'Preview'}
              category={category}
              className="w-10 h-10 rounded-xl shrink-0"
            />
            <input
              id="comm-icon"
              type="text"
              value={iconUrl}
              onChange={(e) => setIconUrl(e.target.value)}
              className="flex-1 h-10 rounded-xl border border-[#DADCE0] px-3 text-xs text-[#202124] focus:outline-none focus:border-[#01875F]"
            />
            <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#DADCE0] bg-[#F8F9FA] hover:bg-[#F1F3F4] text-xs font-medium text-[#202124] cursor-pointer shrink-0">
              {isUploadingIcon ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#01875F]" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={isUploadingIcon}
                onChange={(e) => void handleIconFile(e)}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* Screenshots Uploader (Max 3) */}
        <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#202124] tabular-nums">
              {t.screenshotsLimitLabel(screenshots.length)}
            </span>
            {screenshots.length < 3 ? (
              <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#01875F] hover:bg-[#017553] text-xs font-medium text-white cursor-pointer transition-colors">
                {isUploadingScreenshot ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.uploadingMediaLabel}</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{t.uploadImageButton}</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  disabled={isUploadingScreenshot}
                  onChange={(e) => void handleScreenshotFiles(e)}
                  className="sr-only"
                />
              </label>
            ) : (
              <span className="text-[11px] font-medium text-[#01875F]">
                {t.mediaMaxReachedNote}
              </span>
            )}
          </div>

          {screenshots.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {screenshots.map((shotUrl, idx) => (
                <div
                  key={`${shotUrl.slice(0, 24)}-${idx}`}
                  className="relative aspect-video rounded-xl overflow-hidden border border-[#DADCE0] bg-white"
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
                    className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-red-600 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {screenshots.length < 3 && (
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
                className="flex-1 h-9 rounded-xl border border-[#DADCE0] bg-white px-3 text-xs text-[#202124] focus:outline-none focus:border-[#01875F]"
              />
              <button
                type="button"
                onClick={handleAddScreenshotUrl}
                className="h-9 px-3.5 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-xs font-medium text-[#202124] shrink-0"
              >
                {t.addUrlButton}
              </button>
            </div>
          )}
        </div>

        {/* Preview Video Uploader (Max 1) */}
        <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#202124] tabular-nums">
              {t.videoLimitLabel(videoUrl ? 1 : 0)}
            </span>
            {!videoUrl ? (
              <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#202124] hover:bg-black text-xs font-medium text-white cursor-pointer transition-colors">
                {isUploadingVideo ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.uploadingMediaLabel}</span>
                  </>
                ) : (
                  <>
                    <Film className="w-3.5 h-3.5" />
                    <span>{t.uploadVideoButton}</span>
                  </>
                )}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/ogg"
                  disabled={isUploadingVideo}
                  onChange={(e) => void handleVideoFile(e)}
                  className="sr-only"
                />
              </label>
            ) : (
              <span className="text-[11px] font-medium text-[#01875F]">
                {t.mediaMaxReachedNote}
              </span>
            )}
          </div>

          {videoUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-[#DADCE0] bg-[#121316] aspect-video max-w-sm">
              {/youtube\.com|youtu\.be|vimeo\.com/i.test(videoUrl) ? (
                <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-4 text-center text-white">
                  <Film className="w-7 h-7 text-[#34D399]" />
                  <p className="text-xs text-zinc-300 truncate max-w-full px-2">
                    {videoUrl}
                  </p>
                </div>
              ) : (
                <video
                  src={videoUrl}
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => setVideoUrl('')}
                aria-label="Remove preview video"
                className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white hover:bg-red-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={videoUrlDraft}
                onChange={(e) => setVideoUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddVideoUrl();
                  }
                }}
                placeholder={t.videoUrlPlaceholder}
                className="flex-1 h-9 rounded-xl border border-[#DADCE0] bg-white px-3 text-xs text-[#202124] focus:outline-none focus:border-[#01875F]"
              />
              <button
                type="button"
                onClick={handleAddVideoUrl}
                className="h-9 px-3.5 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-xs font-medium text-[#202124] shrink-0"
              >
                {t.addUrlButton}
              </button>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="comm-desc"
            className="block text-xs font-medium text-[#202124] mb-1.5"
          >
            To‘liq ma’lumot
          </label>
          <textarea
            id="comm-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ilova yoki bot imkoniyatlari haqida..."
            className="w-full rounded-xl border border-[#DADCE0] p-3.5 text-sm text-[#202124] focus:outline-none focus:border-[#01875F]"
          />
        </div>

        {isSuperAdmin && (
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isFeaturedInput}
              onChange={(e) => setIsFeaturedInput(e.target.checked)}
              className="h-4 w-4 rounded border-[#DADCE0] accent-[#01875F]"
            />
            <span className="text-xs font-medium text-[#202124]">
              {t.superAdminFeaturedToggle}
            </span>
          </label>
        )}

        {formError && (
          <p role="alert" className="text-xs font-medium text-red-600">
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
            className="h-10 px-4 rounded-xl text-xs font-medium text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4]"
          >
            {t.profileCancelButton}
          </button>
          <button
            type="submit"
            disabled={isSubmittingProd || isUploadingScreenshot || isUploadingVideo}
            className="inline-flex items-center gap-1.5 h-10 px-6 rounded-xl bg-[#01875F] hover:bg-[#017553] text-xs sm:text-sm font-medium text-white transition-colors disabled:opacity-60"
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
      <main className="flex-1 mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setShowRegistrationForm(false);
                setRegError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F6368] hover:text-[#202124] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.backButton}</span>
            </button>

            <div className="space-y-1">
              <h1 className="text-xl font-semibold text-[#202124] tracking-tight">
                {t.developerRegisterHeading}
              </h1>
              <p className="text-xs sm:text-sm text-[#5F6368] leading-relaxed">
                {t.developerRegisterSubtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleRegistrationSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="dev-full-name"
                  className="block text-xs font-medium text-[#202124] mb-1.5"
                >
                  {t.developerFullNameLabel}
                </label>
                <input
                  id="dev-full-name"
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder={t.developerFullNamePlaceholder}
                  className="w-full h-11 rounded-xl border border-[#DADCE0] bg-white px-3.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
                />
              </div>

              <div>
                <label
                  htmlFor="dev-studio-name"
                  className="block text-xs font-medium text-[#202124] mb-1.5"
                >
                  {t.developerNameLabel}
                </label>
                <input
                  id="dev-studio-name"
                  type="text"
                  value={studioNameInput}
                  onChange={(e) => setStudioNameInput(e.target.value)}
                  placeholder={t.developerNamePlaceholder}
                  className="w-full h-11 rounded-xl border border-[#DADCE0] bg-white px-3.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="dev-tg-username"
                  className="block text-xs font-medium text-[#202124] mb-1.5"
                >
                  {t.developerTelegramLabel}
                </label>
                <input
                  id="dev-tg-username"
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder={t.developerTelegramPlaceholder}
                  className="w-full h-11 rounded-xl border border-[#DADCE0] bg-white px-3.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
                />
              </div>

              <div>
                <label
                  htmlFor="dev-tg-id"
                  className="block text-xs font-medium text-[#202124] mb-1.5"
                >
                  {t.developerTelegramIdLabel}
                </label>
                <input
                  id="dev-tg-id"
                  type="text"
                  inputMode="numeric"
                  value={telegramIdInput}
                  onChange={(e) => setTelegramIdInput(e.target.value)}
                  placeholder={t.developerTelegramIdPlaceholder}
                  className="w-full h-11 rounded-xl border border-[#DADCE0] bg-white px-3.5 text-sm font-mono-tabular text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
                />
                <a
                  href="https://t.me/waneyco_verifybot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#01875F] hover:underline"
                >
                  <span>{t.developerGetIdBotLink}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>

            <div>
              <label
                htmlFor="dev-phone"
                className="block text-xs font-medium text-[#202124] mb-1.5"
              >
                {t.developerPhoneLabel}
              </label>
              <input
                id="dev-phone"
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder={t.developerPhonePlaceholder}
                className="w-full h-11 rounded-xl border border-[#DADCE0] bg-white px-3.5 text-sm font-mono-tabular text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
              />
            </div>

            <div>
              <label
                htmlFor="dev-bio"
                className="block text-xs font-medium text-[#202124] mb-1.5"
              >
                {t.developerBioLabel}
              </label>
              <textarea
                id="dev-bio"
                rows={3}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder={t.developerBioPlaceholder}
                className="w-full rounded-xl border border-[#DADCE0] bg-white p-3.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
              />
            </div>

            {regError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {regError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmittingDev}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#01875F] hover:bg-[#017553] text-sm font-medium text-white transition-colors disabled:opacity-60"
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
      <main className="flex-1 mx-auto w-full max-w-[1000px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section className="rounded-2xl border border-[#01875F]/25 bg-[#F8FBF9] p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-[#01875F] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center flex-wrap gap-2">
                  <h1 className="text-lg sm:text-xl font-semibold text-[#202124]">
                    {t.superAdminTitle}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#01875F] font-mono-tabular">
                    ID {SUPER_ADMIN_TELEGRAM_ID}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#5F6368] leading-relaxed max-w-xl">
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
                className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#01875F] hover:bg-[#017553] text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.superAdminPublishButton.replace(/^\+\s*/, '')}</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-xs font-medium text-[#5F6368] hover:text-[#202124] transition-colors whitespace-nowrap"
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
            className="rounded-xl bg-[#E8F5E9] border border-[#01875F]/25 px-4 py-3 text-sm font-medium text-[#01875F] flex items-center gap-2"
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
          <h2 className="text-base sm:text-lg font-semibold text-[#202124]">
            {t.superAdminOfficialListHeading}
          </h2>
          <div className="divide-y divide-[#E8EAED] rounded-2xl border border-[#E8EAED] bg-white overflow-hidden">
            {officialProducts.map((product) => (
              <div
                key={product.id}
                className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-[#F8F9FA] transition-colors"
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
                      <p className="text-sm font-semibold text-[#202124] truncate">
                        {product.title}
                      </p>
                      <span className="inline-flex items-center rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#01875F]">
                        {t.statusApproved}
                      </span>
                    </div>
                    <p className="text-xs text-[#5F6368] truncate">
                      {product.category} · {product.platform} ·{' '}
                      <span className="font-mono-tabular">{product.version}</span>{' '}
                      · <span className="text-[#01875F] font-medium">{t.freeLabel}</span>
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditorForProduct(product)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#DADCE0] bg-white text-xs font-medium text-[#202124] hover:bg-[#F1F3F4] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.profileEditApp}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(product.id)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#DADCE0] bg-white text-xs font-medium text-[#5F6368] hover:text-red-600 hover:bg-red-50 transition-colors"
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
      <main className="flex-1 mx-auto w-full max-w-[1000px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex items-center justify-center py-6">
          <div className="w-full max-w-md rounded-2xl border border-[#E8EAED] bg-white p-7 sm:p-9 text-center shadow-xs space-y-5">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3F4] text-[#5F6368]">
              <Code2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-semibold text-[#202124] tracking-tight">
                {t.notDeveloperHeading}
              </h1>
              <p className="text-sm text-[#5F6368] leading-relaxed">
                {developer?.status === 'rejected'
                  ? t.notDeveloperRejectedNote
                  : t.notDeveloperSubtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowRegistrationForm(true)}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#01875F] hover:bg-[#017553] text-sm font-medium text-white transition-colors"
            >
              {t.applyDeveloperButton}
            </button>

            <div className="pt-2 border-t border-[#F1F3F4] space-y-3">
              {!showIdChecker ? (
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowIdChecker(true)}
                    className="text-xs font-medium text-[#01875F] hover:underline"
                  >
                    {t.checkTelegramIdToggle}
                  </button>
                  {activeTelegramId && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="text-xs text-[#5F6368] hover:text-[#202124]"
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
                    className="flex-1 h-9 rounded-xl border border-[#DADCE0] px-3 text-xs font-mono-tabular text-[#202124] focus:outline-none focus:border-[#01875F]"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-xl bg-[#202124] text-white text-xs font-medium hover:bg-black transition-colors shrink-0"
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
      <main className="flex-1 mx-auto w-full max-w-[1000px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex items-center justify-center py-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E8EAED] bg-white p-7 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 shrink-0">
                  <Clock className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                    {t.developerPendingBadge}
                  </span>
                  <h1 className="mt-1 text-lg sm:text-xl font-semibold text-[#202124]">
                    {t.developerPendingHeading}
                  </h1>
                </div>
              </div>
            </div>

            <p className="text-sm text-[#5F6368] leading-relaxed">
              {t.developerPendingSubtitle}
            </p>

            <dl className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#5F6368]">{t.developerNameLabel}</dt>
                <dd className="font-semibold text-[#202124] text-right">
                  {developer.studioName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5F6368]">{t.developerFullNameLabel}</dt>
                <dd className="font-medium text-[#202124] text-right">
                  {developer.fullName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5F6368]">{t.developerTelegramLabel}</dt>
                <dd className="font-medium text-[#01875F] text-right">
                  {developer.telegramUsername}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5F6368]">{t.developerTelegramIdLabel}</dt>
                <dd className="font-mono-tabular text-[#202124] text-right">
                  {developer.telegramId}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5F6368]">{t.developerPhoneLabel}</dt>
                <dd className="font-mono-tabular text-[#202124] text-right">
                  {developer.phoneNumber}
                </dd>
              </div>
              {developer.bio && (
                <div className="pt-2 border-t border-[#E8EAED]">
                  <dt className="text-[#5F6368] mb-1">{t.developerBioLabel}</dt>
                  <dd className="text-[#202124] leading-relaxed">
                    {developer.bio}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onRefreshStatus}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#01875F] hover:bg-[#017553] text-xs font-medium text-white transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Holatni yangilash</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-xs font-medium text-[#5F6368]"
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
    <main className="flex-1 mx-auto w-full max-w-[1000px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Developer Profile Card */}
      <section className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#01875F] text-white flex items-center justify-center text-lg font-semibold shrink-0">
              {getInitials(developer.studioName)}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="text-lg sm:text-xl font-semibold text-[#202124] truncate">
                  {developer.studioName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#01875F]">
                  <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.developerVerifiedBadge}</span>
                </span>
              </div>

              <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs sm:text-sm text-[#5F6368]">
                <span>{developer.fullName}</span>
                <a
                  href={`https://t.me/${tgHandleRaw}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#01875F] hover:underline"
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
                <p className="text-xs sm:text-sm text-[#5F6368] leading-relaxed max-w-xl pt-0.5">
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
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#01875F] hover:bg-[#017553] text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.profilePublishButton.replace(/^\+\s*/, '')}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#DADCE0] bg-white hover:bg-[#F1F3F4] text-xs font-medium text-[#5F6368] hover:text-[#202124] transition-colors whitespace-nowrap"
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
          className="rounded-xl bg-[#E8F5E9] border border-[#01875F]/25 px-4 py-3 text-sm font-medium text-[#01875F] flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.developerSubmitPendingSuccess}</span>
        </div>
      )}

      {/* Free-Only App & Bot Publish Composer */}
      {isPublisherOpen && renderPublishComposer()}

      {/* Developer's Published Free Apps & Bots with status badges */}
      <section className="space-y-4">
        <h2 className="text-base sm:text-lg font-semibold text-[#202124]">
          {t.profileMyAppsHeading}
        </h2>

        {developerProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-10 text-center text-sm text-[#5F6368]">
            {t.profileNoAppsYet}
          </div>
        ) : (
          <div className="divide-y divide-[#E8EAED] rounded-2xl border border-[#E8EAED] bg-white overflow-hidden">
            {developerProducts.map((product) => {
              const status = product.status ?? 'approved';
              const statusBadgeStyle =
                status === 'approved'
                  ? 'bg-[#E8F5E9] text-[#01875F]'
                  : status === 'rejected'
                  ? 'bg-red-50 text-red-600'
                  : 'bg-amber-50 text-amber-700';
              const statusLabel =
                status === 'approved'
                  ? t.statusApproved
                  : status === 'rejected'
                  ? t.statusRejected
                  : t.statusPending;

              return (
                <div
                  key={product.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-[#F8F9FA] transition-colors"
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
                        <p className="text-sm font-semibold text-[#202124] truncate">
                          {product.title}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusBadgeStyle}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#5F6368] truncate">
                        {product.category} · {product.platform} ·{' '}
                        <span className="font-mono-tabular">{product.version}</span>{' '}
                        ·{' '}
                        <span className="text-[#01875F] font-medium">
                          {t.freeLabel}
                        </span>
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditorForProduct(product)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#DADCE0] bg-white text-xs font-medium text-[#202124] hover:bg-[#F1F3F4] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{t.profileEditApp}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#DADCE0] bg-white text-xs font-medium text-[#5F6368] hover:text-red-600 hover:bg-red-50 transition-colors"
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
