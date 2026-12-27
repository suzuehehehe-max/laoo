import React, { useEffect, useRef, useState } from 'react';
import { Palette, Check, Sun, Moon } from 'lucide-react';
import { isDarkTheme } from '../utils/storage';

export const LIGHT_THEME_MODES = [
  { id: 'light', label: 'Trắng sáng', bg: '#f8fafc', border: '#cbd5e1' },
  { id: 'sepia', label: 'Vàng giấy', bg: '#f3ebd8', border: '#c9b892' },
  { id: 'matcha', label: 'Xanh matcha', bg: '#e9f2ec', border: '#b0ceb9' },
  { id: 'sky', label: 'Sương mai', bg: '#eaf2fa', border: '#acc7e4' },
  { id: 'lavender', label: 'Oải hương', bg: '#f1ecf9', border: '#bfb0e2' },
  { id: 'blush', label: 'Hồng phấn', bg: '#f9edf1', border: '#d7b2c0' },
  { id: 'paper', label: 'Xám giấy', bg: '#e8ecef', border: '#b2bcc7' },
];

export const DARK_THEME_MODES = [
  { id: 'dark', label: 'Tối than', bg: '#14171c', border: '#434c5e' },
  { id: 'midnight', label: 'Xanh đêm', bg: '#111827', border: '#415478' },
  { id: 'forest', label: 'Rừng đêm', bg: '#121c18', border: '#3f5e52' },
];

export const ACCENT_COLORS = [
  { id: 'teal', label: 'Xanh ngọc', swatch: '#0d7a6f', swatchDark: '#22a396' },
  { id: 'blue', label: 'Xanh dương', swatch: '#2563eb', swatchDark: '#60a5fa' },
  { id: 'lavender', label: 'Tím pastel', swatch: '#7c5cbf', swatchDark: '#b79ced' },
  { id: 'peach', label: 'Hồng đào', swatch: '#d45265', swatchDark: '#f48c9a' },
  { id: 'amber', label: 'Cam ấm', swatch: '#c95b16', swatchDark: '#f59449' },
  { id: 'mono', label: 'Đen tối giản', swatch: '#1e242b', swatchDark: '#e5e7eb' },
];

export default function ThemePicker({ theme, accent, onChangeTheme, onChangeAccent }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const darkActive = isDarkTheme(theme);
  const currentAccent = ACCENT_COLORS.find((c) => c.id === accent) || ACCENT_COLORS[0];
  const activeSwatch = darkActive ? currentAccent.swatchDark : currentAccent.swatch;

  const renderBgOption = (item, isDarkItem) => {
    const isSelected = theme === item.id;
    return (
      <button
        key={item.id}
        type="button"
        id={`theme-opt-${item.id}`}
        className={`theme-swatch-btn ${isSelected ? 'active' : ''}`}
        onClick={() => onChangeTheme(item.id)}
        aria-pressed={isSelected}
      >
        <span
          className="theme-bg-dot"
          style={{
            backgroundColor: item.bg,
            borderColor: item.border,
          }}
          aria-hidden="true"
        >
          {isSelected && (
            <Check
              size={10}
              strokeWidth={3}
              color={isDarkItem ? '#e6eaf0' : '#0f172a'}
            />
          )}
        </span>
        <span className="theme-swatch-name">{item.label}</span>
      </button>
    );
  };

  return (
    <div className="theme-picker-wrap" ref={wrapRef}>
      <button
        type="button"
        id="btn-theme-picker"
        className={`icon-btn theme-picker-trigger ${open ? 'active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Tùy chỉnh 10 màu nền dịu mắt và 6 tông màu chủ đạo riêng cho thiết bị này"
      >
        <Palette size={15} />
        <span
          className="theme-trigger-dot"
          style={{ backgroundColor: activeSwatch }}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="theme-popover"
          id="theme-picker-popover"
          role="dialog"
          aria-label="Tùy chỉnh màu giao diện"
        >
          <div className="theme-section">
            <span className="theme-section-label">Màu nền (10 tông dịu mắt)</span>

            <div className="theme-subgroup-title">
              <Sun size={12} />
              <span>Dịu mắt (Sáng)</span>
            </div>
            <div className="theme-swatch-grid">
              {LIGHT_THEME_MODES.map((item) => renderBgOption(item, false))}
            </div>

            <div className="theme-subgroup-title" style={{ marginTop: '0.62rem' }}>
              <Moon size={12} />
              <span>Ban đêm (Tối)</span>
            </div>
            <div className="theme-swatch-grid">
              {DARK_THEME_MODES.map((item) => renderBgOption(item, true))}
            </div>
          </div>

          <div className="theme-section">
            <span className="theme-section-label">Tông màu chủ đạo</span>
            <div className="accent-swatch-grid">
              {ACCENT_COLORS.map((item) => {
                const isSelected = accent === item.id;
                const dotColor = darkActive ? item.swatchDark : item.swatch;
                return (
                  <button
                    key={item.id}
                    type="button"
                    id={`accent-opt-${item.id}`}
                    className={`accent-swatch-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => onChangeAccent(item.id)}
                    aria-pressed={isSelected}
                  >
                    <span
                      className="accent-swatch-circle"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    >
                      {isSelected && (
                        <Check
                          size={11}
                          strokeWidth={3}
                          color={darkActive && item.id === 'mono' ? '#14171c' : '#ffffff'}
                        />
                      )}
                    </span>
                    <span className="accent-swatch-name">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="theme-popover-footer">
            Lưu riêng trên thiết bị này (không đồng bộ cloud). Màu Đúng/Sai luôn giữ nguyên.
          </div>
        </div>
      )}
    </div>
  );
}
