import React, { useMemo, useState } from 'react';
import { Check, Star } from 'lucide-react';
import type { ProductReview, RatingSummary, ReviewInput } from '../types/product';
import type { Translations } from '../i18n/translations';

interface RatingsAndReviewsSectionProps {
  productId: string;
  reviews: ProductReview[];
  summary: RatingSummary;
  t: Translations;
  onSubmitReview: (input: ReviewInput) => void;
}

const STAR_LEVELS: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];
const CLICKABLE_STARS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const RatingsAndReviewsSection: React.FC<RatingsAndReviewsSectionProps> = ({
  productId,
  reviews,
  summary,
  t,
  onSubmitReview,
}) => {
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState('');
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(t.dateLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  }, [t.dateLocale]);

  const activeStarDisplay = hoveredRating || selectedRating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRating < 1 || selectedRating > 5) {
      setErrorMsg(t.ratingRequiredError);
      return;
    }

    onSubmitReview({
      productId,
      authorName: authorName.trim() || t.anonymousUser,
      rating: selectedRating as 1 | 2 | 3 | 4 | 5,
      comment: comment.trim(),
    });

    setSelectedRating(0);
    setHoveredRating(0);
    setAuthorName('');
    setComment('');
    setErrorMsg('');
    setSubmittedNotice(true);
    window.setTimeout(() => setSubmittedNotice(false), 3000);
  };

  return (
    <section
      aria-labelledby="ratings-reviews-heading"
      className="pt-8 border-t border-[#E2DDD2] space-y-8"
    >
      <h2
        id="ratings-reviews-heading"
        className="font-display text-lg sm:text-xl font-semibold text-[#1C1917]"
      >
        {t.ratingsAndReviews}
      </h2>

      {/* Rating Summary & 5-to-1 Bars */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-8 sm:gap-12">
        <div className="shrink-0 space-y-1.5">
          <div className="font-display text-5xl font-bold text-[#1C1917] tracking-tight tabular-nums">
            {summary.totalCount > 0 ? summary.average.toFixed(1) : '0.0'}
          </div>
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {CLICKABLE_STARS.map((star) => {
              const filled =
                summary.totalCount > 0 && star <= Math.round(summary.average);
              return (
                <Star
                  key={star}
                  className={`w-4 h-4 ${
                    filled
                      ? 'fill-[#C25934] text-[#C25934]'
                      : 'fill-[#E2DDD2] text-[#D3CBBD]'
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs text-[#78716C] tabular-nums">
            {summary.totalCount > 0
              ? t.reviewsCountLabel(summary.totalCount)
              : t.noRatingsYet}
          </p>
        </div>

        <div className="flex-1 space-y-2 max-w-md">
          {STAR_LEVELS.map((level) => {
            const count = summary.distribution[level];
            const pct =
              summary.totalCount > 0
                ? Math.round((count / summary.totalCount) * 100)
                : 0;
            return (
              <div key={level} className="flex items-center gap-3 text-xs">
                <span className="w-4 text-right font-mono-tabular text-[#78716C] shrink-0">
                  {level}
                </span>
                <div className="flex-1 h-2 rounded-full bg-[#EFEBE2] border border-[#E2DDD2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C25934] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review Composer Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E2DDD2] bg-[#F4F1EA] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#1C1917]">
              {t.rateThisApp}
            </h3>
            <p className="text-xs text-[#78716C]">{t.selectStarsHint}</p>
          </div>

          <div
            role="radiogroup"
            aria-label={t.rateThisApp}
            className="inline-flex items-center gap-1"
            onMouseLeave={() => setHoveredRating(0)}
          >
            {CLICKABLE_STARS.map((star) => {
              const isHighlighted = star <= activeStarDisplay;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={selectedRating === star}
                  aria-label={`${star} / 5`}
                  onMouseEnter={() => setHoveredRating(star)}
                  onClick={() => {
                    setSelectedRating(star);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="p-1.5 rounded-lg hover:bg-[#EFEBE2] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C25934]/40"
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      isHighlighted
                        ? 'fill-[#C25934] text-[#C25934]'
                        : 'fill-transparent text-[#B8B0A4]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="review-author-name"
              className="block text-xs font-medium text-[#1C1917] mb-1.5"
            >
              {t.nameLabel}
            </label>
            <input
              id="review-author-name"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full h-10 rounded-xl bg-[#FBF9F5] border border-[#E2DDD2] px-3.5 text-sm text-[#1C1917] placeholder:text-[#9C948C] focus:outline-none focus:border-[#1B3B2B] focus:ring-2 focus:ring-[#1B3B2B]/15"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="review-comment"
              className="block text-xs font-medium text-[#1C1917] mb-1.5"
            >
              {t.commentLabel}
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.commentPlaceholder}
              className="w-full rounded-xl bg-[#FBF9F5] border border-[#E2DDD2] p-3 text-sm text-[#1C1917] placeholder:text-[#9C948C] focus:outline-none focus:border-[#1B3B2B] focus:ring-2 focus:ring-[#1B3B2B]/15"
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-[#B42318]">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="spatial-cta-primary inline-flex items-center justify-center h-10 px-6 rounded-xl text-sm font-semibold text-[#FBF9F5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B2B]/40"
          >
            {t.submitReview}
          </button>

          {submittedNotice && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3B2B]"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{t.reviewSubmittedToast}</span>
            </span>
          )}
        </div>
      </form>

      {/* Submitted Reviews */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="text-sm text-[#78716C]">{t.noReviewsYet}</p>
        ) : (
          <ul className="divide-y divide-[#E2DDD2]">
            {reviews.map((review) => {
              const formattedDate = (() => {
                try {
                  return dateFormatter.format(new Date(review.createdAt));
                } catch {
                  return '';
                }
              })();

              return (
                <li key={review.id} className="py-4 first:pt-0 space-y-2">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E8CFC5] bg-[#F5EBE6] text-xs font-semibold text-[#C25934]"
                    >
                      {getInitials(review.authorName)}
                    </div>
                    <span className="text-sm font-medium text-[#1C1917]">
                      {review.authorName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${review.rating} / 5`}
                    >
                      {CLICKABLE_STARS.map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= review.rating
                              ? 'fill-[#C25934] text-[#C25934]'
                              : 'fill-[#E2DDD2] text-[#D3CBBD]'
                          }`}
                        />
                      ))}
                    </div>
                    {formattedDate && (
                      <span className="text-xs text-[#78716C] tabular-nums">
                        {formattedDate}
                      </span>
                    )}
                  </div>

                  {review.comment && (
                    <p className="text-sm text-[#78716C] leading-relaxed">
                      {review.comment}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
