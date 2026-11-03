import { Transition, Variants } from 'framer-motion';

/**
 * Standardized, instant and smooth motion presets for Lagoh Vault.
 * Tuned for 120 FPS high-responsiveness (~0.14s - 0.18s) with zero sluggish delays.
 */

// Universal smooth instant transitions
export const smoothEase: Transition = {
  duration: 0.16,
  ease: [0.16, 1, 0.3, 1],
};

export const springPhysics: Transition = {
  type: 'spring',
  stiffness: 450,
  damping: 30,
  mass: 0.6,
};

export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 28,
  mass: 0.5,
};

export const springGentle: Transition = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1],
};

// Modal Animation Variants (immediate pop-in without lag, hardware-accelerated 120fps)
export const modalBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { 
    opacity: 1, 
    transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
  },
  exit: { 
    opacity: 0, 
    transition: { duration: 0.14, ease: [0.25, 0.1, 0.25, 1] }
  },
};

export const modalDialogVariants: Variants = {
  initial: { scale: 0.98, opacity: 0, y: 6, z: 0 },
  animate: { 
    scale: 1, 
    opacity: 1, 
    y: 0,
    z: 0,
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
  },
  exit: { 
    scale: 0.98, 
    opacity: 0, 
    y: 4,
    z: 0,
    transition: { duration: 0.14, ease: [0.25, 0.1, 0.25, 1] },
  },
};

// Main Tab switching transitions (Debts <-> Vault)
export const pageTransitionVariants: Variants = {
  initial: (direction: number = 1) => ({
    opacity: 0,
    x: direction > 0 ? 8 : -8,
  }),
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.16,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: (direction: number = 1) => ({
    opacity: 0,
    x: direction > 0 ? -8 : 8,
    transition: {
      duration: 0.12,
      ease: 'easeIn',
    },
  }),
};

// Staggered lists & grids container - ultra fast cascade
export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.012,
      delayChildren: 0,
    },
  },
};

// Staggered child item
export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 4 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.16,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

// Card / List item entrance and exit
export const cardListItemVariants: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
  },
  exit: { 
    opacity: 0, 
    y: -3,
    transition: { duration: 0.12, ease: 'easeIn' },
  },
};
