import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  Delete,
  KeyRound,
  Check,
  AlertTriangle,
  Unlock,
  ShieldAlert,
  Clock,
  Sparkles,
  Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { safeStorage } from '../utils/safeStorage';
import { CloseButton } from './CloseButton';
import { generateRecoveryKey } from '../lib/crypto';
import { EmergencyRecoveryModal } from './Modals/EmergencyRecoveryModal';
import { RecoveryKeyDisplayModal } from './Modals/RecoveryKeyDisplayModal';

const LOCKOUT_KEY = 'lagoh_lockout_until';
const ATTEMPTS_KEY = 'lagoh_failed_attempts';

interface LockoutTier {
  tierNumber: number;
  durationSeconds: number;
  name: string;
}

const TIERS: LockoutTier[] = [
  { tierNumber: 1, durationSeconds: 30, name: '30 ثانية' },
  { tierNumber: 2, durationSeconds: 15 * 60, name: '15 دقيقة' },
  { tierNumber: 3, durationSeconds: 6 * 3600, name: '6 ساعات' },
  { tierNumber: 4, durationSeconds: 24 * 3600, name: 'يوم كامل (24 ساعة)' },
  { tierNumber: 5, durationSeconds: 0, name: 'الحذف النهائي للبيانات' },
];

function formatLockoutTime(seconds: number): string {
  if (seconds <= 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function checkIsChildOrSpam(pin: string, timestamps: number[], previousPins: string[]): {
  isSpam: boolean;
  reason: string;
} {
  // Check 1: All identical digits for 4+ chars (e.g. "0000", "1111", "5555")
  if (pin.length >= 4 && /^(\d)\1+$/.test(pin)) {
    return {
      isSpam: true,
      reason: 'تكرار نفس الرقم بشكل متتالي',
    };
  }

  // Check 2: Super-fast multi-touch screen slap (4 keys within < 160ms total)
  if (timestamps.length >= 4) {
    const recent = timestamps.slice(-4);
    const totalDuration = recent[recent.length - 1] - recent[0];
    if (totalDuration > 0 && totalDuration < 160) {
      return {
        isSpam: true,
        reason: 'نقرات فائقة السرعة متزامنة',
      };
    }
  }

  // Check 3: Same wrong PIN submitted 4 times consecutively
  if (previousPins.length >= 3) {
    const last1 = previousPins[previousPins.length - 1];
    const last2 = previousPins[previousPins.length - 2];
    const last3 = previousPins[previousPins.length - 3];
    if (last1 === pin && last2 === pin && last3 === pin) {
      return {
        isSpam: true,
        reason: 'تكرار إدخال نفس الرمز الخاطئ',
      };
    }
  }

  return { isSpam: false, reason: '' };
}

interface LocalLockScreenProps {
  isConfigured: boolean;
  pinLength?: number;
  onUnlock: (pin: string) => Promise<boolean>;
  onSetup: (pin: string, skipped?: boolean, recoveryKey?: string) => Promise<void>;
  onRecoveryUnlock?: (recoveryKey: string, newPin: string) => Promise<boolean>;
  onVerifyRecoveryKey?: (recoveryKey: string) => Promise<boolean>;
  onPanicWipe?: () => Promise<void> | void;
  onCancel?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export const LocalLockScreen: React.FC<LocalLockScreenProps> = ({
  isConfigured,
  pinLength,
  onUnlock,
  onSetup,
  onRecoveryUnlock,
  onVerifyRecoveryKey,
  onPanicWipe,
  onCancel,
  onShowToast,
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [isLoading, setIsLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [activeKeyPressed, setActiveKeyPressed] = useState<string | null>(null);
  const [lastPushedIndex, setLastPushedIndex] = useState<number | null>(null);
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState<string | null>(null);
  const [pendingSetupPin, setPendingSetupPin] = useState<string | null>(null);
  const [showKeySetupModal, setShowKeySetupModal] = useState(false);
  const autoSubmitTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Progressive Security Lockout & Attempts State
  const [failedAttempts, setFailedAttempts] = useState<number>(() => {
    try {
      const val = parseInt(safeStorage.getItem(ATTEMPTS_KEY) || '0', 10);
      return isNaN(val) ? 0 : val;
    } catch {
      return 0;
    }
  });

  const [lockoutRemaining, setLockoutRemaining] = useState<number>(() => {
    try {
      const until = parseInt(safeStorage.getItem(LOCKOUT_KEY) || '0', 10);
      const diff = Math.ceil((until - Date.now()) / 1000);
      return diff > 0 ? diff : 0;
    } catch {
      return 0;
    }
  });

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const timer = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          safeStorage.removeItem(LOCKOUT_KEY);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutRemaining]);

  // Smart Detection Refs & State
  const keyPressTimestampsRef = useRef<number[]>([]);
  const previousFailedPinsRef = useRef<string[]>([]);
  const [showChildShield, setShowChildShield] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const holdStartTimeRef = useRef<number | null>(null);

  const startHold = () => {
    holdStartTimeRef.current = Date.now();
    setHoldProgress(0);
    holdIntervalRef.current = setInterval(() => {
      if (!holdStartTimeRef.current) return;
      const elapsed = Date.now() - holdStartTimeRef.current;
      const progress = Math.min(100, Math.floor((elapsed / 3000) * 100));
      setHoldProgress(progress);
      if (progress >= 100) {
        if (holdIntervalRef.current) {
          clearInterval(holdIntervalRef.current);
          holdIntervalRef.current = null;
        }
        holdStartTimeRef.current = null;
        setShowChildShield(false);
        setPin('');
        setConfirmPin('');
        onShowToast('تم فك التجميد واستعادة لوحة المفاتيح بأمان', 'success');
      }
    }, 40);
  };

  const cancelHold = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdStartTimeRef.current = null;
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
      }
      if (holdIntervalRef.current) {
        clearInterval(holdIntervalRef.current);
      }
    };
  }, []);

  const targetPinLength = useMemo(() => {
    if (pinLength && pinLength >= 4) return pinLength;
    try {
      const stored = safeStorage.getItem('Lagoh_PIN_LEN');
      if (stored) {
        const val = parseInt(stored, 10);
        if (!isNaN(val) && val >= 4) return val;
      }
    } catch {
      // fallback
    }
    return 4;
  }, [pinLength]);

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
    }, 600);
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      setStep('enter');
      setPin('');
      setConfirmPin('');
    }
  }, [isConfigured]);

  const submitPin = useCallback(async (valToTest: string) => {
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }

    if (lockoutRemaining > 0) {
      triggerShake();
      onShowToast(`الخزنة مقفلة مؤقتاً. يرجى الانتظار (${formatLockoutTime(lockoutRemaining)})`, 'warning');
      return;
    }

    if (valToTest.length < 4) {
      triggerShake();
      onShowToast('الرمز يجب أن يكون 4 أرقام على الأقل', 'error');
      return;
    }

    if (isConfigured) {
      setIsLoading(true);
      const success = await onUnlock(valToTest);
      setIsLoading(false);

      if (success) {
        setIsSuccess(true);
        // Reset security failed counters
        setFailedAttempts(0);
        safeStorage.removeItem(ATTEMPTS_KEY);
        safeStorage.removeItem(LOCKOUT_KEY);
        previousFailedPinsRef.current = [];
        keyPressTimestampsRef.current = [];
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(30);
          } catch {}
        }
      } else {
        triggerShake();
        setPin('');
        const currentTimestamps = [...keyPressTimestampsRef.current];
        keyPressTimestampsRef.current = [];

        // Smart Child / Accidental Mashing Detection
        const analysis = checkIsChildOrSpam(valToTest, currentTimestamps, previousFailedPinsRef.current);
        if (analysis.isSpam) {
          setShowChildShield(true);
          onShowToast('تم تفعيل الدرع', 'warning');
          return;
        }

        // Legitimate deliberate wrong attempt:
        previousFailedPinsRef.current.push(valToTest);
        if (previousFailedPinsRef.current.length > 5) {
          previousFailedPinsRef.current = previousFailedPinsRef.current.slice(-5);
        }

        const newCount = failedAttempts + 1;
        setFailedAttempts(newCount);
        safeStorage.setItem(ATTEMPTS_KEY, newCount.toString());

        // Check if final destruction (50 attempts)
        if (newCount >= 50) {
          safeStorage.removeItem(ATTEMPTS_KEY);
          safeStorage.removeItem(LOCKOUT_KEY);
          if (onPanicWipe) {
            await onPanicWipe();
          }
          onShowToast('تم إتلاف ومسح بيانات الخزنة ذاتياً لحمايتها بعد 50 محاولة اختراق متكررة', 'error');
          return;
        }

        // Check if tier lockout reached (10, 20, 30, 40)
        if (newCount % 10 === 0) {
          const tierIdx = (newCount / 10) - 1;
          const tier = TIERS[tierIdx];
          const lockUntil = Date.now() + tier.durationSeconds * 1000;
          safeStorage.setItem(LOCKOUT_KEY, lockUntil.toString());
          setLockoutRemaining(tier.durationSeconds);
          onShowToast(`تم تجاوز 10 محاولات خاطئة. تم قفل الخزنة مؤقتاً لمدة ${tier.name}`, 'warning');
        } else {
          const tierIdx = Math.floor(newCount / 10);
          const tier = TIERS[tierIdx];
          const remaining = 10 - (newCount % 10);
          if (tierIdx === 4) {
            onShowToast(`تحذير بالغ الخطورة: الرمز غير صحيح! تبقت ${remaining} محاولات قبل حذف البيانات المشفرة نهائياً!`, 'error');
          } else {
            onShowToast(`الرمز غير صحيح. المحاولة ${newCount % 10} من 10 (تبقى ${remaining} محاولات قبل القفل لمدة ${tier.name})`, 'error');
          }
        }
      }
    } else {
      // Setting up new PIN
      if (step === 'enter') {
        setStep('confirm');
      } else {
        if (pin === valToTest) {
          const recKey = generateRecoveryKey();
          setGeneratedRecoveryKey(recKey);
          setPendingSetupPin(pin);
          setShowKeySetupModal(true);
        } else {
          triggerShake();
          onShowToast('الرموز غير متطابقة، أعد تأكيد الرمز', 'error');
          setConfirmPin('');
        }
      }
    }
  }, [lockoutRemaining, isConfigured, onUnlock, failedAttempts, onPanicWipe, onShowToast, triggerShake, step, pin]);

  const handleSubmit = useCallback((e?: React.FormEvent) => {
    e?.preventDefault();
    const currentVal = step === 'enter' ? pin : confirmPin;
    submitPin(currentVal);
  }, [step, pin, confirmPin, submitPin]);

  const handleKeypadPress = useCallback((val: string) => {
    if (isLoading || isSuccess || lockoutRemaining > 0) return;
    setActiveKeyPressed(val);
    setTimeout(() => setActiveKeyPressed(null), 150);

    // Record keypress timestamp for smart speed analysis
    keyPressTimestampsRef.current.push(Date.now());
    if (keyPressTimestampsRef.current.length > 10) {
      keyPressTimestampsRef.current = keyPressTimestampsRef.current.slice(-10);
    }

    if (val === 'C') {
      if (step === 'enter') {
        setPin((prev) => prev.slice(0, -1));
      } else {
        setConfirmPin((prev) => prev.slice(0, -1));
      }
      return;
    }

    if (val === 'OK') {
      return;
    }

    if (isConfigured) {
      if (pin.length < targetPinLength) {
        const nextVal = pin + val;
        const insertedIdx = pin.length;
        setPin(nextVal);
        setLastPushedIndex(insertedIdx);
        setTimeout(() => setLastPushedIndex(null), 200);

        if (nextVal.length === targetPinLength) {
          autoSubmitTimerRef.current = setTimeout(() => {
            autoSubmitTimerRef.current = null;
            submitPin(nextVal);
          }, 100);
        }
      }
    } else {
      if (step === 'enter') {
        if (pin.length < 8) {
          const nextVal = pin + val;
          const insertedIdx = pin.length;
          setPin(nextVal);
          setLastPushedIndex(insertedIdx);
          setTimeout(() => setLastPushedIndex(null), 200);
        }
      } else {
        const expectedLen = pin.length || targetPinLength;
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
            }, 100);
          }
        }
      }
    }
  }, [isLoading, isSuccess, lockoutRemaining, isConfigured, pin, targetPinLength, step, confirmPin, submitPin]);

  // Support direct keyboard input for desktop users
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLoading || isSuccess || lockoutRemaining > 0) return;

      // If typing in any input/textarea or if any modal is open, do not intercept keystrokes for PIN
      const isTargetInput = (e.target as HTMLElement)?.tagName === 'INPUT' ||
        (e.target as HTMLElement)?.tagName === 'TEXTAREA' ||
        (e.target as HTMLElement)?.isContentEditable;

      if (showRecoveryModal || showKeySetupModal || showSkipConfirm || showChildShield || isTargetInput) {
        if (e.key === 'Escape' && !isTargetInput) {
          if (showSkipConfirm) setShowSkipConfirm(false);
          if (showChildShield) setShowChildShield(false);
          if (showRecoveryModal) setShowRecoveryModal(false);
          if (showKeySetupModal) setShowKeySetupModal(false);
        }
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        handleKeypadPress(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleKeypadPress('C');
      } else if (e.key === 'Enter') {
        setActiveKeyPressed('OK');
        setTimeout(() => setActiveKeyPressed(null), 150);
        handleSubmit();
      } else if (e.key === 'Escape') {
        if (onCancel) {
          onCancel();
        } else if (step === 'confirm') {
          setStep('enter');
          setConfirmPin('');
        } else {
          setPin('');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeypadPress, handleSubmit, isLoading, isSuccess, lockoutRemaining, step, showSkipConfirm, showChildShield, showRecoveryModal, showKeySetupModal, onCancel]);

  const currentBuffer = step === 'enter' ? pin : confirmPin;
  const canSubmit = currentBuffer.length >= 4;
  const cellCount = isConfigured
    ? targetPinLength
    : step === 'enter'
    ? Math.max(4, Math.min(8, currentBuffer.length + (currentBuffer.length < 8 ? 1 : 0)))
    : pin.length || targetPinLength;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 w-screen h-[100dvh] z-[9999] flex flex-col items-center justify-center p-3 sm:p-6 bg-slate-50 dark:bg-[#020617] select-none touch-none overscroll-none overflow-y-auto hide-scrollbar"
    >
      {/* Optional cancel button */}
      {onCancel && (
        <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-20">
          <CloseButton onClick={onCancel} tooltipContent="إلغاء والعودة" />
        </div>
      )}

      <motion.div
        animate={
          isShaking
            ? { x: [-12, 12, -8, 8, -4, 4, 0] }
            : undefined
        }
        transition={{ duration: 0.45, ease: 'easeInOut' }}
        className={`w-full max-w-[325px] sm:max-w-[350px] flex flex-col items-center justify-center text-center relative my-auto select-none overflow-visible z-10 px-4 py-2 sm:px-6 animate-fade-slide-up ${
          !isConfigured && step === 'confirm' ? 'pin-frosted-container py-5' : ''
        }`}
      >
        {/* Proportional Security Shield Icon */}
        <div className="relative mb-3 pt-0.5">
          <motion.div
            animate={{
              scale: isSuccess ? 1.08 : activeKeyPressed ? 1.04 : 1,
            }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className={`flex items-center justify-center relative transition-all duration-300 ${
              isSuccess
                ? 'text-emerald-400'
                : isError
                ? 'text-rose-400'
                : lockoutRemaining > 0
                ? 'text-amber-400'
                : 'text-indigo-400'
            }`}
          >
            {isSuccess ? (
              <motion.div
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 450, damping: 18 }}
              >
                <ShieldCheck className="w-10 h-10 sm:w-12 sm:h-12 stroke-[2]" />
              </motion.div>
            ) : lockoutRemaining > 0 ? (
              <Clock className="w-10 h-10 sm:w-12 sm:h-12 stroke-[2] animate-pulse" />
            ) : (
              <Lock className="w-10 h-10 sm:w-12 sm:h-12 stroke-[1.8]" />
            )}
          </motion.div>
        </div>

        {/* Title */}
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-wide mb-1">
          {isSuccess
            ? 'تم التحقق بنجاح!'
            : lockoutRemaining > 0
            ? 'الخزنة مقفلة مؤقتاً'
            : isConfigured
            ? 'فك تشفير الخزنة'
            : step === 'enter'
            ? 'تعيين رمز الحماية'
            : 'تأكيد رمز الحماية'}
        </h2>

        {/* Subtitle */}
        <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mb-3.5 max-w-[270px] leading-relaxed">
          {isSuccess
            ? 'تم فك تشفير البيانات وفتح الخزنة بنجاح'
            : lockoutRemaining > 0
            ? 'يرجى الانتظار لحماية البيانات المشفرة'
            : isConfigured
            ? 'أدخل رمز الـ PIN الخاص بك لفتح الخزنة'
            : step === 'enter'
            ? 'عيّن رمز دخول مكوّن من 4 أرقام أو أكثر'
            : 'أعد إدخال نفس الرمز لتأكيده بدقة'}
        </p>

        {/* Step indicator for initial setup */}
        {!isConfigured && (
          <div className="flex items-center gap-1.5 mb-3">
            <span
              className={`h-1.5 rounded-full transition-all duration-250 ${
                step === 'enter' ? 'w-7 bg-indigo-500 dark:bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.7)]' : 'w-2.5 bg-slate-300 dark:bg-slate-700'
              }`}
            />
            <span
              className={`h-1.5 rounded-full transition-all duration-250 ${
                step === 'confirm' ? 'w-7 bg-indigo-500 dark:bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.7)]' : 'w-2.5 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          </div>
        )}

        {/* Active Lockout Timer Banner */}
        {lockoutRemaining > 0 && (
          <div className="w-full mb-3.5 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col items-center text-center">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-xs mb-1">
              <Clock className="w-3.5 h-3.5 animate-spin text-amber-500 dark:text-amber-400" />
              <span>إيقاف مؤقت لحماية البيانات</span>
            </div>
            <div className="font-mono text-2xl font-black text-amber-600 dark:text-amber-300 tracking-wider my-0.5 dir-ltr">
              {formatLockoutTime(lockoutRemaining)}
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-200/80 leading-relaxed mt-0.5">
              تم استنفاد 10 محاولات خاطئة. يرجى الانتظار حتى انتهاء العد التنازلي لإعادة المحاولة.
            </p>
          </div>
        )}

        {/* Attempt Warning Badge when NOT locked out */}
        {lockoutRemaining <= 0 && isConfigured && failedAttempts > 0 && (
          <div className="w-full mb-3 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between text-[11px] text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-1 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
              {Math.floor(failedAttempts / 10) === 4
                ? `🚨 تبقت ${10 - (failedAttempts % 10)} محاولات قبل الحذف النهائي!`
                : `المحاولة ${failedAttempts % 10} من 10`}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              القفل التالي: {TIERS[Math.floor(failedAttempts / 10)]?.name}
            </span>
          </div>
        )}

        {/* Semi-transparent and Blurry Frosted Password / PIN Input Box */}
        <div className="w-full flex items-center justify-center mb-5 mt-1">
          <div
            className={`flex items-center justify-center gap-3.5 sm:gap-4 px-6 py-2.5 sm:px-7 sm:py-3 rounded-2xl backdrop-blur-md transition-all duration-300 ${
              isSuccess
                ? 'bg-emerald-500/10 border border-emerald-500/35 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                : isError
                ? 'bg-rose-500/10 border border-rose-500/35 shadow-[0_0_16px_rgba(244,63,94,0.2)]'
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
                      : 'rgba(148, 163, 184, 0.2)',
                    borderColor: isSuccess
                      ? '#34d399'
                      : isError
                      ? '#fb7185'
                      : isFilled
                      ? '#818cf8'
                      : isCurrent
                      ? 'rgba(99, 102, 241, 0.65)'
                      : 'rgba(148, 163, 184, 0.4)',
                    boxShadow: isSuccess
                      ? '0 0 16px rgba(16, 185, 129, 0.8), 0 0 4px rgba(16, 185, 129, 1)'
                      : isError
                      ? '0 0 16px rgba(244, 63, 94, 0.8), 0 0 4px rgba(244, 63, 94, 1)'
                      : isFilled
                      ? '0 0 14px rgba(99, 102, 241, 0.75), 0 0 4px rgba(129, 140, 248, 0.9)'
                      : isCurrent
                      ? '0 0 10px rgba(99, 102, 241, 0.4)'
                      : 'none',
                  }}
                  transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                  className="w-4 h-4 rounded-full border-2 transition-colors select-none"
                />
              );
            })}
          </div>
        </div>

        {/* Tactile Smooth Keypad */}
        <div className="grid grid-cols-3 gap-3 sm:gap-3.5 w-full mb-3.5 max-w-[285px] sm:max-w-[305px]" dir="ltr">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((key) => {
            const isOk = key === 'OK';
            const isClear = key === 'C';
            const keyStr = key.toString();
            const isPressed = activeKeyPressed === keyStr;
            const isButtonDisabled = isLoading || isSuccess || lockoutRemaining > 0;

            return (
              <motion.button
                key={key}
                type="button"
                whileHover={{ scale: isButtonDisabled ? 1 : 1.03 }}
                whileTap={{ scale: isButtonDisabled ? 1 : 0.93 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                onClick={() => {
                  if (isOk) handleSubmit();
                  else handleKeypadPress(keyStr);
                }}
                disabled={isButtonDisabled}
                className={`h-12 sm:h-13.5 rounded-2xl text-xl sm:text-2xl font-bold flex items-center justify-center relative select-none cursor-pointer transition-all duration-150 ${
                  isPressed ? 'scale-95 ring-2 ring-indigo-400/50' : ''
                } ${
                  isOk
                    ? canSubmit && lockoutRemaining <= 0
                      ? 'bg-gradient-to-tr from-indigo-600 via-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white border border-indigo-400/60 shadow-[0_0_18px_rgba(99,102,241,0.45)]'
                      : 'bg-slate-100 dark:bg-white/[0.02] text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-white/5 cursor-not-allowed opacity-40'
                    : isClear
                    ? 'bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/90 dark:bg-white/[0.04] dark:hover:bg-rose-950/40 dark:active:bg-rose-900/50 dark:text-slate-400 dark:hover:text-rose-400 dark:border-white/10 dark:hover:border-rose-500/30'
                    : 'bg-white hover:bg-slate-100/90 text-slate-900 border border-slate-200/90 shadow-xs dark:bg-white/[0.05] dark:hover:bg-white/[0.09] dark:active:bg-indigo-600/25 dark:text-white dark:border-white/10 dark:hover:border-indigo-400/30 dark:shadow-sm'
                } ${isButtonDisabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                {isOk ? (
                  <Check className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
                ) : isClear ? (
                  <Delete className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
                ) : (
                  <span>{key}</span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Skip button for initial setup */}
        {!isConfigured && (
          <button
            type="button"
            onClick={() => setShowSkipConfirm(true)}
            disabled={isLoading || isSuccess}
            className="mt-1 px-4 py-2 rounded-xl bg-white/80 hover:bg-slate-100 text-slate-700 hover:text-rose-600 border border-slate-200/90 shadow-2xs dark:bg-white/[0.03] dark:hover:bg-white/[0.06] dark:text-slate-400 dark:hover:text-rose-300 dark:border-white/10 dark:hover:border-rose-500/30 transition-all duration-200 flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-95 group select-none min-h-[40px]"
          >
            <Unlock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover:text-rose-500 dark:group-hover:text-rose-400 transition-colors" />
            <span>متابعة بدون رمز سري (تخطي)</span>
          </button>
        )}

        {/* Emergency Recovery Key Link when configured (Pure recovery, no panic wipe) */}
        {isConfigured && onRecoveryUnlock && (
          <button
            type="button"
            onClick={() => {
              setPin('');
              setConfirmPin('');
              setShowRecoveryModal(true);
            }}
            disabled={isLoading || isSuccess}
            className="mt-1 text-slate-700 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 select-none py-2 px-4 rounded-xl bg-white/60 hover:bg-slate-100 border border-slate-200/80 shadow-2xs dark:bg-transparent dark:hover:bg-white/[0.04] dark:border-transparent dark:hover:border-white/10 active:scale-95 min-h-[40px]"
          >
            <KeyRound className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>استرداد الخزنة بمفتاح الطوارئ</span>
          </button>
        )}

        {/* Security Warning Confirmation Modal for Skipping */}
        <AnimatePresence>
          {showSkipConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 flex items-center justify-center p-4 modal-overlay"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 8 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 8 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="w-full max-w-[280px] modal-glass-card border border-rose-500/35 rounded-2xl p-4 text-center relative overflow-hidden"
              >
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center mx-auto mb-2.5">
                  <AlertTriangle className="w-5 h-5 stroke-[2]" />
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                  تحذير أمني قبل المتابعة
                </h3>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mb-4 font-normal">
                  الدخول بدون رمز سري يعني عدم تشفير بياناتك محلياً، وسيتمكن أي شخص يستخدم هذا الجهاز من الاطلاع على حساباتك وسجلاتك.
                </p>

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={async () => {
                      setShowSkipConfirm(false);
                      setIsLoading(true);
                      await onSetup('0000', true);
                      setIsLoading(false);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 active:scale-98 text-white text-xs font-semibold border border-rose-400/30 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>تأكيد الدخول بدون حماية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSkipConfirm(false)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-white/5 dark:hover:bg-white/10 active:scale-98 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-medium border border-slate-200 dark:border-white/10 transition-all cursor-pointer"
                  >
                    الرجوع وتعيين رمز الحماية
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Child & Key-Mashing Smart Protection Shield Modal */}
      <AnimatePresence>
        {showChildShield && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[210] flex items-center justify-center p-4 modal-overlay backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 10, z: 0 }}
              animate={{ scale: 1, opacity: 1, y: 0, z: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 10, z: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
              className="w-full max-w-[300px] rounded-3xl bg-white dark:bg-slate-900/95 border border-cyan-500/30 dark:border-cyan-500/40 p-5 text-center relative overflow-hidden shadow-2xl select-none"
              dir="rtl"
            >
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950/80 border border-cyan-300 dark:border-cyan-400/40 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto mb-3 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                <ShieldCheck className="w-6 h-6 stroke-[2]" />
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center justify-center gap-1.5">
                <span>تم تفعيل الدرع</span>
                <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
              </h3>

              <div className="w-full relative">
                <button
                  type="button"
                  onMouseDown={startHold}
                  onMouseUp={cancelHold}
                  onMouseLeave={cancelHold}
                  onTouchStart={startHold}
                  onTouchEnd={cancelHold}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold transition-all relative overflow-hidden active:scale-98 shadow-md cursor-pointer select-none"
                >
                  {/* Progress Fill */}
                  <div
                    className="absolute inset-0 bg-emerald-500/40 transition-all duration-75 pointer-events-none"
                    style={{ width: `${holdProgress}%` }}
                  />
                  <span className="relative z-10">
                    {holdProgress > 0 ? `جاري الفك (${holdProgress}%)...` : 'اضغط مطولاً لمدة 3 ثوانٍ للفك'}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emergency Recovery Key Modal (Only recovery key, no manual panic wipe) */}
      {onRecoveryUnlock && (
        <EmergencyRecoveryModal
          isOpen={showRecoveryModal}
          onClose={() => setShowRecoveryModal(false)}
          onVerifyKey={onVerifyRecoveryKey}
          onRecoverWithKey={onRecoveryUnlock}
          onShowToast={onShowToast}
        />
      )}

      {/* Recovery Key Setup Modal */}
      {generatedRecoveryKey && (
        <RecoveryKeyDisplayModal
          isOpen={showKeySetupModal}
          recoveryKey={generatedRecoveryKey}
          isInitialSetup={true}
          onClose={() => setShowKeySetupModal(false)}
          onConfirm={async () => {
            setShowKeySetupModal(false);
            setIsLoading(true);
            setIsSuccess(true);
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
              try {
                navigator.vibrate([30, 20, 30]);
              } catch {}
            }
            await onSetup(pendingSetupPin || pin, false, generatedRecoveryKey);
            setIsLoading(false);
            onShowToast('تم تشفير بياناتك وقفل الخزنة وتعيين مفتاح الطوارئ بنجاح', 'success');
          }}
          onShowToast={onShowToast}
        />
      )}
    </motion.div>
  );
};
