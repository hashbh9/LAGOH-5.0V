import React, { useEffect, useRef, useCallback, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  PanInfo,
  useMotionValue,
  animate,
  Variants,
} from 'framer-motion';

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

interface ToastCardProps {
  toast: ToastMessage;
  onClose: () => void;
}

/**
 * High-Bounce Spring Entrance:
 * Fast drop with joyful, tactile overshoot and spring settle
 */
const toastEntranceVariants: Variants = {
  initial: {
    y: -85,
    scale: 0.82,
    opacity: 0,
  },
  animate: {
    y: 0,
    scale: 1,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 460,
      damping: 16,
      mass: 0.7,
    },
  },
  exit: {
    y: -40,
    scale: 0.85,
    opacity: 0,
    transition: {
      duration: 0.16,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
};

const stripEmojis = (text: string): string => {
  if (!text) return '';
  return text
    .replace(
      /(\p{Extended_Pictographic}|\p{Emoji_Presentation}|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{200D}\u{20E3}])/gu,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const toastConfig = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    borderColor: 'border-emerald-300 dark:border-emerald-700',
    borderDragColor: 'border-emerald-500 dark:border-emerald-400',
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-amber-500 dark:text-amber-400',
    borderColor: 'border-amber-300 dark:border-amber-700',
    borderDragColor: 'border-amber-500 dark:border-amber-400',
  },
  error: {
    icon: AlertCircle,
    iconColor: 'text-rose-500 dark:text-rose-400',
    borderColor: 'border-rose-300 dark:border-rose-700',
    borderDragColor: 'border-rose-500 dark:border-rose-400',
  },
  info: {
    icon: Info,
    iconColor: 'text-sky-500 dark:text-sky-400',
    borderColor: 'border-sky-300 dark:border-sky-700',
    borderDragColor: 'border-sky-500 dark:border-sky-400',
  },
};

/**
 * ToastCard Component:
 * - 100% Solid Opaque Background (Zero transparency)
 * - Single direct motion.div (No ghost wrapper or lingering rectangle)
 * - Solid non-deforming structure (No stretching or warping)
 * - Juicy, tactile spring bounce on entrance & elastic snap-back on release
 * - Satisfying flick/yeet dismiss
 */
