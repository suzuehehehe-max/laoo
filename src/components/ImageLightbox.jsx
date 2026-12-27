import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

export default function ImageLightbox({ lightbox, onClose, onChangeIndex }) {
  const [zoomed, setZoomed] = useState(false);

  const images = lightbox?.images || [];
  const index = lightbox?.index ?? 0;
  const altBase = lightbox?.altBase || 'Hình minh họa câu hỏi';
  const isOpen = Boolean(lightbox && images.length > 0);
  const currentSrc = isOpen ? images[index] || images[0] : '';
  const hasMultiple = images.length > 1;

  useEffect(() => {
    setZoomed(false);
  }, [currentSrc, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (hasMultiple && e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        onChangeIndex((index - 1 + images.length) % images.length);
      } else if (hasMultiple && e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        onChangeIndex((index + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, hasMultiple, index, images.length, onClose, onChangeIndex]);

  if (!isOpen) return null;

  const altText = hasMultiple
    ? `${altBase} (${index + 1}/${images.length})`
    : altBase;

  return createPortal(
    <div
      id="image-lightbox-backdrop"
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={altText}
      onClick={onClose}
    >
      <div className="lightbox-toolbar" onClick={(e) => e.stopPropagation()}>
        <span className="lightbox-caption">
          {altText}
          <span className="lightbox-esc-hint"> · Nhấn ESC hoặc bấm ra ngoài để đóng</span>
        </span>
        <div className="lightbox-toolbar-actions">
          <button
            type="button"
            id="btn-lightbox-zoom-toggle"
            className="lightbox-icon-btn"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Thu nhỏ vừa màn hình' : 'Phóng to chi tiết (1.75x)'}
            aria-label={zoomed ? 'Thu nhỏ vừa màn hình' : 'Phóng to chi tiết'}
          >
            {zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
          </button>
          <button
            type="button"
            id="btn-lightbox-close"
            className="lightbox-icon-btn lightbox-close-btn"
            onClick={onClose}
            title="Đóng (ESC)"
            aria-label="Đóng cửa sổ phóng to"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {hasMultiple && (
        <button
          type="button"
          className="lightbox-nav-btn lightbox-nav-prev"
          onClick={(e) => {
            e.stopPropagation();
            onChangeIndex((index - 1 + images.length) % images.length);
          }}
          aria-label="Ảnh trước"
          title="Ảnh trước (←)"
        >
          <ChevronLeft size={24} />
        </button>
      )}

      <div
        className={`lightbox-stage ${zoomed ? 'is-zoomed' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lightbox-image-surface">
          <img
            src={currentSrc}
            alt={altText}
            className={`lightbox-image ${zoomed ? 'is-zoomed' : ''}`}
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Bấm để thu vừa khung' : 'Bấm để phóng to thêm'}
          />
        </div>
      </div>

      {hasMultiple && (
        <button
          type="button"
          className="lightbox-nav-btn lightbox-nav-next"
          onClick={(e) => {
            e.stopPropagation();
            onChangeIndex((index + 1) % images.length);
          }}
          aria-label="Ảnh tiếp theo"
          title="Ảnh tiếp theo (→)"
        >
          <ChevronRight size={24} />
        </button>
      )}
    </div>,
    document.body
  );
}
