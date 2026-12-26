import React from 'react';

export default function QuestionPalette({
  questions,
  currentId,
  answers,
  bookmarks,
  filter,
  onFilterChange,
  onSelectQuestion,
  revealMode, // 'immediate' | 'hidden' | 'revealed'
  showFilters = true,
}) {
  const counts = {
    all: questions.length,
    unanswered: questions.filter((q) => !answers[q.id]).length,
    wrong: questions.filter(
      (q) => answers[q.id] && answers[q.id] !== q.answer
    ).length,
    bookmarked: questions.filter((q) => bookmarks[q.id]).length,
  };

  return (
    <aside className="palette-panel" aria-label="Danh sách câu hỏi">
      <div className="palette-header">
        <h3 className="palette-title">Bảng câu hỏi ({questions.length})</h3>
      </div>

      {showFilters && (
        <div className="filter-row">
          <button
            type="button"
            id="filter-all"
            className={`filter-chip ${filter === 'all' ? 'active' : ''}`}
            onClick={() => onFilterChange('all')}
          >
            Tất cả ({counts.all})
          </button>
          <button
            type="button"
            id="filter-unanswered"
            className={`filter-chip ${filter === 'unanswered' ? 'active' : ''}`}
            onClick={() => onFilterChange('unanswered')}
          >
            Chưa làm ({counts.unanswered})
          </button>
          <button
            type="button"
            id="filter-wrong"
            className={`filter-chip ${filter === 'wrong' ? 'active' : ''}`}
            onClick={() => onFilterChange('wrong')}
          >
            Làm sai ({counts.wrong})
          </button>
          <button
            type="button"
            id="filter-bookmarked"
            className={`filter-chip ${filter === 'bookmarked' ? 'active' : ''}`}
            onClick={() => onFilterChange('bookmarked')}
          >
            Đánh dấu ({counts.bookmarked})
          </button>
        </div>
      )}

      <div className="palette-grid">
        {questions.map((q, idx) => {
          const userAns = answers[q.id];
          const isCurrent = q.id === currentId;
          const isMarked = Boolean(bookmarks[q.id]);

          let statusClass = '';
          if (userAns) {
            if (revealMode === 'hidden') {
              statusClass = 'answered';
            } else {
              statusClass = userAns === q.answer ? 'correct' : 'wrong';
            }
          }

          return (
            <button
              key={q.id}
              type="button"
              id={`palette-q-${q.id}`}
              className={`palette-cell ${statusClass} ${isCurrent ? 'current' : ''} ${
                isMarked ? 'bookmarked' : ''
              }`}
              onClick={() => onSelectQuestion(q.id, idx)}
              title={`Câu ${q.id}`}
            >
              {q.id}
            </button>
          );
        })}
      </div>

      <div className="palette-legend">
        <span className="legend-item">
          <span className="legend-dot correct" /> Đúng
        </span>
        <span className="legend-item">
          <span className="legend-dot wrong" /> Sai
        </span>
        <span className="legend-item">
          <span className="legend-dot bookmark" /> Đánh dấu
        </span>
      </div>
    </aside>
  );
}
