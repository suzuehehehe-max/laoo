import React from 'react';
import { ZoomIn } from 'lucide-react';

/**
 * Normalize optional `image` (string) and/or `images` (string[]) fields
 * from a question object into a deduplicated array of image URLs.
 */
export function getQuestionImages(question) {
  if (!question) return [];
  const list = [];

  if (typeof question.image === 'string' && question.image.trim()) {
    list.push(question.image.trim());
  }

  if (Array.isArray(question.images)) {
    for (const item of question.images) {
      if (typeof item === 'string' && item.trim() && !list.includes(item.trim())) {
        list.push(item.trim());
      }
    }
  }

  return list;
}

export default function QuestionImages({
  question,
  onOpenLightbox,
  compact = false,
}) {
  const images = getQuestionImages(question);
  if (images.length === 0) return null;

  const isMulti = images.length > 1;
  const altBase = `Hình minh họa câu ${question.id}`;

  return (
    <div
      className={`question-images-block ${isMulti ? 'is-multi' : 'is-single'} ${
        compact ? 'is-compact' : ''
      }`}
    >
      <div className={`question-images-grid ${isMulti ? 'multi-grid' : 'single-grid'}`}>
        {images.map((src, idx) => {
          const alt = isMulti ? `${altBase} (${idx + 1}/${images.length})` : altBase;
          return (
            <button
              key={`${question.id}-img-${idx}`}
              type="button"
              className="question-image-trigger"
              onClick={() =>
                onOpenLightbox &&
                onOpenLightbox({
                  images,
                  index: idx,
                  altBase,
                })
              }
              aria-label={`${alt} — Bấm để phóng to`}
              title="Bấm vào ảnh để phóng to"
            >
              <div className="question-image-frame">
                <img
                  src={src}
                  alt={alt}
                  className="question-image-img"
                  loading="lazy"
                  decoding="async"
                />
                <span className="question-image-zoom-badge" aria-hidden="true">
                  <ZoomIn size={14} />
                </span>
              </div>
              <span className="question-image-hint">
                <ZoomIn size={12} aria-hidden="true" />
                <span>
                  {isMulti
                    ? `Hình ${idx + 1}/${images.length} · Bấm vào ảnh để phóng to`
                    : 'Bấm vào ảnh để phóng to'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
