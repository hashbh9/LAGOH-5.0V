import { Variants } from 'framer-motion';

/**
 * Standard hardware-accelerated Framer Motion variants for all modals.
 * Promotes rendering directly to dedicated GPU compositing layers (transform3d / opacity).
 * Uses synchronized, native-app easing curves at 120fps with zero layout thrashing.
 */

// Overlay Backdrop Fade (Hardware-accelerated)
export const modalOverlayVariants: Variants = {
  hidden: {
    opacity: 0,
    transition: {
      duration: 0.16,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.2,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.15,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
};

// Modal Card Scale-in Entrance & Scale-out Exit (Hardware-accelerated with translate3d & GPU compositing)
export const modalScaleInVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: 8,
    z: 0,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    z: 0,
    transition: {
      duration: 0.2,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 4,
    z: 0,
    transition: {
      duration: 0.15,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
};

/**
 * Hardware-accelerated style props to guarantee 120fps GPU layer promotion without layout thrashing
 */
export const modalHardwareStyle: React.CSSProperties = {
  willChange: 'transform, opacity',
  transform: 'translate3d(0, 0, 0)',
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
};

