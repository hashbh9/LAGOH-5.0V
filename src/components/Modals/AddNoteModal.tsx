import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  FileText,
  CheckSquare,
  Pin,
  Plus,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultNote, NoteChecklistItem } from '../../types';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { TooltipPopover } from '../Popover';
import { PixelSwitch } from '../PixelSwitch';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddNoteModalProps {
  isOpen: boolean;
  noteToEdit: VaultNote | null;
  onClose: () => void;
  onSave: (
    title: string,
    content: string,
    isLocked: boolean,
    customPin?: string,
    id?: string,
    extra?: {
      category?: string;
      color?: string;
      isPinned?: boolean;
      noteType?: 'text' | 'checklist';
      checklist?: NoteChecklistItem[];
    }
  ) => void;
}

export const AddNoteModal: React.FC<AddNoteModalProps> = ({
  isOpen,
  noteToEdit,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [noteType, setNoteType] = useState<'text' | 'checklist'>('text');
  const [checklist, setChecklist] = useState<NoteChecklistItem[]>([]);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [customPin, setCustomPin] = useState('');
  const [color, setColor] = useState<string>('teal');
  const [isPinned, setIsPinned] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (noteToEdit) {
      setTitle(noteToEdit.title || '');
      setContent(noteToEdit.content || '');
      setNoteType(noteToEdit.noteType || 'text');
      setChecklist(noteToEdit.checklist || []);
      setIsLocked(noteToEdit.isLocked || false);
      setCustomPin(noteToEdit.customPin || '');
      setColor(noteToEdit.color || 'teal');
      setIsPinned(noteToEdit.isPinned || false);
    } else {
      setTitle('');
      setContent('');
      setNoteType('text');
      setChecklist([]);
      setNewChecklistText('');
      setIsLocked(false);
      setCustomPin('');
      setColor('teal');
      setIsPinned(false);
    }
  }, [noteToEdit, isOpen]);

  // Smart automatic list continuation on Enter (new line)
  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      const el = e.currentTarget;
      const val = el.value;
      const cursorPos = el.selectionStart;

      // Find start of current line
      const lineStart = val.lastIndexOf('\n', cursorPos - 1) + 1;
      const lineBeforeCursor = val.substring(lineStart, cursorPos);

      // 1. Checklist item: [ ] or [x]
      const checkMatch = lineBeforeCursor.match(/^(\s*)(\[[ xX]\]\s+)(.*)$/);
      if (checkMatch) {
        e.preventDefault();
        const indent = checkMatch[1];
        const contentAfter = checkMatch[3].trim();
        if (!contentAfter) {
          // If empty checklist line, pressing Enter clears the prefix to exit the list
          const newContent = val.substring(0, lineStart) + val.substring(cursorPos);
          setContent(newContent);
          setTimeout(() => {
            el.setSelectionRange(lineStart, lineStart);
          }, 0);
        } else {
          // Continue checklist automatically on next line
          const nextItem = `\n${indent}[ ] `;
          const newContent = val.substring(0, cursorPos) + nextItem + val.substring(cursorPos);
          setContent(newContent);
          setTimeout(() => {
            const nextPos = cursorPos + nextItem.length;
            el.setSelectionRange(nextPos, nextPos);
          }, 0);
        }
        return;
      }

      // 2. Numbered list: 1. or 1)
      const numMatch = lineBeforeCursor.match(/^(\s*)(\d+)([\.\)])\s+(.*)$/);
      if (numMatch) {
        e.preventDefault();
        const indent = numMatch[1];
        const currentNum = parseInt(numMatch[2], 10);
        const separator = numMatch[3];
        const contentAfter = numMatch[4].trim();
        if (!contentAfter) {
          // Empty numbered line -> clear number and exit list
          const newContent = val.substring(0, lineStart) + val.substring(cursorPos);
          setContent(newContent);
          setTimeout(() => {
            el.setSelectionRange(lineStart, lineStart);
          }, 0);
        } else {
          // Increment number on next line automatically
          const nextNum = currentNum + 1;
          const nextItem = `\n${indent}${nextNum}${separator} `;
          const newContent = val.substring(0, cursorPos) + nextItem + val.substring(cursorPos);
          setContent(newContent);
          setTimeout(() => {
            const nextPos = cursorPos + nextItem.length;
            el.setSelectionRange(nextPos, nextPos);
          }, 0);
        }
        return;
      }

      // 3. Bullet / Dash list: • or - or *
      const bulletMatch = lineBeforeCursor.match(/^(\s*)([•\-\*])\s+(.*)$/);
      if (bulletMatch) {
        e.preventDefault();
        const indent = bulletMatch[1];
        const bulletChar = bulletMatch[2];
        const contentAfter = bulletMatch[3].trim();
        if (!contentAfter) {
          // Empty bullet line -> clear bullet and exit list
          const newContent = val.substring(0, lineStart) + val.substring(cursorPos);
          setContent(newContent);
          setTimeout(() => {
            el.setSelectionRange(lineStart, lineStart);
          }, 0);
        } else {
          // Continue bullet automatically on next line
          const nextItem = `\n${indent}${bulletChar} `;
          const newContent = val.substring(0, cursorPos) + nextItem + val.substring(cursorPos);
          setContent(newContent);
          setTimeout(() => {
            const nextPos = cursorPos + nextItem.length;
            el.setSelectionRange(nextPos, nextPos);
          }, 0);
        }
        return;
      }
    }
  };

  // Checklist item actions
  const handleAddChecklistItem = () => {
    if (!newChecklistText.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: 'chk_' + Date.now() + '_' + Math.random(), text: newChecklistText.trim(), completed: false },
    ]);
    setNewChecklistText('');
  };

  const handleToggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const handleDeleteChecklistItem = (id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (noteType === 'text' && !content.trim()) return;
    if (noteType === 'checklist' && checklist.length === 0 && !content.trim()) return;
    if (isLocked && !/^\d{4}$/.test(customPin)) return;

    const effectiveContent =
      noteType === 'checklist' && checklist.length > 0
        ? checklist.map((i) => `${i.completed ? '[x]' : '[ ]'} ${i.text}`).join('\n')
        : content.trim();

    onSave(
      title.trim(),
      effectiveContent,
      isLocked,
      isLocked ? customPin : undefined,
      noteToEdit?.id,
      {
        color,
        isPinned,
        noteType,
        checklist: noteType === 'checklist' ? checklist : [],
      }
    );
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;
  const checklistCompleted = checklist.filter((i) => i.completed).length;

  const isValid =
    title.trim() !== '' &&
    (noteType === 'checklist' ? checklist.length > 0 || content.trim() !== '' : content.trim() !== '') &&
    (!isLocked || /^\d{4}$/.test(customPin));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl text-right"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={noteToEdit ? 'تعديل الملاحظة المشفرة' : 'إنشاء ملاحظة سرية'}
              icon={
                <FileText
                  className="w-6 h-6 text-teal-600 dark:text-teal-400 shrink-0"
                  strokeWidth={1.75}
                />
              }
              onClose={onClose}
              tooltipContent="إغلاق نافذة الملاحظة"
            />

            <div className="px-4 sm:px-5 pb-6 pt-1 space-y-4">
              {/* Note Type Switcher (Thumb friendly for mobile) */}
              <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-bold relative select-none">
                <button
                  type="button"
                  onClick={() => setNoteType('text')}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl transition-colors duration-200 cursor-pointer active:scale-[0.98] z-10 ${
                    noteType === 'text'
                      ? 'text-teal-600 dark:text-teal-400 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {noteType === 'text' && (
                    <motion.div
                      layoutId="activeNoteTypeIndicator"
                      className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-700/60 -z-10"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <FileText className="w-4 h-4" />
                  <span>نص حر ومشفر</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNoteType('checklist');
                    if (checklist.length === 0 && content.trim()) {
                      const lines = content.split('\n').filter((l) => l.trim());
                      if (lines.length > 0) {
                        setChecklist(
                          lines.map((l) => ({
                            id: 'chk_' + Math.random(),
                            text: l.replace(/^(\[ \]|\[x\]|•|-|\d+\.)\s*/, ''),
                            completed: l.startsWith('[x]'),
                          }))
                        );
                      }
                    }
                  }}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl transition-colors duration-200 cursor-pointer active:scale-[0.98] z-10 ${
                    noteType === 'checklist'
                      ? 'text-teal-600 dark:text-teal-400 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {noteType === 'checklist' && (
                    <motion.div
                      layoutId="activeNoteTypeIndicator"
                      className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-700/60 -z-10"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  <CheckSquare className="w-4 h-4" />
                  <span>قائمة مهام تفقدية</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Title and Pin Toggle */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      عنوان الملاحظة <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsPinned(!isPinned)}
                      className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-xl border transition-all cursor-pointer min-h-[32px] ${
                        isPinned
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 border-slate-200/80 dark:border-slate-700/60 hover:text-slate-700'
                      }`}
                    >
                      <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500' : ''}`} />
                      <span>{isPinned ? 'مثبتة بالأعلى' : 'تثبيت'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: كلمات الأمان، حساب الاستضافة..."
                    required
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-teal-500 transition-colors"
                  />
                </div>

                {/* Content Section: Text with automatic Enter list continuation vs Checklist */}
                {noteType === 'text' ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        المحتوى السري <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {wordCount} كلمة • {charCount} حرف
                      </span>
                    </div>

                    <textarea
                      ref={textareaRef}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      onKeyDown={handleTextareaKeyDown}
                      placeholder="اكتب المحتوى السري هنا... (يدعم القوائم النقطية والرقمية ومربعات الفحص تلقائياً عند الضغط على Enter)"
                      rows={7}
                      required
                      className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-teal-500 resize-none font-mono leading-relaxed transition-colors"
                    />
                  </div>
                ) : (
                  /* Dedicated Checklist Mode */
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      عناصر القائمة والمهام ({checklistCompleted}/{checklist.length} مكتمل)
                    </label>

                    {/* Mobile optimized Add Item Bar */}
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newChecklistText}
                        onChange={(e) => setNewChecklistText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChecklistItem();
                          }
                        }}
                        placeholder="أدخل بنداً أو مهمة جديدة واضغط Enter..."
                        className="flex-1 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/60 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-teal-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddChecklistItem}
                        disabled={!newChecklistText.trim()}
                        className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 min-h-[44px]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إضافة</span>
                      </button>
                    </div>

                    {/* Checklist Items list */}
                    <div className="max-h-48 overflow-y-auto space-y-1.5 p-1 rounded-xl bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200/60 dark:border-slate-800">
                      {checklist.length === 0 ? (
                        <p className="text-center py-5 text-xs text-slate-500">
                          لا توجد بنود مضافة، اكتب بنداً واضغط إضافة أو Enter
                        </p>
                      ) : (
                        checklist.map((item) => (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-2 p-2 rounded-xl border shadow-2xs min-h-[42px] transition-all duration-150 ${
                              item.completed
                                ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800'
                                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/60 hover:border-slate-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleChecklistItem(item.id)}
                              className="flex items-center gap-2.5 flex-1 cursor-pointer select-none text-right"
                            >
                              <div
                                className={`w-4.5 h-4.5 rounded-md flex items-center justify-center shrink-0 transition-colors duration-200 border ${
                                  item.completed
                                    ? 'bg-teal-500 border-teal-500 text-white shadow-xs'
                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700/50'
                                }`}
                              >
                                <AnimatePresence mode="wait" initial={false}>
                                  {item.completed && (
                                    <motion.div
                                      key="checked"
                                      initial={{ scale: 0.5, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      exit={{ scale: 0.5, opacity: 0 }}
                                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                                      className="flex items-center justify-center text-white"
                                    >
                                      <svg
                                        className="w-3 h-3 stroke-white stroke-[2.5]"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      >
                                        <motion.path
                                          d="M4.5 12.5L9.5 17.5L19.5 6.5"
                                          initial={{ pathLength: 0 }}
                                          animate={{ pathLength: 1 }}
                                          transition={{
                                            type: 'spring',
                                            stiffness: 400,
                                            damping: 28,
                                            duration: 0.25,
                                          }}
                                        />
                                      </svg>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                              <span
                                className={`text-xs ${
                                  item.completed
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : 'text-slate-800 dark:text-slate-200 font-medium'
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteChecklistItem(item.id)}
                              className="text-slate-400 hover:text-rose-500 p-1.5 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* PIN Lock Switch */}
                <div
                  onClick={() => setIsLocked(!isLocked)}
                  className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900/80 transition-colors min-h-[44px]"
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                      قفل وتشفير هذه الملاحظة برمز PIN إضافي
                    </span>
                  </div>
                  <PixelSwitch
                    checked={isLocked}
                    onChange={setIsLocked}
                    ariaLabel="قفل وتشفير الملاحظة برمز PIN"
                  />
                </div>

                {isLocked && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1.5"
                  >
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      الرمز السري المخصص (4 أرقام) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={customPin}
                      onChange={(e) => setCustomPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      required
                      className="w-full bg-slate-200/40 dark:bg-white/[0.04] backdrop-blur-md border border-slate-300/70 dark:border-white/10 rounded-xl p-3 text-center tracking-[0.8em] font-mono text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-teal-500 dir-ltr shadow-xs"
                    />
                  </motion.div>
                )}

                {/* Save Button (Thumb friendly 48px height) */}
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="submit"
                  disabled={!isValid}
                  className={`w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl font-bold cursor-pointer flex items-center justify-center gap-2 min-h-[48px] select-none shadow-md shadow-teal-600/20 [-webkit-tap-highlight-color:transparent] ${
                    !isValid ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>{noteToEdit ? 'حفظ التعديلات' : 'تشفير وحفظ الملاحظة'}</span>
                </motion.button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
