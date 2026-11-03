import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ShieldCheck, Delete, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloseButton } from '../CloseButton';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface PinAuthModalProps {
  isOpen: boolean;
  message: string;
  expectedPin: string;
  onClose: () => void;
  onSuccess: () => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const PinAuthModal: React.FC<PinAuthModalProps> = ({
  isOpen,
  message,
  expectedPin,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const [buffer, setBuffer] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [activeKeyPressed, setActiveKeyPressed] = useState<string | null>(null);
  const [lastPushedIndex, setLastPushedIndex] = useState<number | null>(null);
  const autoSubmitTimerRef = useRef<NodeJS.Timeout | null>(null);

  const targetLen = expectedPin.length || 4;

  useEffect(() => {
    return () => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
      }
    };
  }, []);

  const triggerShake = useCallback(() => {
    setIsShaking(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([40, 30, 40]);
      } catch {}
    }
    setTimeout(() => {
      setIsShaking(false);
    }, 550);
  }, []);

  const submitPin = useCallback((val: string) => {
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
    if (val === expectedPin) {
      setBuffer('');
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(30);
        } catch {}
      }
      onSuccess();
    } else {
      triggerShake();
      onShowToast('الرمز غير صحيح، يرجى المحاولة مجدداً', 'error');
      setBuffer('');
    }
  }, [expectedPin, onSuccess, onShowToast, triggerShake]);

  const handleKeypadPress = useCallback((val: string) => {
    setActiveKeyPressed(val);
    setTimeout(() => setActiveKeyPressed(null), 140);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }

    if (val === 'C') {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }
      setLastPushedIndex(null);
      setBuffer((prev) => prev.slice(0, -1));
    } else {
      if (autoSubmitTimerRef.current) return;
      if (buffer.length < targetLen) {
        const nextVal = buffer + val;
        const insertedIdx = buffer.length;
        setBuffer(nextVal);
        setLastPushedIndex(insertedIdx);
        setTimeout(() => setLastPushedIndex(null), 180);

        if (nextVal.length === targetLen) {
          autoSubmitTimerRef.current = setTimeout(() => {
            autoSubmitTimerRef.current = null;
            submitPin(nextVal);
          }, 100);
        }
      }
    }
  }, [buffer, targetLen, submitPin]);

  const handleSubmit = useCallback(() => {
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
    submitPin(buffer);
  }, [buffer, submitPin]);

  // Support direct physical keyboard input and mobile back gestures
  useEffect(() => {
    if (!isOpen) {
      setBuffer('');
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }
      return;
    }

    // 1. Desktop Keyboard Shortcuts (Escape, Numbers, Backspace, Enter)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        handleKeypadPress(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleKeypadPress('C');
      } else if (e.key === 'Enter') {
        setActiveKeyPressed('OK');
        setTimeout(() => setActiveKeyPressed(null), 140);
        handleSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    // 2. Mobile Phone Back Button / Back Gesture (via History API popstate)
    let statePushed = false;
    try {
      window.history.pushState({ modal: 'pin-auth-modal', t: Date.now() }, '');
      statePushed = true;
    } catch {
      // In case history API is not permitted
    }

    const handlePopState = () => {
      statePushed = false;
      onClose();
    };

    window.addEventListener('popstate', handlePopState);

    // 3. Android / Cordova Hardware Back Button Event
    const handleHardwareBack = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };
    document.addEventListener('backbutton', handleHardwareBack, false);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('backbutton', handleHardwareBack, false);

      // Clean up pushed state if closed via button/escape rather than popstate
      if (statePushed) {
        try {
          if (window.history.state?.modal === 'pin-auth-modal') {
            (window as any).__ignoreNextPopState = true;
            window.history.back();
          }
        } catch {
          // Ignore
        }
      }
    };
  }, [isOpen, handleKeypadPress, handleSubmit, onClose]);

  const canSubmit = buffer.length >= targetLen;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
          className="fixed inset-0 z-[160] flex items-center justify-center p-3 sm:p-4 modal-overlay overflow-y-auto hide-scrollbar cursor-pointer"
        >
          <motion.div
            exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[285px] sm:max-w-[315px] p-5 sm:p-6 rounded-[2rem] bg-white/80 dark:bg-[#0d1424]/80 backdrop-blur-2xl border border-white/60 dark:border-white/10 shadow-2xl shadow-indigo-500/10 flex flex-col items-center relative my-auto select-none animate-fade-slide-up cursor-default overflow-hidden"
          >
            {/* Ambient Frosted Glows inside Rectangle */}
            <div className="absolute -top-10 -left-10 w-36 h-36 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none -z-10" />
            <div className="absolute -bottom-10 -right-10 w-36 h-36 rounded-full bg-purple-600/15 blur-2xl pointer-events-none -z-10" />

            {/* Top Close Button */}
            <div className="absolute top-3.5 left-3.5 z-20">
              <CloseButton onClick={onClose} tooltipContent="إلغاء وإغلاق (Esc / زر التراجع)" />
            </div>

            {/* Inner Shaking Wrapper */}
            <motion.div
              animate={
                isShaking
                  ? { x: [-8, 8, -5, 5, -2, 2, 0] }
                  : undefined
              }
              transition={{ duration: 0.45, ease: 'easeInOut' }}
              className="w-full flex flex-col items-center"
            >
              {/* Header Icon */}
              <ShieldCheck className="w-7 h-7 text-indigo-500 dark:text-indigo-400 mb-2 mt-0.5 shrink-0 stroke-[2]" />

              {/* Title & Message */}
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-0.5 tracking-tight">
                تأكيد الرمز السري
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mb-3 text-center px-1 leading-snug">
                {message || 'أدخل الرمز للمتابعة'}
              </p>

              {/* Mini PIN Dots - Semi-transparent and Blurry Frosted Box */}
              <div className="w-full flex items-center justify-center mb-3">
                <div
                  className={`flex items-center justify-center gap-2.5 px-4 py-2 rounded-xl backdrop-blur-md transition-all duration-300 ${
                    isShaking
                      ? 'bg-rose-500/10 border border-rose-500/35 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                      : buffer.length > 0
                      ? 'bg-slate-200/60 dark:bg-white/[0.06] border border-indigo-400/40 dark:border-indigo-400/35 shadow-xs'
                      : 'bg-slate-200/40 dark:bg-white/[0.03] border border-slate-300/70 dark:border-white/10 shadow-xs'
                  }`}
                >
                  {Array.from({ length: targetLen }).map((_, i) => {
                    const isFilled = i < buffer.length;
                    const isCurrent = i === buffer.length;
                    const isPushed = i === lastPushedIndex;

                    return (
                      <motion.div
                        key={i}
                        animate={{
                          scale: isPushed ? 1.3 : isFilled ? 1.1 : isCurrent ? 1.05 : 1,
                          backgroundColor: isFilled
                            ? '#6366f1'
                            : isCurrent
                            ? 'rgba(99, 102, 241, 0.25)'
                            : 'rgba(148, 163, 184, 0.25)',
                          borderColor: isFilled
                            ? '#818cf8'
                            : isCurrent
                            ? 'rgba(129, 140, 248, 0.65)'
                            : 'rgba(148, 163, 184, 0.45)',
                        }}
                        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                        className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border transition-colors relative select-none"
                      />
                    );
                  })}
                </div>
              </div>

              {/* Mini Numpad */}
              <div className="grid grid-cols-3 gap-2 w-full max-w-[240px] sm:max-w-[250px]" dir="ltr">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((key) => {
                  const isOk = key === 'OK';
                  const isClear = key === 'C';
                  const isPressed = activeKeyPressed === key;

                  return (
                    <motion.button
                      key={key}
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                      onClick={() => {
                        if (isOk) handleSubmit();
                        else handleKeypadPress(key);
                      }}
                      className={`h-10 sm:h-11 rounded-xl text-base sm:text-lg font-bold flex items-center justify-center relative select-none cursor-pointer transition-colors ${
                        isPressed ? 'scale-95 ring-1 ring-indigo-400' : ''
                      } ${
                        isOk
                          ? canSubmit
                            ? 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/50 shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-slate-800 cursor-not-allowed opacity-40'
                          : isClear
                          ? 'bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 border border-slate-200/80 dark:bg-slate-800/50 dark:hover:bg-rose-950/40 dark:text-slate-400 dark:hover:text-rose-400 dark:border-slate-800/80'
                          : 'bg-slate-100 hover:bg-slate-200/80 text-slate-900 border border-slate-200/80 dark:bg-slate-800/70 dark:hover:bg-slate-800 dark:text-slate-100 dark:border-slate-700/50 shadow-xs'
                      }`}
                    >
                      {isOk ? (
                        <Check className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.5]" />
                      ) : isClear ? (
                        <Delete className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2]" />
                      ) : (
                        <span>{key}</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
