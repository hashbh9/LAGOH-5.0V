import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title?: string;
  itemName?: string;
  message?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title = 'تأكيد الحذف',
  itemName,
  message = 'هل أنت تأكيد من رغبتك في حذف هذا العنصر؟ لا يمكن التراجع عن هذا الإجراء بعد إتمامه.',
  onClose,
  onConfirm,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[160] flex items-center justify-center p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="modal-glass-card rounded-3xl max-w-sm w-full text-right shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar"
          >
            {/* Glow accent */}
            <div className="absolute -top-12 -right-12 w-28 h-28 bg-rose-600/15 rounded-full blur-2xl pointer-events-none" />

            {/* Top Header Bar */}
            <FloatingModalHeader
              title="تأكيد الحذف"
              icon={<AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 animate-pulse" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إلغاء الأمر وإغلاق"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* Content */}
              <div className="space-y-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">{title}</h3>
                {itemName && (
                  <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 font-bold text-xs truncate">
                    « {itemName} »
                  </div>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-100/80 dark:bg-[#020617] p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                  {message}
                </p>
              </div>

              {/* Buttons */}
              <div className="space-y-2 pt-1">
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="button"
                  onClick={() => {
                    onConfirm();
                    onClose();
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>نعم، تأكيد الحذف</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.965 }}
                  transition={{ duration: 0.22, ease: 'easeInOut' }}
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold text-xs border border-slate-200 dark:border-slate-700 transition-colors duration-200 ease-in-out cursor-pointer"
                >
                  إلغاء الأمر
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
