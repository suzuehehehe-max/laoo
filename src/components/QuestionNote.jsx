import React, { useEffect, useRef, useState } from 'react';
import { StickyNote, Plus, Pencil, Check, Trash2, AlertTriangle } from 'lucide-react';

/**
 * Smart per-question personal Note component.
 *
 * Behavior:
 * - When `autoExpand` is true (e.g., after answering in Practice, reviewing a submitted Exam,
 *   or browsing in Quick Review) AND the question has a saved note, the note automatically
 *   expands into a highlighted callout right below the options (with stronger warning emphasis
 *   when `isWrong` is true so the learner immediately reviews their note after a mistake).
 * - When there is no note yet (or before answering), displays a compact `+ Thêm ghi chú`
 *   (or `Xem ghi chú`) trigger button so it stays clean and never spoils answers prematurely.
 */
export default function QuestionNote({
  questionId,
  note = '',
  onChangeNote,
  autoExpand = false,
  isWrong = false,
  compact = false,
}) {
  const hasNote = note.trim().length > 0;
  const [isEditing, setIsEditing] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const textareaRef = useRef(null);

  // Reset local editor open state when switching to a different question
  useEffect(() => {
    setIsEditing(false);
    setManualOpen(false);
  }, [questionId]);

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      el.selectionStart = el.value.length;
      el.selectionEnd = el.value.length;
    }
  }, [isEditing]);

  const shouldShowBox = isEditing || manualOpen || (autoExpand && hasNote);

  if (!shouldShowBox) {
    return (
      <div className={`note-trigger-row ${compact ? 'compact' : ''}`}>
        <button
          type="button"
          id={`btn-add-note-${questionId}`}
          className={`note-trigger-btn ${hasNote ? 'has-note' : ''}`}
          onClick={() => {
            if (hasNote) {
              setManualOpen(true);
            } else {
              setIsEditing(true);
            }
          }}
        >
          {hasNote ? <StickyNote size={14} /> : <Plus size={14} />}
          <span>{hasNote ? 'Xem ghi chú đã lưu' : 'Thêm ghi chú'}</span>
        </button>
      </div>
    );
  }

  const boxClass = [
    'note-box',
    compact ? 'compact' : '',
    isWrong ? 'is-wrong-alert' : 'is-highlight',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={boxClass} id={`note-box-${questionId}`}>
      <div className="note-box-header">
        <div className="note-box-title">
          {isWrong ? <AlertTriangle size={15} /> : <StickyNote size={15} />}
          <span>
            {isWrong
              ? 'Ghi chú cần xem lại (bạn vừa chọn sai)'
              : 'Ghi chú cá nhân'}
          </span>
        </div>

        <div className="note-box-actions">
          {isEditing ? (
            <>
              <span className="note-saved-hint">Tự động lưu</span>
              {hasNote && (
                <button
                  type="button"
                  className="note-mini-btn danger"
                  onClick={() => {
                    onChangeNote('');
                    setIsEditing(false);
                    setManualOpen(false);
                  }}
                  title="Xóa ghi chú này"
                >
                  <Trash2 size={13} />
                  <span>Xóa</span>
                </button>
              )}
              <button
                type="button"
                id={`btn-done-note-${questionId}`}
                className="note-mini-btn primary"
                onClick={() => {
                  setIsEditing(false);
                  if (!note.trim()) setManualOpen(false);
                }}
              >
                <Check size={13} />
                <span>Xong</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              id={`btn-edit-note-${questionId}`}
              className="note-mini-btn"
              onClick={() => setIsEditing(true)}
            >
              <Pencil size={13} />
              <span>Chỉnh sửa</span>
            </button>
          )}
        </div>
      </div>

      {isEditing ? (
        <textarea
          ref={textareaRef}
          id={`note-textarea-${questionId}`}
          className="note-textarea"
          rows={4}
          placeholder="Nhập ghi chú lâm sàng, mẹo nhớ phác đồ, cơ chế thuốc hoặc lý do dễ nhầm... (hỗ trợ nhiều dòng)"
          value={note}
          onChange={(e) => onChangeNote(e.target.value)}
        />
      ) : (
        <div className="note-content">{note}</div>
      )}
    </div>
  );
}
