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
      className="pt-8 border-t border-[#E8EAED] space-y-8 max-w-3xl"
    >
      {/* Header */}
      <h2
        id="ratings-reviews-heading"
        className="text-lg sm:text-xl font-semibold text-[#202124]"
      >
        {t.ratingsAndReviews}
      </h2>

      {/* Rating Summary & 5-to-1 Star Progress Bars */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-8 sm:gap-12">
        {/* Left Average Score */}
        <div className="shrink-0 space-y-1.5">
          <div className="text-5xl font-semibold text-[#202124] tracking-tight tabular-nums">
            {summary.totalCount > 0 ? summary.average.toFixed(1) : '0.0'}
          </div>
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {CLICKABLE_STARS.map((star) => {
              const filled = summary.totalCount > 0 && star <= Math.round(summary.average);
              return (
                <Star
                  key={star}
                  className={`w-4 h-4 ${
                    filled
                      ? 'fill-[#01875F] text-[#01875F]'
                      : 'fill-[#E8EAED] text-[#E8EAED]'
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs text-[#5F6368] tabular-nums">
            {summary.totalCount > 0
              ? t.reviewsCountLabel(summary.totalCount)
              : t.noRatingsYet}
          </p>
        </div>

        {/* Right 5-to-1 Distribution Bars */}
        <div className="flex-1 space-y-2 max-w-md">
          {STAR_LEVELS.map((level) => {
            const count = summary.distribution[level];
            const pct =
              summary.totalCount > 0
                ? Math.round((count / summary.totalCount) * 100)
                : 0;
            return (
              <div key={level} className="flex items-center gap-3 text-xs">
                <span className="w-4 text-right font-mono-tabular text-[#5F6368] shrink-0">
                  {level}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-[#F1F3F4] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#01875F] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Rate & Write a Review Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#202124]">
              {t.rateThisApp}
            </h3>
            <p className="text-xs text-[#5F6368]">{t.selectStarsHint}</p>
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
                  className="p-1.5 rounded-lg hover:bg-white transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F]"
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      isHighlighted
                        ? 'fill-[#01875F] text-[#01875F]'
                        : 'fill-transparent text-[#80868B]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="review-author-name"
              className="block text-xs font-medium text-[#202124] mb-1"
            >
              {t.nameLabel}
            </label>
            <input
              id="review-author-name"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full h-10 rounded-lg bg-white border border-[#DADCE0] px-3.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
            />
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="block text-xs font-medium text-[#202124] mb-1"
            >
              {t.commentLabel}
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.commentPlaceholder}
              className="w-full rounded-lg bg-white border border-[#DADCE0] p-3 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:border-[#01875F]"
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="inline-flex items-center justify-center h-10 px-6 rounded-lg bg-[#01875F] hover:bg-[#017553] text-sm font-medium text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] focus-visible:ring-offset-2"
          >
            {t.submitReview}
          </button>

          {submittedNotice && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#01875F]"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{t.reviewSubmittedToast}</span>
            </span>
          )}
        </div>
      </form>

      {/* Submitted Reviews List */}
      <div className="space-y-6">
        {reviews.length === 0 ? (
          <p className="text-sm text-[#5F6368]">{t.noReviewsYet}</p>
        ) : (
          <ul className="divide-y divide-[#E8EAED]">
            {reviews.map((review) => {
              const formattedDate = (() => {
                try {
                  return dateFormatter.format(new Date(review.createdAt));
                } catch {
                  return '';
                }
              })();

              return (
                <li key={review.id} className="py-5 first:pt-0 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F5E9] text-xs font-semibold text-[#01875F]"
                    >
                      {getInitials(review.authorName)}
                    </div>
                    <span className="text-sm font-medium text-[#202124]">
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
                              ? 'fill-[#01875F] text-[#01875F]'
                              : 'fill-[#E8EAED] text-[#E8EAED]'
                          }`}
                        />
                      ))}
                    </div>
                    {formattedDate && (
                      <span className="text-xs text-[#5F6368] tabular-nums">
                        {formattedDate}
                      </span>
                    )}
                  </div>

                  {review.comment && (
                    <p className="text-sm text-[#5F6368] leading-relaxed">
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
