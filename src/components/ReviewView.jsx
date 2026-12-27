import React, { useMemo, useState } from 'react';
import { Search, Eye, EyeOff, Bookmark } from 'lucide-react';
import QuestionNote from './QuestionNote';
import QuestionImages from './QuestionImages';

function normalizeSearch(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export default function ReviewView({
  questions,
  answers,
  bookmarks,
  notes,
  onToggleBookmark,
  onChangeNote,
  onOpenLightbox,
}) {
  const [query, setQuery] = useState('');
  const [showAnswers, setShowAnswers] = useState(true);
  const [scope, setScope] = useState('all'); // 'all' | 'wrong' | 'bookmarked' | 'noted'

  const notedCount = useMemo(
    () =>
      questions.filter(
        (item) => typeof notes[item.id] === 'string' && notes[item.id].trim().length > 0
      ).length,
    [questions, notes]
  );

  const filtered = useMemo(() => {
    const qNorm = normalizeSearch(query.trim());
    return questions.filter((item) => {
      if (scope === 'wrong') {
        if (!answers[item.id] || answers[item.id] === item.answer) return false;
      } else if (scope === 'bookmarked') {
        if (!bookmarks[item.id]) return false;
      } else if (scope === 'noted') {
        if (!notes[item.id] || !notes[item.id].trim()) return false;
      }

      if (!qNorm) return true;
      const haystack = normalizeSearch(
        `cau ${item.id} ${item.question} ${Object.values(item.options).join(' ')} ${notes[item.id] || ''}`
      );
      return haystack.includes(qNorm);
    });
  }, [questions, query, scope, answers, bookmarks, notes]);

  return (
    <section aria-label="Tra cứu và ôn tập nhanh">
      <div className="review-toolbar">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            id="review-search-input"
            type="text"
            className="search-input"
            placeholder="Tìm theo từ khóa, tên thuốc (RIF, INH, PZA, EMB, SM), ghi chú cá nhân hoặc số câu..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="strip-actions">
          <button
            type="button"
            className={`btn btn-secondary ${scope === 'all' ? 'active-chip' : ''}`}
            onClick={() => setScope('all')}
          >
            Tất cả ({questions.length})
          </button>
          <button
            type="button"
            className={`btn btn-secondary ${scope === 'wrong' ? 'active-chip' : ''}`}
            onClick={() => setScope('wrong')}
          >
            Câu sai
          </button>
          <button
            type="button"
            className={`btn btn-secondary ${scope === 'bookmarked' ? 'active-chip' : ''}`}
            onClick={() => setScope('bookmarked')}
          >
            Đánh dấu
          </button>
          <button
            type="button"
            id="btn-review-filter-noted"
            className={`btn btn-secondary ${scope === 'noted' ? 'active-chip' : ''}`}
            onClick={() => setScope('noted')}
          >
            Có ghi chú ({notedCount})
          </button>
          <button
            type="button"
            id="btn-toggle-review-answers"
            className="btn btn-primary"
            onClick={() => setShowAnswers((prev) => !prev)}
          >
            {showAnswers ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>{showAnswers ? 'Ẩn đáp án' : 'Hiện đáp án'}</span>
          </button>
        </div>
      </div>

      <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        Đang hiển thị <strong>{filtered.length}</strong> / {questions.length} câu hỏi
      </p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>Không tìm thấy câu hỏi nào khớp với điều kiện tìm kiếm.</p>
        </div>
      ) : (
        <div className="review-list">
          {filtered.map((q) => {
            const isMarked = Boolean(bookmarks[q.id]);
            return (
              <article key={q.id} className="review-item" id={`review-item-${q.id}`}>
                <div className="review-item-head">
                  <span className="q-number-pill">Câu {q.id}</span>
                  <button
                    type="button"
                    className={`icon-btn ${isMarked ? 'btn-amber-soft' : ''}`}
                    onClick={() => onToggleBookmark(q.id)}
                    title="Đánh dấu câu hỏi"
                  >
                    <Bookmark size={14} fill={isMarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <h3 className="review-q-text">{q.question}</h3>

                <QuestionImages question={q} onOpenLightbox={onOpenLightbox} compact />

                <div className="review-options">
                  {Object.entries(q.options).map(([letter, text]) => {
                    const isRight = showAnswers && q.answer === letter;
                    return (
                      <div
                        key={letter}
                        className={`review-opt ${isRight ? 'is-answer' : ''}`}
                      >
                        <span className="review-opt-letter">{letter}.</span>
                        <span>{text}</span>
                      </div>
                    );
                  })}
                </div>

                <QuestionNote
                  questionId={q.id}
                  note={notes[q.id] || ''}
                  onChangeNote={(val) => onChangeNote(q.id, val)}
                  autoExpand
                  compact
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
