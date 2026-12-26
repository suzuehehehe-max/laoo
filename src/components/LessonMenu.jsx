import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  BookMarked,
  Bookmark,
  StickyNote,
  Check,
  FolderOpen,
} from 'lucide-react';
import { getQuizzesByCategory } from '../data';
import { getQuizSummaryStats } from '../utils/storage';

export default function LessonMenu({
  activeQuiz,
  activeLiveProgress,
  onSelectQuiz,
  backupVersion,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const grouped = getQuizzesByCategory();

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div className="lesson-menu-wrap" ref={containerRef} data-backup-v={backupVersion}>
      <button
        type="button"
        id="btn-lesson-menu"
        className={`lesson-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Chuyển đổi Môn học & Bài học"
      >
        <div className="brand-meta" style={{ textAlign: 'left' }}>
          <div className="lesson-trigger-title-row">
            <h1 className="brand-title">{activeQuiz.title}</h1>
            <ChevronDown size={16} className={`lesson-chevron ${open ? 'rotated' : ''}`} />
          </div>
          <span className="brand-subtitle">
            <span>Môn: {activeQuiz.category}</span>
            <span>·</span>
            <span>{activeQuiz.totalQuestions} câu hỏi</span>
          </span>
        </div>
      </button>

      {open && (
        <div className="lesson-dropdown" id="lesson-dropdown" role="menu">
          <div className="lesson-dropdown-header">
            <span className="lesson-dropdown-heading">
              <FolderOpen size={15} />
              Môn học &amp; Bài học
            </span>
            <span className="lesson-dropdown-count">
              {grouped.length} môn · {grouped.reduce((acc, g) => acc + g.lessons.length, 0)} bài
            </span>
          </div>

          <div className="lesson-groups">
            {grouped.map((group) => (
              <div key={group.category} className="lesson-group">
                <div className="lesson-category-label">
                  <span>{group.category}</span>
                  <span>{group.lessons.length} bài học</span>
                </div>

                <div className="lesson-items">
                  {group.lessons.map((lesson) => {
                    const isActive = lesson.id === activeQuiz.id;
                    const s = getQuizSummaryStats(
                      lesson,
                      isActive ? activeLiveProgress : null
                    );
                    const pct = Math.round((s.answered / Math.max(1, s.total)) * 100);

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        role="menuitem"
                        id={`lesson-item-${lesson.id}`}
                        className={`lesson-option ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          onSelectQuiz(lesson.id);
                          setOpen(false);
                        }}
                      >
                        <div className="lesson-option-top">
                          <span className="lesson-option-title">
                            <BookMarked size={15} />
                            <span>{lesson.title}</span>
                          </span>
                          {isActive && (
                            <span className="lesson-active-badge">
                              <Check size={13} /> Đang học
                            </span>
                          )}
                        </div>

                        <div className="lesson-option-meta">
                          <span>
                            Tiến độ: <strong>{s.answered}/{s.total}</strong> ({pct}%)
                          </span>
                          <span className="lesson-meta-chip bookmark">
                            <Bookmark size={12} /> {s.bookmarked} đã lưu
                          </span>
                          <span className="lesson-meta-chip note">
                            <StickyNote size={12} /> {s.noted} ghi chú
                          </span>
                        </div>

                        <div className="lesson-mini-bar" aria-hidden="true">
                          <div
                            className="lesson-mini-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="lesson-dropdown-footer">
            Thêm file JSON mới vào <code>src/data/index.js</code> để tự động hiện tại đây.
          </div>
        </div>
      )}
    </div>
  );
}