const ToastCard: React.FC<ToastCardProps> = ({ toast, onClose }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  // Direct GPU Motion Values for translation & rotation
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const scale = useMotionValue(1);
  const opacity = useMotionValue(1);

  const isDraggingRef = useRef(false);
  const isDismissingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const thresholdHapticFiredRef = useRef(false);

  // Subtle clean tilt following drag direction without distorting the shape
  useEffect(() => {
    const unsub = x.on('change', (latestX) => {
      if (!isDismissingRef.current) {
        rotate.set(latestX * 0.08);
      }
    });
    return () => unsub();
  }, [x, rotate]);

  // Haptic feedback helper
  const triggerHaptic = useCallback((pattern: number | number[] = 10) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      onClose();
    }, 3800);
  }, [clearTimer, onClose]);

  // Auto-dismiss countdown
  useEffect(() => {
    startTimer();
    return () => {
      clearTimer();
    };
  }, [toast.id, startTimer, clearTimer]);

  const handleDragStart = () => {
    isDraggingRef.current = true;
    setIsDragging(true);
    clearTimer();
    thresholdHapticFiredRef.current = false;
    triggerHaptic(12);
  };

  const handleDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const speed = Math.hypot(info.velocity.x, info.velocity.y);
    const isPastDismissThreshold =
      Math.abs(info.offset.x) > 100 ||
      info.offset.y < -65 ||
      info.offset.y > 90 ||
      speed > 450;

    if (isPastDismissThreshold && !thresholdHapticFiredRef.current) {
      triggerHaptic(15);
      thresholdHapticFiredRef.current = true;
    } else if (!isPastDismissThreshold && thresholdHapticFiredRef.current) {
      thresholdHapticFiredRef.current = false;
    }
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    isDraggingRef.current = false;
    setIsDragging(false);

    if (isDismissingRef.current) return;

    const ox = info.offset.x;
    const oy = info.offset.y;
    const vx = info.velocity.x;
    const vy = info.velocity.y;
    const speed = Math.hypot(vx, vy);
    const dist = Math.hypot(ox, oy);

    const isFlickFast = speed > 400 && dist > 15;
    const isFarX = Math.abs(ox) > 95 || Math.abs(vx) > 340;
    const isFarUp = oy < -60 || vy < -340;
    const isFarDown = oy > 85 || vy > 340;

    const shouldDismiss = isFlickFast || isFarX || isFarUp || isFarDown;

    if (shouldDismiss) {
      // Flick to dismiss: launch away cleanly with spin and fade
      isDismissingRef.current = true;
      clearTimer();
      triggerHaptic([10, 25]);

      const throwAngle = Math.atan2(vy || oy, vx || ox);
      const projDistance = Math.max(speed * 0.42, 550);
      const destX = x.get() + Math.cos(throwAngle) * projDistance;
      const destY = y.get() + Math.sin(throwAngle) * projDistance;
      const currentRotate = rotate.get();
      const destRotate = currentRotate + (vx >= 0 ? 60 : -60);

      Promise.all([
        animate(x, destX, { duration: 0.26, ease: [0.2, 0.9, 0.3, 1] }),
        animate(y, destY, { duration: 0.26, ease: [0.2, 0.9, 0.3, 1] }),
        animate(rotate, destRotate, { duration: 0.26, ease: 'easeOut' }),
        animate(scale, 0.75, { duration: 0.26, ease: 'easeOut' }),
        animate(opacity, 0, { duration: 0.2, ease: 'easeOut' }),
      ]).then(() => {
        onClose();
      });
      return;
    }

    // Elastic Snap-Back Rebound:
    // Snaps back immediately to center with delightful spring oscillations
    triggerHaptic(8);
    thresholdHapticFiredRef.current = false;

    animate(x, 0, { type: 'spring', stiffness: 480, damping: 16 });
    animate(y, 0, { type: 'spring', stiffness: 480, damping: 16 });
    animate(rotate, 0, { type: 'spring', stiffness: 480, damping: 16 });
    animate(scale, 1, { type: 'spring', stiffness: 480, damping: 16 });

    startTimer();
  };

  const handleTap = () => {
    if (isDraggingRef.current || isDismissingRef.current) return;
    triggerHaptic(10);
    clearTimer();
    isDismissingRef.current = true;
    animate(opacity, 0, { duration: 0.16 });
    animate(scale, 0.85, { duration: 0.16 });
    animate(y, -26, { duration: 0.16, ease: 'easeIn' }).then(() => {
      onClose();
    });
  };

  const currentTheme = toastConfig[toast.type] || toastConfig.info;
  const Icon = currentTheme.icon;
  const displayText = stripEmojis(toast.text);

  return (
    <motion.div
      ref={cardRef}
      dir="rtl"
      variants={toastEntranceVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      drag
      dragElastic={0.8}
      whileTap={{ scale: 0.98 }}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      onTap={handleTap}
      style={{
        x,
        y,
        rotate,
        scale,
        opacity,
        transformPerspective: 1000,
        backfaceVisibility: 'hidden',
        willChange: 'transform, opacity',
      }}
      className={`toast-item pointer-events-auto touch-none relative flex items-center gap-2.5 py-2.5 px-4 sm:px-5 rounded-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border shadow-xl shadow-black/10 dark:shadow-black/50 select-none cursor-grab active:cursor-grabbing w-fit max-w-[92vw] sm:max-w-[440px] transform-gpu transition-colors duration-150 [-webkit-tap-highlight-color:transparent] ${
        isDragging
          ? currentTheme.borderDragColor
          : currentTheme.borderColor
      }`}
    >
      {/* Icon: pure icon without geometric container or background box */}
      <Icon
        className={`w-5 h-5 shrink-0 ${currentTheme.iconColor} stroke-[2.2] pointer-events-none transition-transform duration-150 ${
          isDragging ? 'scale-110' : 'scale-100'
        }`}
      />

      {/* Message Text: clean without emojis */}
      <span className="font-medium text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 flex-1 text-right select-none leading-snug py-0.5 whitespace-normal pointer-events-none">
        {displayText}
      </span>
    </motion.div>
  );
};

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  return (
    <div className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-[99999] pointer-events-none flex justify-center items-center w-full max-w-[92vw] sm:max-w-[440px] px-2">
      <AnimatePresence mode="wait">
        {toast && <ToastCard key={toast.id} toast={toast} onClose={onClose} />}
      </AnimatePresence>
    </div>
  );
};

// Aliases for convenient importing as NotificationToast
export const NotificationToast = Toast;
export default Toast;


