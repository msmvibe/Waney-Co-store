import type { ProductReview, RatingSummary, ReviewInput } from '../types/product';

const REVIEWS_STORAGE_KEY = 'waney_store_reviews_v1';

export const INITIAL_DEMO_REVIEWS: ProductReview[] = [
  {
    id: 'rev-1',
    productId: 'prod-focusring-mobile',
    authorName: 'Azizbek Karimov',
    rating: 5,
    comment:
      'Juda toza va chalg‘itmaydigan dizayn. Kunlik fokus intervallarini ushlab turishda har kuni ishlataman.',
    createdAt: '2026-12-03T10:15:00.000Z',
  },
  {
    id: 'rev-2',
    productId: 'prod-focusring-mobile',
    authorName: 'Madina Rahimova',
    rating: 5,
    comment:
      'Oflayn ishlashi va tebranish signallari juda qulay. Hech qanday ortiqcha reklama yo‘q.',
    createdAt: '2026-12-01T14:40:00.000Z',
  },
  {
    id: 'rev-3',
    productId: 'prod-focusring-mobile',
    authorName: 'Sardor Alimov',
    rating: 4,
    comment: 'Silliq ishlaydi, vidjetlari ham chiroyli chiqqan.',
    createdAt: '2026-11-27T09:20:00.000Z',
  },
  {
    id: 'rev-4',
    productId: 'prod-framedesk-pc',
    authorName: 'Jasur Toshmatov',
    rating: 5,
    comment:
      'MacBook’da oynalarni klaviatura bilan joylashtirishni ancha tezlashtirdi.',
    createdAt: '2026-11-25T16:10:00.000Z',
  },
  {
    id: 'rev-5',
    productId: 'prod-monolith-game',
    authorName: 'Dilshod Ergashev',
    rating: 5,
    comment:
      'Minimalist ovoz va boshqotirmalar darajasi juda maroqli. 40-bosqichgacha keldim.',
    createdAt: '2026-12-04T19:05:00.000Z',
  },
  {
    id: 'rev-6',
    productId: 'prod-aether-web',
    authorName: 'Kamola Yusupova',
    rating: 5,
    comment:
      'Hujjatlar ichida qidiruv juda tez ishlaydi, jamoamiz uchun ayni muddao bo‘ldi.',
    createdAt: '2026-12-02T11:30:00.000Z',
  },
  {
    id: 'rev-7',
    productId: 'prod-pulserelay-bot',
    authorName: 'Bekzod Mirzayev',
    rating: 5,
    comment:
      'GitHub va server xabarnomalarini Telegram guruhga bir soniyada uzatib turibdi.',
    createdAt: '2026-11-29T08:50:00.000Z',
  },
];

/**
 * ReviewRepository interface — structured for localStorage persistence
 * and drop-in Supabase table (`reviews`) migration.
 */
export interface ReviewRepository {
  listAllReviews(): ProductReview[];
  listReviewsForProduct(productId: string): ProductReview[];
  addReview(input: ReviewInput): ProductReview[];
  deleteReview(reviewId: string): ProductReview[];
  deleteReviewsForProduct(productId: string): ProductReview[];
}

function readReviewsFromStorage(): ProductReview[] {
  if (typeof window === 'undefined') return INITIAL_DEMO_REVIEWS;
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        REVIEWS_STORAGE_KEY,
        JSON.stringify(INITIAL_DEMO_REVIEWS)
      );
      return INITIAL_DEMO_REVIEWS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_DEMO_REVIEWS;
    return parsed as ProductReview[];
  } catch {
    return INITIAL_DEMO_REVIEWS;
  }
}

function writeReviewsToStorage(reviews: ProductReview[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const localReviewRepository: ReviewRepository = {
  listAllReviews(): ProductReview[] {
    return readReviewsFromStorage();
  },

  listReviewsForProduct(productId: string): ProductReview[] {
    return readReviewsFromStorage().filter((r) => r.productId === productId);
  },

  addReview(input: ReviewInput): ProductReview[] {
    const current = readReviewsFromStorage();
    const newReview: ProductReview = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: input.productId,
      authorName: input.authorName,
      rating: input.rating,
      comment: input.comment,
      createdAt: new Date().toISOString(),
    };
    const next = [newReview, ...current];
    writeReviewsToStorage(next);
    return next;
  },

  deleteReview(reviewId: string): ProductReview[] {
    const current = readReviewsFromStorage();
    const next = current.filter((r) => r.id !== reviewId);
    writeReviewsToStorage(next);
    return next;
  },

  deleteReviewsForProduct(productId: string): ProductReview[] {
    const current = readReviewsFromStorage();
    const next = current.filter((r) => r.productId !== productId);
    writeReviewsToStorage(next);
    return next;
  },
};

export function computeRatingSummary(reviews: ProductReview[]): RatingSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (reviews.length === 0) {
    return { average: 0, totalCount: 0, distribution };
  }

  let sum = 0;
  for (const rev of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(rev.rating))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    distribution[clamped] += 1;
    sum += clamped;
  }

  return {
    average: Number((sum / reviews.length).toFixed(1)),
    totalCount: reviews.length,
    distribution,
  };
}
