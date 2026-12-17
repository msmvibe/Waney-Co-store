import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Loader2,
  Sparkles,
  Star,
  Upload,
  X,
} from 'lucide-react';
import {
  CATEGORY_CONFIG,
  ORDERED_CATEGORIES,
  type ProductCategory,
  type ProductInput,
  type StoreProduct,
} from '../../types/product';
import {
  HERO_BACKDROP_IMAGE,
  STUDIO_ICON_PRESETS,
} from '../../services/productStore';
import { SUPER_ADMIN_TELEGRAM_ID, uploadStoreMediaFile } from '../../services/supabaseStore';
import { AppIcon } from '../AppIcon';

interface AdminProductEditorProps {
  editingProduct: StoreProduct | null;
  defaultCategory?: ProductCategory;
  onSave: (
    input: ProductInput,
    editingId: string | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onCancel: () => void;
}

function createInitialForm(
  editingProduct: StoreProduct | null,
  defaultCategory: ProductCategory
): ProductInput {
  if (editingProduct) {
    const existingShots =
      editingProduct.screenshots && editingProduct.screenshots.length > 0
        ? editingProduct.screenshots
        : editingProduct.screenshotUrl
        ? [editingProduct.screenshotUrl]
        : editingProduct.previewUrl
        ? [editingProduct.previewUrl]
        : [];
    return {
      title: editingProduct.title,
      tagline: editingProduct.tagline,
      description: editingProduct.description,
      category: editingProduct.category,
      platform: editingProduct.platform,
      version: editingProduct.version,
      iconUrl: editingProduct.iconUrl,
      previewUrl: editingProduct.previewUrl ?? existingShots[0] ?? '',
      screenshots: existingShots.slice(0, 3),
      accentTint: editingProduct.accentTint,
      actionUrl: editingProduct.actionUrl,
      androidUrl: editingProduct.androidUrl ?? '',
      windowsUrl: editingProduct.windowsUrl ?? '',
      macUrl: editingProduct.macUrl ?? '',
      features: editingProduct.features,
      requirements: editingProduct.requirements,
      isFeatured: editingProduct.isFeatured,
      source: editingProduct.source ?? 'official',
      authorName: editingProduct.authorName ?? 'Waney & Co',
      authorTelegram: editingProduct.authorTelegram,
    };
  }

  return {
    title: '',
    tagline: '',
    description: '',
    category: defaultCategory,
    platform: CATEGORY_CONFIG[defaultCategory].defaultPlatform,
    version: 'v1.0.0',
    iconUrl: STUDIO_ICON_PRESETS[defaultCategory],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [],
    actionUrl: 'https://',
    androidUrl: '',
    windowsUrl: '',
    macUrl: '',
    features: [
      'Tezkor va barqaror ishlash',
      'Minimalist va qulay interfeys',
    ],
    requirements: CATEGORY_CONFIG[defaultCategory].defaultPlatform,
    isFeatured: false,
    source: 'official',
    authorName: 'Waney & Co',
  };
}


export const AdminProductEditor: React.FC<AdminProductEditorProps> = ({
  editingProduct,
  defaultCategory = 'Mobile Apps',
  onSave,
  onCancel,
}) => {
  const [formState, setFormState] = useState<ProductInput>(() =>
    createInitialForm(editingProduct, defaultCategory)
  );
  const [featuresText, setFeaturesText] = useState<string>(() =>
    editingProduct
      ? editingProduct.features.join('\n')
      : 'Tezkor va barqaror ishlash\nMinimalist va qulay interfeys'
  );
  const [screenshots, setScreenshots] = useState<string[]>(() => {
    if (editingProduct) {
      const list =
        editingProduct.screenshots && editingProduct.screenshots.length > 0
          ? editingProduct.screenshots
          : editingProduct.screenshotUrl
          ? [editingProduct.screenshotUrl]
          : editingProduct.previewUrl
          ? [editingProduct.previewUrl]
          : [];
      return list.filter(Boolean).slice(0, 3);
    }
    return [];
  });
  const [screenshotUrlDraft, setScreenshotUrlDraft] = useState('');
  const [showScreenshotUrlInput, setShowScreenshotUrlInput] = useState(false);
  const [isIconDragging, setIsIconDragging] = useState(false);
  const [isShotsDragging, setIsShotsDragging] = useState(false);
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const [isUploadingShot, setIsUploadingShot] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const parsedScreenshots = useMemo(
    () => screenshots.filter(Boolean).slice(0, 3),
    [screenshots]
  );

  const activeConfig = CATEGORY_CONFIG[formState.category];

  const handleCategoryChange = (nextCategory: ProductCategory) => {
    setFormState((prev) => {
      const prevDefaultPlatform = CATEGORY_CONFIG[prev.category].defaultPlatform;
      const prevDefaultIcon = STUDIO_ICON_PRESETS[prev.category];
      return {
        ...prev,
        category: nextCategory,
        platform:
          !prev.platform || prev.platform === prevDefaultPlatform
            ? CATEGORY_CONFIG[nextCategory].defaultPlatform
            : prev.platform,
        iconUrl:
          !prev.iconUrl || prev.iconUrl === prevDefaultIcon
            ? STUDIO_ICON_PRESETS[nextCategory]
            : prev.iconUrl,
      };
    });
  };

  const processIconFiles = async (files: File[]) => {
    const file = files[0];
    if (
      !file ||
      (!file.type.startsWith('image/') &&
        !/\.(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(file.name))
    ) {
      return;
    }
    setIsUploadingIcon(true);
    setFormError('');
    try {
      const res = await uploadStoreMediaFile(
        file,
        'icon',
        SUPER_ADMIN_TELEGRAM_ID
      );
      if (res.url) {
        setFormError('');
        setFormState((prev) => ({ ...prev, iconUrl: res.url! }));
      } else {
        setFormError(res.error || 'Ikonka faylini yuklab bo‘lmadi.');
      }
    } catch {
      setFormError('Ikonka faylini o‘qishda xatolik yuz berdi.');
    } finally {
      setIsUploadingIcon(false);
    }
  };

  const processScreenshotFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const remaining = Math.max(0, 3 - screenshots.length);
    if (remaining === 0) {
      setFormError('Maksimal 3 ta skrinshot qo‘shish mumkin.');
      return;
    }
    const imageFiles = files
      .filter(
        (f) =>
          f.type !== 'image/svg+xml' &&
          !/\.svg$/i.test(f.name) &&
          (f.type.startsWith('image/') ||
            /\.(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(f.name))
      )
      .slice(0, remaining);
    if (imageFiles.length === 0) {
      setFormError('Iltimos, PNG, JPG yoki WEBP formatidagi rasm tanlang.');
      return;
    }
    setIsUploadingShot(true);
    setFormError('');
    try {
      for (const file of imageFiles) {
        const res = await uploadStoreMediaFile(
          file,
          'screenshot',
          SUPER_ADMIN_TELEGRAM_ID
        );
        if (!res.url) {
          setFormError(res.error || 'Skrinshot faylini yuklab bo‘lmadi.');
          break;
        }
        setFormError('');
        setScreenshots((prev) => [...prev, res.url!].slice(0, 3));
      }
    } catch {
      setFormError('Skrinshot faylini yuklashda xatolik yuz berdi.');
    } finally {
      setIsUploadingShot(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.title.trim()) {
      setFormError('Mahsulot nomini kiriting.');
      return;
    }
    if (!formState.tagline.trim()) {
      setFormError('Qisqa tavsifni (tagline) kiriting.');
      return;
    }
    if (!formState.actionUrl.trim() || formState.actionUrl.trim() === 'https://') {
      setFormError('Open yoki Install havolasini kiriting.');
      return;
    }

    const cleanAndroid = (formState.androidUrl || '').trim();
    const cleanWindows = (formState.windowsUrl || '').trim();
    const cleanMac = (formState.macUrl || '').trim();
    if (
      (cleanAndroid && !/^https?:\/\/[^\s]+$/i.test(cleanAndroid)) ||
      (cleanWindows && !/^https?:\/\/[^\s]+$/i.test(cleanWindows)) ||
      (cleanMac && !/^https?:\/\/[^\s]+$/i.test(cleanMac))
    ) {
      setFormError('Platforma havolalari faqat to‘g‘ri http:// yoki https:// bo‘lishi kerak.');
      return;
    }

    const parsedFeatures = featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: ProductInput = {
      ...formState,
      title: formState.title.trim(),
      tagline: formState.tagline.trim(),
      description: formState.description.trim() || formState.tagline.trim(),
      platform: formState.platform.trim() || activeConfig.defaultPlatform,
      version: formState.version.trim() || 'v1.0.0',
      iconUrl: formState.iconUrl.trim() || STUDIO_ICON_PRESETS[formState.category],
      previewUrl:
        parsedScreenshots[0] || formState.previewUrl?.trim() || HERO_BACKDROP_IMAGE,
      screenshots:
        parsedScreenshots.length > 0 ? parsedScreenshots : [HERO_BACKDROP_IMAGE],
      actionUrl: formState.actionUrl.trim(),
      androidUrl: cleanAndroid || undefined,
      windowsUrl: cleanWindows || undefined,
      macUrl: cleanMac || undefined,
      features: parsedFeatures,
      requirements: formState.requirements.trim() || activeConfig.defaultPlatform,
    };

    setIsSaving(true);
    setFormError('');
    try {
      const result = await onSave(payload, editingProduct ? editingProduct.id : null);
      if (!result.ok) {
        setFormError(result.error || 'Mahsulotni saqlashda xatolik.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const previewTitle = formState.title.trim() || 'Yangi mahsulot nomi';
  const previewTagline =
    formState.tagline.trim() || 'Qisqa ta’rif bu yerda aks etadi';
  const previewPlatform = formState.platform.trim() || activeConfig.defaultPlatform;
  const previewVersion = formState.version.trim() || 'v1.0.0';
  const previewHeroImg = parsedScreenshots[0] || HERO_BACKDROP_IMAGE;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Studio Action Subheader */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#1E1F20] hover:bg-[#28292C] border border-white/[0.08] text-xs font-medium text-[#E3E3E3] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Orqaga</span>
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-white">
              {editingProduct
                ? `Tahrirlash: ${editingProduct.title}`
                : 'Yangi mahsulot yaratish'}
            </h2>
            <p className="text-xs text-[#9AA0A6]">
              O‘zgarishlar o‘ng tarafdagi jonli ko‘rinishda darhol aks etadi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-xl text-xs font-medium text-[#9AA0A6] hover:text-white hover:bg-[#1E1F20] transition-colors"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={isSaving || isUploadingIcon || isUploadingShot}
            className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#01875F] hover:bg-[#01996B] text-xs sm:text-sm font-medium text-white transition-colors disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>
              {isSaving
                ? 'Saqlanmoqda...'
                : editingProduct
                ? 'Saqlash'
                : 'Do‘konga qo‘shish'}
            </span>
          </button>
        </div>
      </div>

      {/* Split-Screen Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Form Inputs & Drag-and-Drop Media */}
        <div className="xl:col-span-7 space-y-5">
          {/* Category Selector */}
          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#C4C7C5] mb-2">
                Bo‘lim (Kategoriya)
              </label>
              <div className="flex flex-wrap gap-2">
                {ORDERED_CATEGORIES.map((cat) => {
                  const active = formState.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`h-9 px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#01875F] text-white'
                          : 'bg-[#1E1F20] text-[#C4C7C5] hover:text-white border border-white/[0.06]'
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
                  htmlFor="studio-title"
                  className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
                >
                  Mahsulot nomi
                </label>
                <input
                  id="studio-title"
                  type="text"
                  value={formState.title}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Masalan: FocusRing"
                  className="w-full h-10 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 text-sm text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-version"
                  className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
                >
                  Versiya
                </label>
                <input
                  id="studio-version"
                  type="text"
                  value={formState.version}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      version: e.target.value,
                    }))
                  }
                  placeholder="v1.0.0"
                  className="w-full h-10 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 text-sm font-mono-tabular text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="studio-tagline"
                className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
              >
                Qisqa shior (Tagline)
              </label>
              <input
                id="studio-tagline"
                type="text"
                value={formState.tagline}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, tagline: e.target.value }))
                }
                placeholder="Bir qatorli aniq ta’rif"
                className="w-full h-10 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 text-sm text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="studio-platform"
                  className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
                >
                  Platforma
                </label>
                <input
                  id="studio-platform"
                  type="text"
                  value={formState.platform}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      platform: e.target.value,
                    }))
                  }
                  placeholder="Android / iOS / Windows / Web / Telegram"
                  className="w-full h-10 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 text-sm text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-action-url"
                  className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
                >
                  {activeConfig.actionLabel} havolasi (Web / Default)
                </label>
                <input
                  id="studio-action-url"
                  type="url"
                  value={formState.actionUrl}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      actionUrl: e.target.value,
                    }))
                  }
                  placeholder="https://..."
                  className="w-full h-10 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 text-sm text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                />
              </div>
            </div>

            {/* Optional Cross-Platform Installer Links */}
            <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
              <p className="text-[11px] font-medium text-[#9AA0A6]">
                Smart Download platforma havolalari (ixtiyoriy — qurilmaga qarab avtomatik yo‘naltiriladi)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="studio-android-url"
                    className="block text-[11px] font-medium text-[#C4C7C5] mb-1"
                  >
                    Android (.apk)
                  </label>
                  <input
                    id="studio-android-url"
                    type="url"
                    value={formState.androidUrl || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        androidUrl: e.target.value,
                      }))
                    }
                    placeholder="https://.../app.apk"
                    className="w-full h-9 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="studio-windows-url"
                    className="block text-[11px] font-medium text-[#C4C7C5] mb-1"
                  >
                    Windows (.msix / .exe)
                  </label>
                  <input
                    id="studio-windows-url"
                    type="url"
                    value={formState.windowsUrl || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        windowsUrl: e.target.value,
                      }))
                    }
                    placeholder="https://.../setup.exe"
                    className="w-full h-9 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="studio-mac-url"
                    className="block text-[11px] font-medium text-[#C4C7C5] mb-1"
                  >
                    macOS (.dmg / .pkg)
                  </label>
                  <input
                    id="studio-mac-url"
                    type="url"
                    value={formState.macUrl || ''}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        macUrl: e.target.value,
                      }))
                    }
                    placeholder="https://.../app.dmg"
                    className="w-full h-9 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Drag & Drop Media Uploads: App Icon + Screenshots */}
          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] p-5 space-y-5">
            {/* App Icon Drag & Drop */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="studio-icon-url"
                  className="text-xs font-medium text-[#C4C7C5]"
                >
                  Ilova ikonkasi (Drag &amp; Drop yoki URL)
                </label>
                <div className="flex items-center gap-2">
                  {ORDERED_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setFormState((prev) => ({
                          ...prev,
                          iconUrl: STUDIO_ICON_PRESETS[cat],
                        }))
                      }
                      className="text-[11px] font-medium text-[#34D399] hover:underline"
                    >
                      {CATEGORY_CONFIG[cat].shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsIconDragging(true);
                }}
                onDragLeave={() => setIsIconDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsIconDragging(false);
                  void processIconFiles(Array.from(e.dataTransfer.files ?? []));
                }}
                className={`rounded-xl border border-dashed p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center gap-3.5 ${
                  isIconDragging
                    ? 'border-[#01875F] bg-[#01875F]/10'
                    : 'border-white/[0.14] bg-[#1E1F20]/50'
                }`}
              >
                <AppIcon
                  src={formState.iconUrl}
                  alt={previewTitle}
                  category={formState.category}
                  className="w-12 h-12 rounded-xl shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <input
                    id="studio-icon-url"
                    type="text"
                    value={formState.iconUrl}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        iconUrl: e.target.value,
                      }))
                    }
                    placeholder="Ikonka URL manzilini kiriting yoki rasmni shu yerga tashlang"
                    className="w-full h-9 rounded-lg bg-[#131314] border border-white/[0.08] px-3 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#9AA0A6]">
                    <span>Telefon yoki kompyuterdan rasm tanlang</span>
                    <label className="inline-flex items-center gap-1.5 font-medium text-[#34D399] hover:underline cursor-pointer shrink-0">
                      {isUploadingIcon ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Upload className="w-3 h-3" />
                      )}
                      <span>{isUploadingIcon ? 'Yuklanmoqda...' : 'Fayl tanlash'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingIcon}
                        onChange={(e) => {
                          const selected = Array.from(e.target.files ?? []);
                          e.target.value = '';
                          void processIconFiles(selected);
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Screenshots Drag & Drop (Max 3) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#C4C7C5] tabular-nums">
                  Skrinshotlar ({parsedScreenshots.length}/3)
                </span>
                {parsedScreenshots.length >= 3 && (
                  <span className="text-[11px] font-medium text-[#34D399]">
                    Maksimal 3 ta rasm
                  </span>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsShotsDragging(true);
                }}
                onDragLeave={() => setIsShotsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsShotsDragging(false);
                  void processScreenshotFiles(Array.from(e.dataTransfer.files ?? []));
                }}
                className={`rounded-xl border border-dashed p-3.5 space-y-3 transition-colors ${
                  isShotsDragging
                    ? 'border-[#01875F] bg-[#01875F]/10'
                    : 'border-white/[0.14] bg-[#1E1F20]/50'
                }`}
              >
                {parsedScreenshots.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5">
                    {parsedScreenshots.map((src, idx) => (
                      <div
                        key={`${idx}-${src.slice(-16)}`}
                        className="relative aspect-video rounded-lg overflow-hidden border border-white/10 bg-[#131314]"
                      >
                        <img
                          src={src}
                          alt={`Screenshot ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveScreenshot(idx)}
                          aria-label={`Skrinshot ${idx + 1} ni o‘chirish`}
                          className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {parsedScreenshots.length < 3 && (
                  <div className="space-y-2.5">
                    <label className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#01875F]/50 bg-[#131314] hover:bg-[#192320] px-4 py-3.5 text-center cursor-pointer transition-colors">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#34D399]">
                        {isUploadingShot ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Yuklanmoqda...</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-4 h-4" />
                            <span>Rasm yuklash</span>
                          </>
                        )}
                      </div>
                      <span className="text-[11px] text-[#9AA0A6]">
                        Telefon yoki kompyuterdan 3 tagacha rasm tanlang
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isUploadingShot}
                        onChange={(e) => {
                          const selected = Array.from(e.target.files ?? []);
                          e.target.value = '';
                          void processScreenshotFiles(selected);
                        }}
                        className="sr-only"
                      />
                    </label>

                    <div>
                      <button
                        type="button"
                        onClick={() => setShowScreenshotUrlInput((prev) => !prev)}
                        className="text-[11px] font-medium text-[#9AA0A6] hover:text-[#34D399] underline underline-offset-2"
                      >
                        Yoki havola (URL) orqali qo‘shish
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
                          placeholder="https://..."
                          className="flex-1 h-9 rounded-lg bg-[#131314] border border-white/[0.08] px-3 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                        />
                        <button
                          type="button"
                          onClick={handleAddScreenshotUrl}
                          className="h-9 px-3 rounded-lg bg-[#28292C] hover:bg-[#35373B] text-xs font-medium text-white shrink-0"
                        >
                          Qo‘shish
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Description, Features, Requirements & Hero Switch */}
          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] p-5 space-y-4">
            <div>
              <label
                htmlFor="studio-description"
                className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
              >
                To‘liq ta’rif
              </label>
              <textarea
                id="studio-description"
                rows={3}
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Ilova haqida batafsil ma’lumot..."
                className="w-full rounded-xl bg-[#1E1F20] border border-white/[0.08] p-3.5 text-sm text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="studio-features"
                  className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
                >
                  Asosiy imkoniyatlar (har qatorda bitta)
                </label>
                <textarea
                  id="studio-features"
                  rows={3}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  placeholder="Tezkor ishlash&#10;Oflayn rejim"
                  className="w-full rounded-xl bg-[#1E1F20] border border-white/[0.08] p-3 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="studio-requirements"
                    className="block text-xs font-medium text-[#C4C7C5] mb-1.5"
                  >
                    Tizim talablari
                  </label>
                  <input
                    id="studio-requirements"
                    type="text"
                    value={formState.requirements}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        requirements: e.target.value,
                      }))
                    }
                    placeholder="macOS 13+ / Windows 11"
                    className="w-full h-10 rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 text-xs text-white placeholder:text-[#747775] focus:outline-none focus:border-[#01875F]"
                  />
                </div>

                {/* Hero Banner Switch */}
                <div className="flex items-center justify-between rounded-xl bg-[#1E1F20] border border-white/[0.08] px-3.5 py-2.5">
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-medium text-white">
                      Hero Bannerda ko‘rsatish
                    </p>
                    <p className="text-[11px] text-[#9AA0A6]">
                      Bosh sahifa spotlight slaydiga chiqarish
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formState.isFeatured}
                    onClick={() =>
                      setFormState((prev) => ({
                        ...prev,
                        isFeatured: !prev.isFeatured,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                      formState.isFeatured ? 'bg-[#01875F]' : 'bg-[#3C4043]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                        formState.isFeatured ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {formError}
              </p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Real-Time Store Live Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-4">
          <div className="rounded-2xl bg-[#131314] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9AA0A6]">
                Jonli ko‘rinish (Live Preview)
              </h3>
              <span className="text-[11px] text-[#34D399] font-medium">
                {formState.category}
              </span>
            </div>

            {/* Store Light Detail Card Preview */}
            <div className="rounded-2xl bg-white text-[#202124] p-5 space-y-4 shadow-lg">
              <div className="flex items-start gap-4">
                <AppIcon
                  src={formState.iconUrl}
                  alt={previewTitle}
                  category={formState.category}
                  className="w-16 h-16 rounded-[18px] shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h4 className="text-lg font-semibold text-[#202124] leading-tight truncate">
                    {previewTitle}
                  </h4>
                  <p className="text-xs font-medium text-[#01875F]">
                    Waney &amp; Co
                  </p>
                  <p className="text-xs text-[#5F6368] truncate">
                    {previewPlatform} ·{' '}
                    <span className="font-mono-tabular">{previewVersion}</span>
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#5F6368] leading-relaxed line-clamp-2">
                {previewTagline}
              </p>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center justify-center h-9 px-6 rounded-lg bg-[#01875F] text-white text-xs font-medium">
                  {activeConfig.actionLabel}
                </span>

                <div className="flex items-center gap-1 text-xs text-[#5F6368]">
                  <Star className="w-3.5 h-3.5 fill-[#01875F] text-[#01875F]" />
                  <span className="font-medium text-[#202124] tabular-nums">
                    5.0
                  </span>
                  <span>· Bepul</span>
                </div>
              </div>

              {(formState.androidUrl?.trim() ||
                formState.windowsUrl?.trim() ||
                formState.macUrl?.trim()) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {formState.androidUrl?.trim() && (
                    <span className="px-2 py-0.5 rounded-md border border-[#E8EAED] bg-[#F8F9FA] text-[10px] font-medium text-[#5F6368]">
                      Android
                    </span>
                  )}
                  {formState.windowsUrl?.trim() && (
                    <span className="px-2 py-0.5 rounded-md border border-[#E8EAED] bg-[#F8F9FA] text-[10px] font-medium text-[#5F6368]">
                      Windows
                    </span>
                  )}
                  {formState.macUrl?.trim() && (
                    <span className="px-2 py-0.5 rounded-md border border-[#E8EAED] bg-[#F8F9FA] text-[10px] font-medium text-[#5F6368]">
                      macOS
                    </span>
                  )}
                  {formState.actionUrl?.trim() && (
                    <span className="px-2 py-0.5 rounded-md border border-[#E8EAED] bg-[#F8F9FA] text-[10px] font-medium text-[#5F6368]">
                      Web
                    </span>
                  )}
                </div>
              )}

              {/* Preview Screenshot Thumbnail */}
              <div className="pt-2 border-t border-[#F1F3F4]">
                <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#F8F9FA] border border-[#E8EAED]">
                  <img
                    src={previewHeroImg}
                    alt={`${previewTitle} preview`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Grid Card Mini Preview + Hero Spotlight Mini Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Google Play Row Card Mini Preview */}
              <div className="rounded-xl bg-white p-3.5 text-[#202124] space-y-2">
                <p className="text-[10px] font-medium uppercase tracking-wider text-[#5F6368]">
                  Katalog kartochkasi
                </p>
                <div className="flex items-center gap-3">
                  <AppIcon
                    src={formState.iconUrl}
                    alt={previewTitle}
                    category={formState.category}
                    className="w-11 h-11 rounded-[14px] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#202124] truncate">
                      {previewTitle}
                    </p>
                    <p className="text-[11px] text-[#5F6368]">Bepul</p>
                  </div>
                </div>
              </div>

              {/* Hero Spotlight Status Preview */}
              <div className="rounded-xl bg-[#121316] border border-white/[0.1] p-3.5 text-white space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9AA0A6]">
                  <span>Hero Banner</span>
                  {formState.isFeatured && (
                    <Sparkles className="w-3 h-3 text-[#34D399]" />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AppIcon
                      src={formState.iconUrl}
                      alt={previewTitle}
                      category={formState.category}
                      className="w-8 h-8 rounded-lg shrink-0"
                    />
                    <span className="text-xs font-medium truncate">
                      {previewTitle}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 ${
                      formState.isFeatured
                        ? 'bg-[#01875F] text-white'
                        : 'bg-[#1E1F20] text-[#747775]'
                    }`}
                  >
                    {formState.isFeatured
                      ? activeConfig.actionLabel
                      : 'O‘chiq'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
