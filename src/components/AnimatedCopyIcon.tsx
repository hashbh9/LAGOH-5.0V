import React from 'react';
import { Copy } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface AnimatedCopyIconProps {
  isCopied: boolean;
  size?: number;
  className?: string;
  copyIconClassName?: string;
  checkIconClassName?: string;
}

export const AnimatedCopyIcon: React.FC<AnimatedCopyIconProps> = ({
  isCopied,
  size = 14,
  className = 'flex items-center justify-center shrink-0',
  copyIconClassName = 'text-slate-400',
  checkIconClassName = 'text-emerald-500',
}) => {
  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        {isCopied ? (
          <motion.div
            key="svg-check"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={`flex items-center justify-center ${checkIconClassName}`}
          >
            {/* SVG Path Stroke Drawing Checkmark Animation */}
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <motion.path
                d="M4.5 12.5L9.5 17.5L19.5 6.5"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                exit={{ pathLength: 0, opacity: 0 }}
                transition={{
                  pathLength: {
                    type: 'spring',
                    duration: 0.35,
                    bounce: 0.05,
                  },
                  opacity: { duration: 0.08 },
                }}
              />
            </svg>
          </motion.div>
        ) : (
          <motion.div
            key="copy"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.12 }}
            className={`flex items-center justify-center ${copyIconClassName}`}
          >
            <Copy strokeWidth={1.8} style={{ width: size, height: size }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
