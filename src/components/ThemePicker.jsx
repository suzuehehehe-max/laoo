import React, { useEffect, useRef, useState } from 'react';
import { Palette, Sun, Moon, BookOpen, Check } from 'lucide-react';

export const THEME_MODES = [
  { id: 'light', label: 'Sáng', Icon: Sun },
  { id: 'sepia', label: 'Vàng giấy', Icon: BookOpen },
  { id: 'dark', label: 'Tối', Icon: Moon },
];

export const ACCENT_COLORS = [
  { id: 'teal', label: 'Xanh ngọc', swatch: '#0d7a6f', swatchDark: '#22a396' },
  { id: 'blue', label: 'Xanh dương', swatch: '#2563eb', swatchDark: '#60a5fa' },
  { id: 'lavender', label: 'Tím pastel', swatch: '#7c5cbf', swatchDark: '#b79ced' },
  { id: 'peach', label: 'Hồng đào', swatch: '#d95d6e', swatchDark: '#f48c9a' },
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

  const currentAccent = ACCENT_COLORS.find((c) => c.id === accent) || ACCENT_COLORS[0];
  const activeSwatch = theme === 'dark' ? currentAccent.swatchDark : currentAccent.swatch;

  return (
    <div className="theme-picker-wrap" ref={wrapRef}>
      <button
        type="button"
        id="btn-theme-picker"
        className={`icon-btn theme-picker-trigger ${open ? 'active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Tùy chỉnh chế độ nền và tông màu riêng cho thiết bị này"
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
          aria-label="Tùy chỉnh giao diện"
        >
          <div className="theme-section">
            <span className="theme-section-label">Chế độ nền</span>
            <div className="theme-mode-grid">
              {THEME_MODES.map(({ id, label, Icon }) => {
                const isSelected = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    id={`theme-opt-${id}`}
                    className={`theme-mode-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => onChangeTheme(id)}
                    aria-pressed={isSelected}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="theme-section">
            <span className="theme-section-label">Tông màu chủ đạo</span>
            <div className="accent-swatch-grid">
              {ACCENT_COLORS.map((item) => {
                const isSelected = accent === item.id;
                const dotColor = theme === 'dark' ? item.swatchDark : item.swatch;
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
                          color={theme === 'dark' && item.id === 'mono' ? '#111619' : '#ffffff'}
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
