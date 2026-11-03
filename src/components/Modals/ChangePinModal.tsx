import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { KeyRound, Check, Delete, ShieldAlert, ShieldCheck } from 'lucide-react';
import { CloseButton } from '../CloseButton';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface ChangePinModalProps {
  isOpen: boolean;
  securityQuestion: string | null;
  securityAnswer: string | null;
  currentPin: string | null;
  onClose: () => void;
  onSuccess: (newPin: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const ChangePinModal: React.FC<ChangePinModalProps> = ({
  isOpen,
  securityQuestion,
  securityAnswer,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const [step, setStep] = useState<'question' | 'enter' | 'confirm'>(
    securityQuestion ? 'question' : 'enter'
  );
  const [ans, setAns] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [activeKeyPressed, setActiveKeyPressed] = useState<string | null>(null);
  const [lastPushedIndex, setLastPushedIndex] = useState<number | null>(null);
  const autoSubmitTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Reset states when opened
  useEffect(() => {
    if (isOpen) {
      setStep(securityQuestion ? 'question' : 'enter');
      setAns('');
      setPin('');
      setConfirmPin('');
      setIsSuccess(false);
      setIsError(false);
      setIsShaking(false);
      setLastPushedIndex(null);
    }
  }, [isOpen, securityQuestion]);

  useEffect(() => {
    return () => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
      }
    };
  }, []);

  const triggerShake = useCallback(() => {
    setIsShaking(true);
    setIsError(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([40, 30, 40]);
      } catch {}
    }
    setTimeout(() => {
      setIsShaking(false);
      setIsError(false);
    }, 550);
  }, []);

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ans.trim() !== securityAnswer && securityAnswer !== null) {
      triggerShake();
      onShowToast('إجابة سؤال الأمان غير صحيحة', 'error');
      return;
    }
    setStep('enter');
  };

  const submitPin = useCallback(
    (valToTest: string) => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }

      if (step === 'enter') {
        if (valToTest.length < 4) {
          triggerShake();
          onShowToast('الرمز الجديد يجب أن يكون 4 أرقام على الأقل', 'error');
          return;
        }
        setStep('confirm');
      } else if (step === 'confirm') {
        if (valToTest !== pin) {
          triggerShake();
          onShowToast('الرموز غير متطابقة، أعد تأكيد الرمز', 'error');
          setConfirmPin('');
          return;
        }

        setIsSuccess(true);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([30, 20, 30]);
          } catch {}
        }
        setTimeout(() => {
          onSuccess(pin);
        }, 300);
      }
    },
    [step, pin, triggerShake, onShowToast, onSuccess]
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      const currentVal = step === 'enter' ? pin : confirmPin;
      submitPin(currentVal);
    },
    [step, pin, confirmPin, submitPin]
  );

  const handleKeypadPress = useCallback(
    (val: string) => {
      if (isSuccess) return;
      setActiveKeyPressed(val);
      setTimeout(() => setActiveKeyPressed(null), 140);

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(12);
        } catch {}
      }

      if (val === 'C') {
        if (autoSubmitTimerRef.current) {
          clearTimeout(autoSubmitTimerRef.current);
          autoSubmitTimerRef.current = null;
        }
        setLastPushedIndex(null);
        if (step === 'enter') setPin((prev) => prev.slice(0, -1));
        else setConfirmPin((prev) => prev.slice(0, -1));
      } else {
        if (autoSubmitTimerRef.current) return;
        if (step === 'enter') {
          if (pin.length < 8) {
            const nextVal = pin + val;
            const insertedIdx = pin.length;
            setPin(nextVal);
            setLastPushedIndex(insertedIdx);
            setTimeout(() => setLastPushedIndex(null), 200);

            if (nextVal.length === 8) {
              autoSubmitTimerRef.current = setTimeout(() => {
                autoSubmitTimerRef.current = null;
                submitPin(nextVal);
              }, 120);
            }
          }
        } else if (step === 'confirm') {
          const expectedLen = pin.length;
          if (confirmPin.length < expectedLen) {
            const nextVal = confirmPin + val;
            const insertedIdx = confirmPin.length;
            setConfirmPin(nextVal);
            setLastPushedIndex(insertedIdx);
            setTimeout(() => setLastPushedIndex(null), 200);

            if (nextVal.length === expectedLen) {
              autoSubmitTimerRef.current = setTimeout(() => {
                autoSubmitTimerRef.current = null;
                submitPin(nextVal);
              }, 120);
            }
          }
        }
      }
    },
    [isSuccess, step, pin, confirmPin, submitPin]
  );

  // Desktop keyboard input & Mobile hardware back gestures
  useEffect(() => {
    if (!isOpen || step === 'question') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSuccess) return;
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

    // Mobile Phone Back Button (History API popstate)
    let statePushed = false;
    try {
      window.history.pushState({ modal: 'change-pin-modal', t: Date.now() }, '');
      statePushed = true;
    } catch {
      // Ignore
    }

    const handlePopState = () => {
      statePushed = false;
      onClose();
    };

    window.addEventListener('popstate', handlePopState);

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

      if (statePushed) {
        try {
          if (window.history.state?.modal === 'change-pin-modal') {
            (window as any).__ignoreNextPopState = true;
            window.history.back();
          }
        } catch {
          // Ignore
        }
      }
    };
  }, [isOpen, step, isSuccess, handleKeypadPress, handleSubmit, onClose]);

  const currentBuffer = step === 'enter' ? pin : confirmPin;
  const canSubmit = currentBuffer.length >= 4;
  const cellCount =
    step === 'enter'
      ? Math.max(4, Math.min(8, currentBuffer.length + (currentBuffer.length < 8 ? 1 : 0)))
      : pin.length || 4;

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
            variants={modalScaleInVariants}
            initial="hidden"
            animate={
              isShaking
                ? { x: [-12, 12, -8, 8, -4, 4, 0] }
                : "visible"
            }
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[320px] sm:max-w-[340px] rounded-[2.2rem] p-5 sm:p-6 bg-white/80 dark:bg-[#0d1424]/80 backdrop-blur-2xl border border-slate-200/90 dark:border-indigo-500/30 shadow-2xl flex flex-col items-center justify-center text-center relative my-auto max-h-[96vh] overflow-y-auto hide-scrollbar select-none cursor-default"
          >
            {/* Ambient Background Glow Behind Card */}
            <div className="absolute -top-10 -left-10 w-44 h-44 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none -z-10" />
            <div className="absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-purple-600/15 blur-3xl pointer-events-none -z-10" />

            {/* Top Ambient Glow Line */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-[2px] bg-gradient-to-r from-transparent via-indigo-400 to-transparent pointer-events-none" />

            {/* Top Close Button */}
            <div className="absolute top-4 left-4 z-20">
              <CloseButton onClick={onClose} tooltipContent="إلغاء والعودة" />
            </div>

            {/* Shield / Key Header Icon */}
            <div className="relative mb-2.5 pt-0.5">
              <motion.div
                animate={{
                  scale: isSuccess ? 1.08 : activeKeyPressed ? 1.04 : 1,
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                className={`flex items-center justify-center relative transition-all duration-300 ${
                  isSuccess
                    ? 'text-emerald-500 dark:text-emerald-400'
                    : isError
                    ? 'text-rose-500 dark:text-rose-400'
                    : 'text-indigo-500 dark:text-indigo-400'
                }`}
              >
                {isSuccess ? (
                  <motion.div
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                  >
                    <Check className="w-8 h-8 stroke-[2.5]" />
                  </motion.div>
                ) : isError ? (
                  <ShieldAlert className="w-8 h-8 stroke-[1.8]" />
                ) : (
                  <KeyRound className="w-8 h-8 stroke-[1.8]" />
                )}
              </motion.div>
            </div>

            {/* Title & Setup Steps */}
            <div className="flex items-center justify-center gap-1.5 mb-1 text-[11px] font-semibold tracking-wider text-indigo-500 dark:text-indigo-400/90">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>تحديث حماية الخزنة</span>
            </div>

            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2 tracking-tight">
              {isSuccess
                ? 'تم حفظ الرمز بنجاح!'
                : step === 'question'
                ? 'التحقق الأمني'
                : step === 'enter'
                ? 'تعيين الرمز الجديد'
                : 'تأكيد الرمز الجديد'}
            </h2>

            {/* Step Pills Navigation */}
            {step !== 'question' && (
              <div className="flex items-center justify-center gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => {
                    if (step === 'confirm') {
                      setStep('enter');
                      setConfirmPin('');
                    }
                  }}
                  className={`px-3 py-1 rounded-full text-[10px] font-semibold transition-all duration-200 cursor-pointer ${
                    step === 'enter'
                      ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40 shadow-[0_0_10px_rgba(99,102,241,0.2)]'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border border-transparent'
                  }`}
                >
                  1. الرمز الجديد
                </button>
                <span className="text-slate-400 dark:text-slate-600 text-xs">•</span>
                <button
                  type="button"
                  disabled={pin.length < 4}
                  onClick={() => {
                    if (pin.length >= 4) setStep('confirm');
                  }}
                  className={`px-3 py-1 rounded-full text-[10px] font-semibold transition-all duration-200 ${
                    step === 'confirm'
                      ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40 shadow-[0_0_10px_rgba(99,102,241,0.2)]'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 border border-transparent'
                  }`}
                >
                  2. تأكيد الرمز
                </button>
              </div>
            )}

            {/* Question Mode */}
            {step === 'question' ? (
              <form onSubmit={handleQuestionSubmit} className="w-full space-y-3 mt-1">
                <div className="bg-slate-50 dark:bg-slate-950/70 p-3 rounded-2xl border border-slate-200 dark:border-indigo-500/20 text-right">
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block mb-1 font-semibold">
                    سؤال الأمان المسجل:
                  </span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{securityQuestion}</div>
                </div>

                <div>
                  <input
                    type="text"
                    value={ans}
                    onChange={(e) => setAns(e.target.value)}
                    placeholder="أدخل الإجابة للمتابعة..."
                    required
                    autoFocus
                    className="w-full bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-white/10 rounded-xl p-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 text-center outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-[0_0_15px_rgba(99,102,241,0.4)] transition-all cursor-pointer"
                >
                  متابعة لتعيين الرمز
                </button>
              </form>
            ) : (
              <>
                {/* Semi-transparent and Blurry Frosted Password / PIN Input Box */}
                <div className="w-full flex items-center justify-center mb-3 mt-1">
                  <div
                    className={`flex items-center justify-center gap-3.5 px-5 py-2.5 rounded-2xl backdrop-blur-md transition-all duration-300 ${
                      isError
                        ? 'bg-rose-500/10 border border-rose-500/35 shadow-[0_0_14px_rgba(244,63,94,0.2)]'
                        : isSuccess
                        ? 'bg-emerald-500/10 border border-emerald-500/35 shadow-[0_0_14px_rgba(16,185,129,0.2)]'
                        : currentBuffer.length > 0
                        ? 'bg-slate-200/60 dark:bg-white/[0.06] border border-indigo-400/40 dark:border-indigo-400/35 shadow-xs'
                        : 'bg-slate-200/40 dark:bg-white/[0.03] border border-slate-300/70 dark:border-white/10 shadow-xs'
                    }`}
                  >
                    {Array.from({ length: cellCount }).map((_, i) => {
                      const isFilled = i < currentBuffer.length;
                      const isCurrent = i === currentBuffer.length;
                      const isPushed = i === lastPushedIndex;

                      return (
                        <motion.div
                          key={i}
                          animate={{
                            scale: isPushed ? 1.35 : isFilled ? 1.15 : isCurrent ? 1.08 : 1,
                            backgroundColor: isSuccess
                              ? '#10b981'
                              : isError
                              ? '#f43f5e'
                              : isFilled
                              ? '#6366f1'
                              : isCurrent
                              ? 'rgba(99, 102, 241, 0.25)'
                              : 'rgba(148, 163, 184, 0.25)',
                            borderColor: isSuccess
                              ? '#34d399'
                              : isError
                              ? '#fb7185'
                              : isFilled
                              ? '#818cf8'
                              : isCurrent
                              ? 'rgba(129, 140, 248, 0.65)'
                              : 'rgba(148, 163, 184, 0.45)',
                            boxShadow: isSuccess
                              ? '0 0 16px rgba(16, 185, 129, 0.8), 0 0 4px rgba(16, 185, 129, 1)'
                              : isError
                              ? '0 0 16px rgba(244, 63, 94, 0.8), 0 0 4px rgba(244, 63, 94, 1)'
                              : isFilled
                              ? '0 0 14px rgba(99, 102, 241, 0.75), 0 0 4px rgba(129, 140, 248, 0.9)'
                              : isCurrent
                              ? '0 0 8px rgba(99, 102, 241, 0.35)'
                              : 'none',
                          }}
                          transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border transition-colors relative select-none ${
                            isCurrent && !isFilled ? 'animate-pulse' : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Tactile Smooth Keypad */}
                <div className="grid grid-cols-3 gap-2.5 w-full mb-2 max-w-[265px]" dir="ltr">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((key) => {
                    const isOk = key === 'OK';
                    const isClear = key === 'C';
                    const keyStr = key.toString();
                    const isPressed = activeKeyPressed === keyStr;

                    return (
                      <motion.button
                        key={key}
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.93 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                        onClick={() => {
                          if (isOk) handleSubmit();
                          else handleKeypadPress(keyStr);
                        }}
                        disabled={isSuccess}
                        className={`h-11 sm:h-12 rounded-xl text-lg sm:text-xl font-bold flex items-center justify-center relative select-none cursor-pointer transition-all duration-150 ${
                          isPressed ? 'scale-95 ring-2 ring-indigo-400/50' : ''
                        } ${
                          isOk
                            ? canSubmit
                              ? 'bg-gradient-to-tr from-indigo-600 via-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white border border-indigo-400/60 shadow-[0_0_16px_rgba(99,102,241,0.45)]'
                              : 'bg-slate-100 dark:bg-white/[0.02] text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-white/5 cursor-not-allowed opacity-40'
                            : isClear
                            ? 'bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 border border-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-rose-950/40 dark:active:bg-rose-900/50 dark:text-slate-400 dark:hover:text-rose-400 dark:border-white/10 dark:hover:border-rose-500/30'
                            : 'bg-slate-100 hover:bg-slate-200/80 text-slate-900 border border-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:active:bg-indigo-600/25 dark:text-white dark:border-white/10 dark:hover:border-indigo-400/30 shadow-xs'
                        } ${isSuccess ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {isOk ? (
                          <Check className="w-5 h-5 stroke-[2.5]" />
                        ) : isClear ? (
                          <Delete className="w-4 h-4 stroke-[1.8]" />
                        ) : (
                          <span>{key}</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
