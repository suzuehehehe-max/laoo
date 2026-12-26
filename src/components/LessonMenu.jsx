import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  BookMarked,
  Bookmark,
  StickyNote,
  Check,
  FolderOpen,
  Search,
  X,
} from 'lucide-react';
import { getQuizzesByCategory } from '../data';
import { getQuizSummaryStats } from '../utils/storage';

function normalizeSearch(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export default function LessonMenu({
  activeQuiz,
  activeLiveProgress,
  onSelectQuiz,
  backupVersion,
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(() => ({
    [activeQuiz?.category || 'Chung']: true,
  }));

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const grouped = useMemo(() => getQuizzesByCategory(), []);

  // Ensure the active lesson's subject category is expanded whenever activeQuiz changes
  useEffect(() => {
    if (activeQuiz?.category) {
      setExpandedCategories((prev) => ({
        ...prev,
        [activeQuiz.category]: true,
      }));
    }
  }, [activeQuiz?.category]);

  // Focus search input when menu opens; reset query when closed
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 30);
      return () => clearTimeout(timer);
    }
    setSearchQuery('');
    return undefined;
  }, [open]);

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

  const normalizedQuery = normalizeSearch(searchQuery.trim());
  const isSearching = normalizedQuery.length > 0;

  const filteredGroups = useMemo(() => {
    if (!isSearching) return grouped;
    return grouped
      .map((group) => {
        const catMatch = normalizeSearch(group.category).includes(normalizedQuery);
        const matchedLessons = catMatch
          ? group.lessons
          : group.lessons.filter((lesson) =>
              normalizeSearch(lesson.title).includes(normalizedQuery)
            );
        return {
          category: group.category,
          lessons: matchedLessons,
          totalInCategory: group.lessons.length,
        };
      })
      .filter((group) => group.lessons.length > 0);
  }, [grouped, isSearching, normalizedQuery]);

  const toggleCategory = (category) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const totalLessons = grouped.reduce((acc, g) => acc + g.lessons.length, 0);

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
              {grouped.length} môn · {totalLessons} bài
            </span>
          </div>

          <div className="lesson-search-wrap">
            <Search size={14} className="lesson-search-icon" />
            <input
              ref={searchInputRef}
              id="lesson-menu-search"
              type="text"
              className="lesson-search-input"
              placeholder="Tìm tên bài học (hỗ trợ không dấu)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                id="btn-clear-lesson-search"
                className="lesson-search-clear"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="lesson-groups">
            {filteredGroups.length === 0 ? (
              <div className="lesson-empty-search">
                Không tìm thấy bài học phù hợp với &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredGroups.map((group) => {
                const isExpanded = isSearching || Boolean(expandedCategories[group.category]);
                const slugCat = normalizeSearch(group.category).replace(/\s+/g, '-');

                return (
                  <div key={group.category} className="lesson-group">
                    <button
                      type="button"
                      id={`lesson-cat-${slugCat}`}
                      className={`lesson-category-toggle ${isExpanded ? 'expanded' : ''}`}
                      onClick={() => toggleCategory(group.category)}
                      aria-expanded={isExpanded}
                    >
                      <span className="lesson-category-left">
                        {isExpanded ? (
                          <ChevronDown size={14} />
                        ) : (
                          <ChevronRight size={14} />
                        )}
                        <span className="lesson-category-name">{group.category}</span>
                      </span>
                      <span className="lesson-category-count">
                        {group.lessons.length} bài
                      </span>
                    </button>

                    {isExpanded && (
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
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="lesson-dropdown-footer">
            Thêm file JSON mới vào <code>src/data/index.js</code> để tự động hiện tại đây.
          </div>
        </div>
      )}
    </div>
  );
}
