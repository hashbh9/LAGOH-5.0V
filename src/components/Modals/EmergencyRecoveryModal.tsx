import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  KeyRound,
  Check,
  ShieldCheck,
  RefreshCw,
  Lock,
  AlertCircle,
  ShieldAlert,
  Sparkles,
  Delete,
  Key,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CloseButton } from '../CloseButton';
import { normalizeRecoveryKey } from '../../lib/crypto';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface EmergencyRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerifyKey?: (recoveryKey: string) => Promise<boolean>;
  onRecoverWithKey: (recoveryKey: string, newPin: string) => Promise<boolean>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export const EmergencyRecoveryModal: React.FC<EmergencyRecoveryModalProps> = ({
  isOpen,
  onClose,
  onVerifyKey,
  onRecoverWithKey,
  onShowToast,
}) => {
  const [recoveryKeyInput, setRecoveryKeyInput] = useState('');
  const [step, setStep] = useState<'enter_key' | 'set_new_pin'>('enter_key');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinSubStep, setPinSubStep] = useState<'enter' | 'confirm'>('enter');
  const [activeKeyPressed, setActiveKeyPressed] = useState<string | null>(null);
  const [lastPushedIndex, setLastPushedIndex] = useState<number | null>(null);
  const [isPinError, setIsPinError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const autoSubmitTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Derived reactive success flag - guarantees UI and buttons are always synchronized
  const isPinSuccess = pinSubStep === 'confirm' && newPin.length >= 4 && newPin === confirmPin;

  // Reset state whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('enter_key');
      setPinSubStep('enter');
      setNewPin('');
      setConfirmPin('');
      setIsPinError(false);
      setVerificationError(null);
      setRecoveryKeyInput('');
    }
  }, [isOpen]);

  // Format recovery key input as XXXX-XXXX-XXXX-XXXX
  const handleKeyInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 16);
    const parts = cleaned.match(/.{1,4}/g);
    setRecoveryKeyInput(parts ? parts.join('-') : cleaned);
  };

  const handleVerifyKeyStep = async () => {
    setVerificationError(null);
    const clean = normalizeRecoveryKey(recoveryKeyInput);
    if (clean.length !== 16) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setVerificationError('مفتاح الاسترداد يجب أن يتكون من 16 محرفاً بدقة');
      onShowToast('مفتاح الاسترداد يجب أن يتكون من 16 محرفاً', 'error');
      return;
    }

    // Strictly verify if the recovery key matches the encrypted vault
    if (onVerifyKey) {
      setIsVerifying(true);
      try {
        const isValid = await onVerifyKey(recoveryKeyInput);
        if (!isValid) {
          setIsShaking(true);
          setTimeout(() => setIsShaking(false), 500);
          setVerificationError('❌ مفتاح الاسترداد غير صحيح! الرمز المدخل لا يطابق مفتاح حماية الخزنة المشفرة.');
          onShowToast('مفتاح الاسترداد غير صحيح! يرجى التأكد من الرمز وإعادة المحاولة', 'error');
          setIsVerifying(false);
          return;
        }
      } catch (err) {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
        setVerificationError('تعذر التحقق من مفتاح الاسترداد، يرجى المحاولة لاحقاً');
        onShowToast('تعذر التحقق من مفتاح الاسترداد', 'error');
        setIsVerifying(false);
        return;
      }
      setIsVerifying(false);
    }

    setVerificationError(null);
    onShowToast('تم التحقق من صحة مفتاح الاسترداد بنجاح! يمكنك الآن تعيين الرمز السري الجديد', 'success');
    setStep('set_new_pin');
    setPinSubStep('enter');
    setNewPin('');
    setConfirmPin('');
    setIsPinError(false);
  };

  const handleCompleteRecovery = useCallback(async () => {
    if (newPin.length < 4) {
      onShowToast('الرمز الجديد يجب أن يكون 4 أرقام على الأقل', 'error');
      return;
    }
    if (newPin !== confirmPin) {
      setIsPinError(true);
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      onShowToast('الرموز غير متطابقة، يرجى إعادة التأكيد', 'error');
      return;
    }

    setIsLoading(true);
    const success = await onRecoverWithKey(recoveryKeyInput, newPin);
    setIsLoading(false);
    if (success) {
      onClose();
    }
  }, [newPin, confirmPin, recoveryKeyInput, onRecoverWithKey, onClose, onShowToast]);

  const handlePinKeypadPress = useCallback((val: string) => {
    if (isLoading) return;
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
      setIsPinError(false);
      setLastPushedIndex(null);
      if (pinSubStep === 'enter') {
        setNewPin((prev) => {
          const next = prev.slice(0, -1);
          setConfirmPin('');
          return next;
        });
      } else {
        if (confirmPin.length > 0) {
          setConfirmPin((prev) => prev.slice(0, -1));
        } else {
          // If confirmPin is already empty and user presses 'C', seamlessly return to enter step
          setPinSubStep('enter');
        }
      }
    } else {
      setIsPinError(false);
      if (pinSubStep === 'enter') {
        if (newPin.length < 8) {
          const nextVal = newPin + val;
          const insertedIdx = newPin.length;
          setNewPin(nextVal);
          setConfirmPin('');
          setLastPushedIndex(insertedIdx);
          setTimeout(() => setLastPushedIndex(null), 200);

          if (nextVal.length === 8) {
            autoSubmitTimerRef.current = setTimeout(() => {
              autoSubmitTimerRef.current = null;
              setPinSubStep('confirm');
            }, 140);
          }
        }
      } else {
        const expectedLen = newPin.length;
        if (confirmPin.length < expectedLen) {
          const nextVal = confirmPin + val;
          const insertedIdx = confirmPin.length;
          setConfirmPin(nextVal);
          setLastPushedIndex(insertedIdx);
          setTimeout(() => setLastPushedIndex(null), 200);

          if (nextVal.length === expectedLen) {
            if (nextVal === newPin) {
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                try {
                  navigator.vibrate([20, 30, 40]);
                } catch {}
              }
            } else {
              setIsPinError(true);
              setIsShaking(true);
              setTimeout(() => setIsShaking(false), 500);
              onShowToast('الرموز غير متطابقة، يرجى إعادة التأكيد', 'error');
              setTimeout(() => {
                setConfirmPin('');
                setIsPinError(false);
              }, 600);
            }
          }
        } else {
          // If confirmPin was already full (e.g. matched or full), and the user presses another number:
          // allow them to change the code by starting to type afresh!
          setConfirmPin(val);
          setLastPushedIndex(0);
          setTimeout(() => setLastPushedIndex(null), 200);
        }
      }
    }
  }, [isLoading, pinSubStep, newPin, confirmPin, onShowToast]);

  const handlePinSubmitOrNext = useCallback(() => {
    if (pinSubStep === 'enter') {
      if (newPin.length < 4) {
        setIsPinError(true);
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
        onShowToast('الرمز الجديد يجب أن يتكون من 4 أرقام على الأقل', 'error');
        return;
      }
      setPinSubStep('confirm');
    } else {
      if (confirmPin.length < 4) {
        onShowToast('يرجى تأكيد الرمز بالكامل', 'warning');
        return;
      }
      if (newPin !== confirmPin) {
        setIsPinError(true);
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
        onShowToast('الرموز غير متطابقة، يرجى إعادة التأكيد', 'error');
        return;
      }
      handleCompleteRecovery();
    }
  }, [pinSubStep, newPin, confirmPin, onShowToast, handleCompleteRecovery]);

  // Support direct keyboard input for desktop users during PIN setup
  useEffect(() => {
    if (step !== 'set_new_pin') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLoading) return;
      if (e.key >= '0' && e.key <= '9') {
        handlePinKeypadPress(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handlePinKeypadPress('C');
      } else if (e.key === 'Enter') {
        handlePinSubmitOrNext();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (pinSubStep === 'confirm') {
          setPinSubStep('enter');
        } else {
          setStep('enter_key');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, pinSubStep, isLoading, handlePinKeypadPress, handlePinSubmitOrNext]);

  const currentPinBuffer = pinSubStep === 'enter' ? newPin : confirmPin;
  const pinCellCount =
    pinSubStep === 'enter'
      ? Math.max(4, Math.min(8, newPin.length + (newPin.length < 8 ? 1 : 0)))
      : newPin.length || 4;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="emergency-recovery-backdrop"
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 modal-overlay overflow-y-auto hide-scrollbar"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <motion.div
            key="emergency-recovery-dialog"
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-sm rounded-[2rem] p-5 sm:p-6 bg-white dark:bg-[#0d1424] border border-slate-200/90 dark:border-indigo-500/30 shadow-2xl flex flex-col items-center relative my-auto max-h-[94vh] overflow-y-auto hide-scrollbar select-none text-right"
            dir="rtl"
          >
            {/* Ambient Top Glow Line */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-[2px] bg-gradient-to-r from-transparent via-indigo-400 to-transparent pointer-events-none" />

            {/* Top Close Button */}
            <div className="absolute top-4 left-4 z-20">
              <CloseButton onClick={onClose} tooltipContent="إغلاق" />
            </div>

        {/* Recovery Key View */}
        <div className="w-full flex flex-col items-center mt-2 relative">
          <AnimatePresence mode="wait">
            {step === 'enter_key' ? (
              <motion.div
                key="step-enter-key"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                className="w-full flex flex-col items-center text-center"
              >
                <div className="flex items-center justify-center text-indigo-500 dark:text-indigo-400 mb-2.5">
                  <KeyRound className="w-8 h-8 stroke-[1.8]" />
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 text-center">
                  استرداد الخزنة بمفتاح الطوارئ
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 text-center mb-4 leading-relaxed">
                  أدخل كود استرداد الطوارئ (16 محرفاً) الذي تم إنشاؤه عند ضبط الرمز السري لفك التشفير وتعيين رمز جديد دون فقدان أي بيانات.
                </p>

                <div className="w-full mb-4">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5 text-right">
                    <span>مفتاح الاسترداد (Recovery Key):</span>
                  </div>

                  <motion.input
                    ref={inputRef}
                    animate={isShaking ? { x: [-10, 10, -6, 6, -3, 3, 0] } : { x: 0 }}
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    type="text"
                    value={recoveryKeyInput}
                    onChange={(e) => {
                      setVerificationError(null);
                      handleKeyInputChange(e.target.value);
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const text = e.clipboardData?.getData('text') || '';
                      if (text) {
                        setVerificationError(null);
                        handleKeyInputChange(text);
                        onShowToast('تم لصق المفتاح بنجاح', 'success');
                      }
                    }}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    className={`w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border text-center font-mono font-bold tracking-wider text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 outline-none transition-colors dir-ltr ${
                      verificationError
                        ? 'border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                        : 'border-slate-300 dark:border-indigo-500/40 focus:border-indigo-500'
                    }`}
                    maxLength={32}
                    autoFocus
                  />

                  {verificationError && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1.5 leading-relaxed text-right"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{verificationError}</span>
                    </motion.div>
                  )}
                </div>

                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="button"
                  onClick={handleVerifyKeyStep}
                  disabled={normalizeRecoveryKey(recoveryKeyInput).length !== 16 || isVerifying || isLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5 select-none [-webkit-tap-highlight-color:transparent]"
                >
                  {isVerifying ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>جاري التحقق وتأكيد المفتاح...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>التحقق من المفتاح وتأكيده</span>
                    </>
                  )}
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="step-set-new-pin"
                initial={{ opacity: 0, scale: 0.95, y: 14 }}
                animate={isShaking ? { x: [-12, 12, -8, 8, -4, 4, 0] } : { opacity: 1, scale: 1, y: 0, x: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -14 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="w-full flex flex-col items-center text-center relative"
              >
                {/* Ambient Top Glow behind Icon */}
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-48 h-24 bg-gradient-to-b from-indigo-500/25 via-cyan-500/10 to-transparent blur-2xl rounded-full pointer-events-none" />

                {/* Kinetic Security Shield Icon with Multi-layer Aura Glow */}
                <div className="relative mb-2.5 pt-0.5">
                  <div
                    className={`absolute -inset-2 rounded-2xl blur-lg transition-all duration-500 pointer-events-none ${
                      isPinSuccess
                        ? 'bg-emerald-500/50 opacity-100 scale-110'
                        : isPinError
                        ? 'bg-rose-500/50 opacity-100 scale-110'
                        : 'bg-gradient-to-tr from-indigo-500/35 via-cyan-500/25 to-purple-500/35 opacity-80 animate-pulse'
                    }`}
                  />
                  <motion.div
                    animate={{
                      scale: isPinSuccess ? 1.1 : activeKeyPressed ? 1.05 : 1,
                      rotate: isPinSuccess ? [0, -6, 6, 0] : 0,
                    }}
                    transition={{
                      scale: { type: 'spring', stiffness: 420, damping: 20 },
                      rotate: { duration: 0.4, ease: 'easeInOut' },
                    }}
                    className={`flex items-center justify-center relative transition-all duration-300 ${
                      isPinSuccess
                        ? 'text-emerald-400'
                        : isPinError
                        ? 'text-rose-400'
                        : 'text-indigo-400'
                    }`}
                  >
                    <AnimatePresence mode="wait">
                      {isPinSuccess ? (
                        <motion.div
                          key="icon-success"
                          initial={{ scale: 0, rotate: -60 }}
                          animate={{ scale: 1, rotate: 0 }}
                          exit={{ scale: 0 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                        >
                          <Check className="w-7 h-7 stroke-[3]" />
                        </motion.div>
                      ) : isPinError ? (
                        <motion.div
                          key="icon-error"
                          initial={{ scale: 0.8 }}
                          animate={{ scale: [1, 1.15, 1] }}
                          exit={{ scale: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ShieldAlert className="w-7 h-7 stroke-[2.2]" />
                        </motion.div>
                      ) : pinSubStep === 'confirm' ? (
                        <motion.div
                          key="icon-confirm"
                          initial={{ scale: 0.8, rotate: -20 }}
                          animate={{ scale: 1, rotate: 0 }}
                          exit={{ scale: 0.8 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                        >
                          <ShieldCheck className="w-6 h-6 stroke-[2]" />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="icon-lock"
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0.8 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                        >
                          <Lock className="w-6 h-6 stroke-[2]" />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Sparkle badge on corner */}
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-500/30 border border-indigo-300/40 flex items-center justify-center text-cyan-300 shadow-[0_0_8px_rgba(99,102,241,0.5)]">
                      <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                    </span>
                  </motion.div>
                </div>

                {/* Kinetic Segmented Step Switcher with Sliding Indicator */}
                <div className="relative flex items-center bg-slate-100 dark:bg-slate-950/70 p-1 rounded-full border border-slate-200 dark:border-white/10 mb-2 shadow-inner">
                  <button
                    type="button"
                    onClick={() => {
                      setPinSubStep('enter');
                      setIsPinError(false);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 select-none active:scale-95 ${
                      pinSubStep === 'enter'
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.45)]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Key className="w-3 h-3" />
                    <span>١. الرمز الجديد</span>
                  </button>

                  <button
                    type="button"
                    disabled={newPin.length < 4}
                    onClick={() => {
                      if (newPin.length >= 4) {
                        setPinSubStep('confirm');
                        setIsPinError(false);
                      }
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all duration-200 flex items-center gap-1.5 select-none ${
                      newPin.length < 4
                        ? 'opacity-40 cursor-not-allowed text-slate-400 dark:text-slate-500'
                        : pinSubStep === 'confirm'
                        ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white cursor-pointer shadow-[0_0_12px_rgba(6,182,212,0.45)] active:scale-95'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>٢. تأكيد الرمز</span>
                  </button>
                </div>

                {/* Animated SubStep Title & Description */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={pinSubStep + (isPinSuccess ? '-success' : '')}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center"
                  >
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-0.5 tracking-tight flex items-center gap-1.5">
                      {isPinSuccess ? (
                        <>
                          <Sparkles className="w-4 h-4 text-emerald-500 dark:text-emerald-400 animate-spin" />
                          <span className="text-emerald-600 dark:text-emerald-300">تم تطابق الرمز بنجاح!</span>
                        </>
                      ) : pinSubStep === 'enter' ? (
                        <span>تعيين الرمز السري الجديد</span>
                      ) : (
                        <span>تأكيد الرمز السري الجديد</span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2.5 leading-relaxed max-w-[270px]">
                      {pinSubStep === 'enter'
                        ? 'عيّن رمز دخول مكوّن من 4 إلى 8 أرقام لحماية الخزنة'
                        : `أعد إدخال نفس الرمز المكوّن من ${newPin.length} أرقام للتأكيد`}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Luminous Floating Neon Dots Capsule */}
                <div className="w-full flex items-center justify-center mb-2.5">
                  <div className="flex items-center justify-center gap-3 py-2 px-4 rounded-2xl bg-slate-100 dark:bg-slate-950/65 border border-slate-200 dark:border-white/10 shadow-[inset_0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.5)] backdrop-blur-md">
                    {Array.from({ length: pinCellCount }).map((_, i) => {
                      const isFilled = i < currentPinBuffer.length;
                      const isCurrent = i === currentPinBuffer.length;
                      const isPushed = i === lastPushedIndex;

                      return (
                        <motion.div
                          key={i}
                          animate={{
                            scale: isPushed ? 1.45 : isFilled ? 1.18 : isCurrent ? 1.1 : 1,
                            backgroundColor: isPinSuccess
                              ? '#10b981'
                              : isPinError
                              ? '#f43f5e'
                              : isFilled
                              ? '#818cf8'
                              : isCurrent
                              ? 'rgba(99, 102, 241, 0.25)'
                              : 'rgba(255, 255, 255, 0.06)',
                            borderColor: isPinSuccess
                              ? '#34d399'
                              : isPinError
                              ? '#fb7185'
                              : isFilled
                              ? '#c7d2fe'
                              : isCurrent
                              ? 'rgba(129, 140, 248, 0.75)'
                              : 'rgba(255, 255, 255, 0.2)',
                            boxShadow: isPinSuccess
                              ? '0 0 18px rgba(16, 185, 129, 0.85), 0 0 6px rgba(16, 185, 129, 1)'
                              : isPinError
                              ? '0 0 18px rgba(244, 63, 94, 0.85), 0 0 6px rgba(244, 63, 94, 1)'
                              : isFilled
                              ? '0 0 16px rgba(129, 140, 248, 0.9), 0 0 4px rgba(165, 180, 252, 0.95)'
                              : isCurrent
                              ? '0 0 10px rgba(99, 102, 241, 0.45)'
                              : 'none',
                          }}
                          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 transition-colors select-none ${
                            isCurrent && !isFilled ? 'animate-pulse' : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Status Match Helper Badge */}
                <div className="h-6 flex items-center justify-center mb-1.5">
                  <AnimatePresence mode="wait">
                    {pinSubStep === 'confirm' ? (
                      confirmPin.length > 0 && confirmPin === newPin ? (
                        <motion.span
                          key="matched"
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>الرمز متطابق تماماً</span>
                        </motion.span>
                      ) : confirmPin.length > 0 && !newPin.startsWith(confirmPin) ? (
                        <motion.span
                          key="mismatch"
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/30 shadow-[0_0_10px_rgba(244,63,94,0.2)]"
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>الرمز غير متطابق</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="prompt-confirm"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-[10px] text-slate-400"
                        >
                          أدخل نفس الرمز المكوّن من {newPin.length} أرقام
                        </motion.span>
                      )
                    ) : (
                      <motion.span
                        key="prompt-enter"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-[10px] text-slate-400"
                      >
                        {newPin.length < 4
                          ? `أدخل ${4 - newPin.length} أرقام إضافية على الأقل`
                          : 'جاهز! اضغط تأكيد أو تابع حتى 8 أرقام'}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                {/* Tactile Numeric Keypad with Deluxe Feel */}
                <div className="grid grid-cols-3 gap-2 w-full mb-1 max-w-[260px] sm:max-w-[275px]" dir="ltr">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((key) => {
                    const isOk = key === 'OK';
                    const isClear = key === 'C';
                    const keyStr = key.toString();
                    const isPressed = activeKeyPressed === keyStr;
                    const canAdvance =
                      pinSubStep === 'enter'
                        ? newPin.length >= 4
                        : confirmPin.length >= 4 && confirmPin === newPin;
                    const isButtonDisabled = isLoading;

                    return (
                      <motion.button
                        key={key}
                        type="button"
                        whileHover={{ scale: isButtonDisabled ? 1 : 1.05 }}
                        whileTap={{ scale: isButtonDisabled ? 1 : 0.92 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                        onClick={() => {
                          if (isOk) handlePinSubmitOrNext();
                          else handlePinKeypadPress(keyStr);
                        }}
                        disabled={isButtonDisabled || (isOk && !canAdvance)}
                        className={`h-11 sm:h-12 rounded-xl text-lg sm:text-xl font-bold flex items-center justify-center relative select-none cursor-pointer transition-all duration-150 backdrop-blur-sm ${
                          isPressed ? 'scale-95 ring-2 ring-indigo-400/60 shadow-[0_0_12px_rgba(99,102,241,0.5)]' : ''
                        } ${
                          isOk
                            ? canAdvance
                              ? pinSubStep === 'confirm'
                                ? 'bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 hover:from-emerald-500 hover:to-teal-300 text-white border border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                                : 'bg-gradient-to-tr from-indigo-600 via-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white border border-indigo-400/60 shadow-[0_0_16px_rgba(99,102,241,0.45)]'
                              : 'bg-slate-100 dark:bg-slate-900/40 text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-white/5 opacity-40 cursor-not-allowed'
                            : isClear
                            ? 'bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/90 dark:bg-slate-900/70 dark:hover:bg-rose-950/40 dark:active:bg-rose-900/60 dark:text-slate-300 dark:hover:text-rose-400 dark:border-white/10 dark:hover:border-rose-500/30'
                            : 'bg-white hover:bg-slate-100 text-slate-900 border border-slate-200/90 shadow-2xs dark:bg-slate-900/70 dark:hover:bg-slate-800/90 dark:text-white dark:border-white/10 dark:hover:border-indigo-500/40 dark:shadow-sm dark:active:bg-indigo-950/60'
                        }`}
                      >
                        {isOk ? (
                          isLoading ? (
                            <RefreshCw className="w-5 h-5 animate-spin text-white" />
                          ) : (
                            <Check className="w-5 h-5 stroke-[2.5]" />
                          )
                        ) : isClear ? (
                          <Delete className="w-5 h-5 stroke-[2]" />
                        ) : (
                          key
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>
  );
};

