export type ProductCategory =
  | 'Mobile Apps'
  | 'PC Apps'
  | 'Games'
  | 'Websites'
  | 'Telegram Bots';

export type NavTab = 'All' | ProductCategory;

export type BottomTab = 'all' | 'official' | 'search' | 'community' | 'profile';

export type ProductSource = 'official' | 'community';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export interface StoreDeveloper {
  id: string;
  telegramId: string;
  fullName: string;
  studioName: string;
  telegramUsername: string;
  phoneNumber: string;
  bio: string;
  status: ModerationStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface DeveloperRegistrationInput {
  telegramId: string;
  fullName: string;
  studioName: string;
  telegramUsername: string;
  phoneNumber: string;
  bio: string;
}

export const ORDERED_CATEGORIES: ProductCategory[] = [
  'Mobile Apps',
  'PC Apps',
  'Games',
  'Websites',
  'Telegram Bots',
];

export interface StoreProduct {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  platform: string;
  version: string;
  iconUrl: string;
  previewUrl?: string;
  screenshotUrl?: string;
  screenshots?: string[];
  accentTint?: string;
  actionUrl: string;
  androidUrl?: string;
  windowsUrl?: string;
  macUrl?: string;
  features: string[];
  requirements: string;
  isFeatured: boolean;
  downloadsCount?: number;
  source?: ProductSource;
  authorName?: string;
  authorTelegram?: string;
  developerTelegramId?: string;
  status?: ModerationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  title: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  platform: string;
  version: string;
  iconUrl: string;
  previewUrl?: string;
  screenshotUrl?: string;
  screenshots?: string[];
  accentTint?: string;
  actionUrl: string;
  androidUrl?: string;
  windowsUrl?: string;
  macUrl?: string;
  features: string[];
  requirements: string;
  isFeatured: boolean;
  source?: ProductSource;
  authorName?: string;
  authorTelegram?: string;
  developerTelegramId?: string;
  status?: ModerationStatus;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}

export interface ReviewInput {
  productId: string;
  authorName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
}

export interface RatingSummary {
  average: number;
  totalCount: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export const CATEGORY_CONFIG: Record<
  ProductCategory,
  {
    title: string;
    shortLabel: string;
    actionLabel: 'Install' | 'Open';
    defaultPlatform: string;
  }
> = {
  'Mobile Apps': {
    title: 'Mobile Apps',
    shortLabel: 'Mobile App',
    actionLabel: 'Install',
    defaultPlatform: 'Android / iOS',
  },
  'PC Apps': {
    title: 'PC Apps',
    shortLabel: 'PC App',
    actionLabel: 'Install',
    defaultPlatform: 'Windows / Mac',
  },
  Games: {
    title: 'Games',
    shortLabel: 'Game',
    actionLabel: 'Install',
    defaultPlatform: 'Windows / Mac',
  },
  Websites: {
    title: 'Websites',
    shortLabel: 'Website',
    actionLabel: 'Open',
    defaultPlatform: 'Web',
  },
  'Telegram Bots': {
    title: 'Telegram Bots',
    shortLabel: 'Telegram Bot',
    actionLabel: 'Open',
    defaultPlatform: 'Telegram',
  },
};
