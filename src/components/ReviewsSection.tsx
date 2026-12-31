"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Star } from "lucide-react";
import { CUSTOMER_REVIEWS, type ReviewCategory } from "@/lib/reviews";

export function ReviewsSection() {
  const [filter, setFilter] = useState<"all" | ReviewCategory>("all");
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? CUSTOMER_REVIEWS
        : CUSTOMER_REVIEWS.filter((r) => r.category === filter),
    [filter]
  );

  const visible = showAll ? filtered : filtered.slice(0, 6);

  const avgRating = useMemo(() => {
    const sum = CUSTOMER_REVIEWS.reduce((acc, r) => acc + r.rating, 0);
    return (sum / CUSTOMER_REVIEWS.length).toFixed(1);
  }, []);

  const fiveStarPct = useMemo(() => {
    const count = CUSTOMER_REVIEWS.filter((r) => r.rating === 5).length;
    return Math.round((count / CUSTOMER_REVIEWS.length) * 100);
  }, []);

  const fourStarPct = 100 - fiveStarPct;

  return (
    <section
      className="kp-reviews-section"
      aria-label="Customer Reviews across Pakistan"
    >
      <div className="kp-reviews-head">
        <div>
          <div className="kp-stage-eyebrow-label">
            Trusted Across Pakistan · Verified Style Feedback
          </div>
          <h2 className="kp-reviews-title">What Our Customers Say</h2>
        </div>

        {/* Trustpilot / Judge.me-style Rating Summary Badge */}
        <div className="kp-reviews-summary">
          <div className="kp-reviews-score-col">
            <span className="kp-reviews-score">{avgRating}</span>
            <div className="kp-reviews-stars" aria-label={`${avgRating} out of 5 stars`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span className="kp-tp-star" key={i} aria-hidden="true">
                  <Star size={12} fill="currentColor" strokeWidth={0} />
                </span>
              ))}
            </div>
            <span className="kp-reviews-count">
              Based on {CUSTOMER_REVIEWS.length} reviews
            </span>
          </div>

          <div className="kp-reviews-bars" aria-hidden="true">
            <div className="kp-reviews-bar-row">
              <span>5★</span>
              <div className="kp-reviews-bar-track">
                <div
                  className="kp-reviews-bar-fill"
                  style={{ width: `${fiveStarPct}%` }}
                />
              </div>
              <span>{fiveStarPct}%</span>
            </div>
            <div className="kp-reviews-bar-row">
              <span>4★</span>
              <div className="kp-reviews-bar-track">
                <div
                  className="kp-reviews-bar-fill"
                  style={{ width: `${fourStarPct}%` }}
                />
              </div>
              <span>{fourStarPct}%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="kp-reviews-filters" role="tablist" aria-label="Filter reviews">
        <button
          type="button"
          role="tab"
          aria-selected={filter === "all"}
          className={`kp-reviews-pill ${filter === "all" ? "is-active" : ""}`}
          onClick={() => {
            setFilter("all");
            setShowAll(false);
          }}
        >
          All Reviews ({CUSTOMER_REVIEWS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "thermal"}
          className={`kp-reviews-pill ${filter === "thermal" ? "is-active" : ""}`}
          onClick={() => {
            setFilter("thermal");
            setShowAll(true);
          }}
        >
          Thermal Henleys
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "irish"}
          className={`kp-reviews-pill ${filter === "irish" ? "is-active" : ""}`}
          onClick={() => {
            setFilter("irish");
            setShowAll(true);
          }}
        >
          Irish Fabric Shirts
        </button>
      </div>

      <div className="kp-reviews-grid">
        {visible.map((review) => (
          <article className="kp-review-card" key={review.id}>
            <div className="kp-review-top">
              <div className="kp-reviews-stars" aria-label={`${review.rating} stars`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`kp-tp-star ${i >= review.rating ? "is-muted" : ""}`}
                    aria-hidden="true"
                  >
                    <Star size={11} fill="currentColor" strokeWidth={0} />
                  </span>
                ))}
              </div>
              <span className="kp-review-date">{review.date}</span>
            </div>

            <h3 className="kp-review-title">{review.title}</h3>
            <p className="kp-review-body">{review.body}</p>

            <div className="kp-review-meta">
              <div className="kp-review-author">
                <strong>{review.name}</strong>
                <span>{review.city}</span>
              </div>
              {review.verified && (
                <span className="kp-review-verified">
                  <CheckCircle2 size={12} />
                  Verified
                </span>
              )}
            </div>
            <div className="kp-review-variant">
              {review.productLabel} · {review.variant}
            </div>
          </article>
        ))}
      </div>

      {filtered.length > 6 && (
        <div className="kp-reviews-more">
          <button
            type="button"
            className="kp-btn-compact"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? "Show fewer reviews"
              : `Read all ${filtered.length} customer reviews`}
          </button>
        </div>
      )}
    </section>
  );
}
