import React, { useState, useEffect } from 'react';
import { AlertTriangle, Trash2, ShieldAlert, Timer } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface ClearDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ClearDataModal: React.FC<ClearDataModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [timeLeft, setTimeLeft] = useState(5);

  useEffect(() => {
    if (!isOpen) {
      setTimeLeft(5);
      return;
    }

    setTimeLeft(5);
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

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
            className="modal-glass-card rounded-3xl max-w-md w-full text-right shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title="منطقة الخطر: مسح البيانات"
              icon={<AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 animate-pulse" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إلغاء الأمر وإغلاق"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* Title & Description */}
              <div className="space-y-2">
                <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2 justify-end">
                  <span>تأكيد مسح البيانات وإعادة التعيين</span>
                  <ShieldAlert className="w-5 h-5 text-rose-500" />
                </h2>
              <p className="text-xs text-rose-800 dark:text-rose-300/90 leading-relaxed bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 p-3.5 rounded-2xl">
                <strong>تنبيه صارم:</strong> هذا الإجراء سيقوم بحذف <span className="underline font-bold">جميع الذمم المالية والديون، الخزنة، الحسابات والملاحظات</span> المسجلة، بالإضافة إلى <span className="underline font-bold">إعادة تعيين الـ PIN وسؤال الأمان</span> والعودة كلياً إلى شاشة الترحيب والإعداد الأولية لتحديد رمز جديد وسؤال أمان جديد.
              </p>
            </div>

            {/* Timer Bar / Indicator */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 dir-ltr">
                  <Timer className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span>{timeLeft > 0 ? `${timeLeft}s` : 'جاهز للانتهاء'}</span>
                </span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  {timeLeft > 0 ? `انتظر ${timeLeft} ثوانٍ للتأكيد` : 'تم تأكيد طلبك'}
                </span>
              </div>

              {/* Progress Line */}
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden dir-ltr">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${((5 - timeLeft) / 5) * 100}%` }}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <motion.button
                whileHover={timeLeft === 0 ? { y: -1.5, scale: 1.01 } : undefined}
                whileTap={timeLeft === 0 ? { scale: 0.98 } : undefined}
                transition={{ duration: 0.18, ease: "easeOut" }}
                type="button"
                disabled={timeLeft > 0}
                onClick={() => {
                  if (timeLeft === 0) {
                    onConfirm();
                  }
                }}
                className={`w-full py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-2 select-none [-webkit-tap-highlight-color:transparent] ${
                  timeLeft > 0
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-75'
                    : 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white cursor-pointer'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {timeLeft > 0
                    ? `يرجى الانتظار (${timeLeft}) ثوانٍ لتفعيل زر الحذف`
                    : 'تأكيد مسح كافة البيانات نهائياً'}
                </span>
              </motion.button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold text-xs border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                إلغاء الأمر والحفاظ على البيانات
              </button>
            </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
