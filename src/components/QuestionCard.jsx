import React from 'react';
import {
  Bookmark,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
} from 'lucide-react';
import QuestionNote from './QuestionNote';
import QuestionImages from './QuestionImages';

export default function QuestionCard({
  question,
  displayIndex,
  totalCount,
  selectedAnswer,
  onSelectAnswer,
  isBookmarked,
  onToggleBookmark,
  note = '',
  onChangeNote,
  onNoteInteract,
  revealMode, // 'immediate' | 'hidden' | 'revealed'
  onRevealNow,
  onResetQuestion,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  optionOrder,
  onOpenLightbox,
}) {
  if (!question) {
    return (
      <div className="empty-state">
        <p>Không có câu hỏi nào phù hợp bộ lọc hiện tại.</p>
      </div>
    );
  }

  const keys = optionOrder || Object.keys(question.options);
  const showResult =
    revealMode === 'revealed' ||
    (revealMode === 'immediate' && Boolean(selectedAnswer));

  const isCorrectSelected =
    Boolean(selectedAnswer) && selectedAnswer === question.answer;
  const isWrongSelected =
    Boolean(selectedAnswer) && selectedAnswer !== question.answer;

  return (
    <article className="question-card" id={`question-card-${question.id}`}>
      <header className="question-card-header">
        <div className="question-badge-group">
          <span className="q-number-pill">Câu {question.id}</span>
          <span className="q-index-meta">
            {displayIndex + 1} / {totalCount}
          </span>
          {showResult && selectedAnswer && (
            <span
              className={`q-status-tag ${isCorrectSelected ? 'correct' : 'wrong'}`}
            >
              {isCorrectSelected ? 'Chính xác' : `Sai · Đáp án ${question.answer}`}
            </span>
          )}
        </div>

        <div className="topbar-tools">
          {revealMode === 'immediate' && !selectedAnswer && question.answer && (
            <button
              type="button"
              id="btn-reveal-answer"
              className="icon-btn"
              onClick={onRevealNow}
              title="Xem đáp án ngay"
            >
              <Eye size={15} />
              <span>Xem đáp án</span>
            </button>
          )}
          {revealMode === 'immediate' && selectedAnswer && onResetQuestion && (
            <button
              type="button"
              id="btn-retry-single"
              className="icon-btn"
              onClick={onResetQuestion}
              title="Làm lại câu này"
            >
              <RotateCcw size={15} />
            </button>
          )}
          <button
            type="button"
            id="btn-toggle-bookmark"
            className={`icon-btn ${isBookmarked ? 'btn-amber-soft' : ''}`}
            onClick={onToggleBookmark}
            aria-pressed={isBookmarked}
            title="Đánh dấu câu cần ôn lại (Phím B)"
          >
            <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
            <span>{isBookmarked ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
          </button>
        </div>
      </header>

      <h2 className="question-text">{question.question}</h2>

      <QuestionImages question={question} onOpenLightbox={onOpenLightbox} />

      <div className="options-list" role="radiogroup" aria-label={`Đáp án câu ${question.id}`}>
        {keys.map((letter) => {
          const text = question.options[letter];
          if (text === undefined) return null;

          const isSelected = selectedAnswer === letter;
          const isAnswer = question.answer === letter;

          let stateClass = '';
          if (showResult) {
            if (isAnswer) {
              stateClass = 'is-correct';
            } else if (isSelected && !isAnswer) {
              stateClass = 'is-wrong';
            }
          } else if (isSelected) {
            stateClass = 'selected';
          }

          const disabled = revealMode === 'immediate' && Boolean(selectedAnswer);

          return (
            <button
              key={letter}
              type="button"
              id={`option-${question.id}-${letter}`}
              className={`option-item ${stateClass}`}
              onClick={() => onSelectAnswer(letter)}
              disabled={disabled || revealMode === 'revealed'}
              role="radio"
              aria-checked={isSelected}
            >
              <span className="option-key">{letter}</span>
              <span className="option-label">{text}</span>
              {showResult && isAnswer && (
                <CheckCircle2
                  size={20}
                  className="option-feedback-icon"
                  style={{ color: 'var(--correct)' }}
                />
              )}
              {showResult && isSelected && !isAnswer && (
                <XCircle
                  size={20}
                  className="option-feedback-icon"
                  style={{ color: 'var(--wrong)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Smart Personal Note (visible in Practice & Exam Review, hidden during live timed exam) */}
      {revealMode !== 'hidden' && onChangeNote && (
        <QuestionNote
          questionId={question.id}
          note={note}
          onChangeNote={onChangeNote}
          onInteract={onNoteInteract}
          autoExpand={showResult}
          isWrong={showResult && isWrongSelected}
        />
      )}

      <footer className="question-footer">
        <div className="keyboard-hint" id="keyboard-shortcut-hint">
          <span>
            <span className="kbd">1</span>–<span className="kbd">4</span> chọn đáp án
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span className="kbd">A</span> / <span className="kbd">D</span> hoặc{' '}
            <span className="kbd">←</span> / <span className="kbd">→</span> chuyển câu
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span className="kbd">B</span> đánh dấu
          </span>
        </div>

        <div className="nav-controls">
          <button
            type="button"
            id="btn-prev-question"
            className="btn btn-secondary"
            onClick={onPrev}
            disabled={!hasPrev}
          >
            <ChevronLeft size={16} />
            <span>Câu trước</span>
          </button>
          <button
            type="button"
            id="btn-next-question"
            className="btn btn-primary"
            onClick={onNext}
            disabled={!hasNext}
          >
            <span>Câu tiếp</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </footer>
    </article>
  );
}
