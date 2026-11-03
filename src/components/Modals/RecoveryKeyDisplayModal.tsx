import React, { useState } from 'react';
import {
  KeyRound,
  Copy,
  Check,
  ShieldAlert,
  ArrowLeft,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloseButton } from '../CloseButton';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface RecoveryKeyDisplayModalProps {
  isOpen: boolean;
  recoveryKey: string;
  isInitialSetup?: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export const RecoveryKeyDisplayModal: React.FC<RecoveryKeyDisplayModalProps> = ({
  isOpen,
  recoveryKey,
  isInitialSetup = false,
  onClose,
  onConfirm,
  onShowToast,
}) => {
  const [copied, setCopied] = useState(false);
  const [isProcessingNext, setIsProcessingNext] = useState(false);

  const handleCopyOnly = async () => {
    try {
      await navigator.clipboard.writeText(recoveryKey);
      setCopied(true);
      onShowToast('تم نسخ مفتاح استرداد الطوارئ بنجاح', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onShowToast('فشل النسخ تلقائياً، يرجى تدوين الرمز يدوياً', 'warning');
    }
  };

  const handleCopyAndNext = async () => {
    if (isProcessingNext) return;
    setIsProcessingNext(true);

    try {
      await navigator.clipboard.writeText(recoveryKey);
      setCopied(true);
      onShowToast('تم نسخ مفتاح الاسترداد بنجاح والانتقال للخطوة التالية', 'success');
    } catch {
      onShowToast('تم الانتقال، يرجى تدوين المفتاح وحفظه في مكان آمن', 'info');
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([30, 20, 30]);
      } catch {}
    }

    // Smooth transition to next step
    setTimeout(() => {
      if (onConfirm) {
        onConfirm();
      } else {
        onClose();
      }
      setIsProcessingNext(false);
    }, 200);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 modal-overlay overflow-y-auto hide-scrollbar"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-sm rounded-[2rem] p-5 sm:p-6 bg-white dark:bg-[#0d1424] border border-slate-200/90 dark:border-indigo-500/30 shadow-2xl flex flex-col items-center relative my-auto max-h-[94vh] overflow-y-auto hide-scrollbar select-none text-right"
            dir="rtl"
          >
        {/* Ambient Top Glow Line */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-[2px] bg-gradient-to-r from-transparent via-indigo-400 to-transparent pointer-events-none" />

        {!isInitialSetup && (
          <div className="absolute top-4 left-4 z-20">
            <CloseButton onClick={onClose} tooltipContent="إغلاق" />
          </div>
        )}

        <div className="flex items-center justify-center text-indigo-500 dark:text-indigo-400 mb-2.5 mt-1 shrink-0">
          <KeyRound className="w-8 h-8 stroke-[1.8]" />
        </div>

        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 text-center">
          مفتاح استرداد الطوارئ
        </h3>

        <p className="text-[11px] text-slate-600 dark:text-slate-300 text-center mb-3 leading-relaxed">
          {isInitialSetup
            ? 'تم إنشاء كود استرداد فريد لخزنتك. سيتم نسخه تلقائياً عند الضغط على التالي لاستخدامه عند نسيان الرمز.'
            : 'هذا هو مفتاح الاسترداد الخاص بخزنتك المشفرة. لا تشاركه مع أي شخص.'}
        </p>

        {/* The Key Display - Clickable to copy anytime */}
        <div
          onClick={handleCopyOnly}
          title="انقر لنسخ المفتاح"
          className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-indigo-500/40 shadow-inner mb-3 text-center cursor-pointer group hover:border-indigo-400 transition-all relative"
        >
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
              كود الاسترداد المشفر (16 محرفاً):
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {copied ? (
                <span className="text-emerald-500 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                  <Check className="w-3 h-3" /> تم النسخ
                </span>
              ) : (
                <span className="opacity-70 group-hover:opacity-100 flex items-center gap-0.5 text-indigo-600 dark:text-indigo-300">
                  <Copy className="w-3 h-3" /> انقر للنسخ
                </span>
              )}
            </span>
          </div>
          <div className="font-mono text-base sm:text-lg font-bold tracking-wider text-emerald-600 dark:text-emerald-400 dir-ltr select-all py-1 group-hover:text-emerald-500 dark:group-hover:text-emerald-300 transition-colors">
            {recoveryKey}
          </div>
        </div>

        {/* Security Notice */}
        <div className="w-full p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-4 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[10px] text-amber-800 dark:text-amber-200/90 leading-relaxed font-normal">
            تطبيق لقوه مشفر محلياً بدون خوادم. عند الضغط على الزر سيتم نسخ الكود فوراً ومتابعة الدخول، احفظه بمكان آمن.
          </p>
        </div>

        {/* Unified Next & Copy at the same time button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={handleCopyAndNext}
          disabled={isProcessingNext}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white font-bold text-xs sm:text-sm shadow-[0_0_24px_rgba(99,102,241,0.45)] transition-all cursor-pointer flex items-center justify-center gap-2 group active:scale-[0.98]"
        >
          {copied || isProcessingNext ? (
            <Check className="w-4 h-4 text-emerald-300 stroke-[2.5]" />
          ) : (
            <Copy className="w-4 h-4 text-indigo-200 group-hover:scale-110 transition-transform" />
          )}
          <span>{isProcessingNext ? 'تم النسخ وجاري المتابعة...' : 'نسخ والتالي'}</span>
          <ArrowLeft className="w-4 h-4 text-emerald-200 group-hover:-translate-x-1 transition-transform" />
        </motion.button>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>
);
};
