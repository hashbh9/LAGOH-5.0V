import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultPhone } from '../../types';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { Phone } from 'lucide-react';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddPhoneModalProps {
  isOpen: boolean;
  phoneToEdit: VaultPhone | null;
  onClose: () => void;
  onSave: (phoneNumber: string, label?: string, pass?: string, notes?: string, id?: string) => void;
}

export const AddPhoneModal: React.FC<AddPhoneModalProps> = ({
  isOpen,
  phoneToEdit,
  onClose,
  onSave,
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');

  useEffect(() => {
    if (phoneToEdit) {
      setPhoneNumber(phoneToEdit.phoneNumber || phoneToEdit.number || '');
    } else {
      setPhoneNumber('');
    }
  }, [phoneToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = phoneNumber.trim();
    if (!cleanNum) return;
    onSave(cleanNum, undefined, undefined, undefined, phoneToEdit?.id);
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
              title={phoneToEdit ? 'تعديل رقم الهاتف' : 'إضافة رقم هاتف جديد'}
              icon={<Phone className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة الهاتف"
            />

            <form onSubmit={handleSubmit} className="px-5 pb-6 pt-1 space-y-4">
              {/* Phone Number Input */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  <span>رقم الهاتف <span className="text-rose-500">*</span></span>
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+967 770 000 000 / 05xxxxxxx"
                  required
                  dir="ltr"
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white font-mono text-left outline-none focus:border-emerald-500 placeholder-slate-400"
                />
              </div>

              <motion.button
                whileHover={{ y: -1.5, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                type="submit"
                disabled={!phoneNumber.trim()}
                className={`w-full py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                  !phoneNumber.trim() ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                تشفير وحفظ رقم الهاتف
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
