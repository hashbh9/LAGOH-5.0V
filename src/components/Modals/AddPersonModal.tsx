import React, { useState, useEffect, useRef } from 'react';
import { User } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Person } from '../../types';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddPersonModalProps {
  isOpen: boolean;
  personToEdit: Person | null;
  onClose: () => void;
  onSave: (name: string, contact: string, id?: string) => void;
}

export const AddPersonModal: React.FC<AddPersonModalProps> = ({
  isOpen,
  personToEdit,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (personToEdit) {
      setName(personToEdit.name || '');
      setContact(personToEdit.contact || '');
    } else {
      setName('');
      setContact('');
    }
  }, [personToEdit, isOpen]);

  // Auto-focus the name input immediately when the modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim(), contact.trim(), personToEdit?.id);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-sm modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={personToEdit ? 'تعديل بيانات الشخص' : 'إضافة شخص جديد'}
              icon={<User className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة إضافة شخص"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    الاسم <span className="text-rose-500">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    autoFocus
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: محمد أحمد"
                    required
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">رقم الهاتف / ملاحظة</label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="05XXXXXXXX..."
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-500 dir-ltr text-right"
                  />
                </div>

                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="submit"
                  disabled={!name.trim()}
                  className={`w-full py-3.5 bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-600 text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                    !name.trim() ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  حفظ البيانات
                </motion.button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
