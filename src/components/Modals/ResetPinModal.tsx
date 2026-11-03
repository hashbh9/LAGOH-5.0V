import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface ResetPinModalProps {
  isOpen: boolean;
  securityQuestion: string | null;
  securityAnswer: string | null;
  onClose: () => void;
  onSuccess: (newPin: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const ResetPinModal: React.FC<ResetPinModalProps> = ({
  isOpen,
  securityQuestion,
  securityAnswer,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const [answer, setAnswer] = useState('');
  const [newPin, setNewPin] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answer.trim() !== securityAnswer) {
      onShowToast('إجابة سؤال الأمان غير صحيحة', 'error');
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      onShowToast('الـ PIN يجب أن يكون 4 أرقام', 'error');
      return;
    }

    onSuccess(newPin);
    setAnswer('');
    setNewPin('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[250] flex items-center justify-center p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-sm modal-glass-card relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title="استعادة الـ PIN"
              icon={<KeyRound className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة الاستعادة"
            />

            <form onSubmit={handleSubmit}>
              {/* Form Body */}
              <div className="px-5 pb-6 pt-1 space-y-4">
                <div className="bg-slate-100 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 text-xs">
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block mb-1">سؤال الأمان الخاص بك:</span>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{securityQuestion || '---'}</div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">الإجابة الصحيحة</label>
                  <input
                    type="text"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="اكتب الإجابة..."
                    required
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5 text-center">الـ PIN الجديد (4 أرقام)</label>
                  <div className="relative flex flex-col items-center justify-center py-3 px-4 rounded-2xl bg-slate-200/40 dark:bg-white/[0.03] backdrop-blur-md border border-slate-300/70 dark:border-white/10 hover:border-indigo-500/40 focus-within:border-indigo-500/60 transition-all cursor-text shadow-xs">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                      required
                      className="absolute inset-0 opacity-0 cursor-text w-full h-full text-center"
                    />
                    <div className="flex items-center justify-center gap-3.5 py-1 select-none pointer-events-none">
                      {Array.from({ length: 4 }).map((_, i) => {
                        const isFilled = i < newPin.length;
                        const isCurrent = i === newPin.length;

                        return (
                          <motion.div
                            key={i}
                            animate={{
                              scale: isFilled ? 1.15 : isCurrent ? 1.08 : 1,
                              backgroundColor: isFilled
                                ? '#818cf8'
                                : isCurrent
                                ? 'rgba(99, 102, 241, 0.2)'
                                : 'rgba(255, 255, 255, 0.05)',
                              borderColor: isFilled
                                ? '#a5b4fc'
                                : isCurrent
                                ? 'rgba(129, 140, 248, 0.65)'
                                : 'rgba(255, 255, 255, 0.2)',
                              boxShadow: isFilled
                                ? '0 0 14px rgba(129, 140, 248, 0.85), 0 0 4px rgba(165, 180, 252, 0.9)'
                                : isCurrent
                                ? '0 0 8px rgba(99, 102, 241, 0.35)'
                                : 'none',
                            }}
                            transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border transition-colors relative ${
                              isCurrent && !isFilled ? 'animate-pulse' : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Submit Footer */}
              <div className="p-4 bg-white/70 dark:bg-slate-900/70 border-t border-slate-200/70 dark:border-white/10 backdrop-blur-md shrink-0 relative z-10">
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold cursor-pointer text-sm select-none [-webkit-tap-highlight-color:transparent]"
                >
                  تغيير الرمز الآن
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
