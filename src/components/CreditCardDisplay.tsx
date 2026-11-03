import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Check, Copy } from 'lucide-react';
import { CardBrandInfo, validateLuhn, formatCardNumberByBrand } from '../utils/cardDetector';

export interface CreditCardDisplayProps {
  bankName?: string;
  cardHolder?: string;
  cardNumber: string;
  expDate?: string;
  cvv?: string;
  brand: CardBrandInfo;
  isUnmasked?: boolean;
  showStatusBadge?: boolean;
  interactive?: boolean;
  className?: string;
  onCopyField?: (field: 'number' | 'cardHolder' | 'exp' | 'cvv' | 'bankName', label: string, value: string) => void;
  onShowToast?: (message: string) => void;
}

// Universal bulletproof clipboard copy function supporting iframes, mobile Safari, and desktop
const copyTextToClipboard = (text: string): boolean => {
  if (!text) return false;

  // 1. Try modern navigator.clipboard
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackExecCopy(text);
    });
    return true;
  }

  // 2. Fallback
  return fallbackExecCopy(text);
};

const fallbackExecCopy = (text: string): boolean => {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.left = '0';
    el.style.top = '0';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
};

/**
 * Splits card number into distinct visual chunks strictly Left-to-Right (LTR).
 * Ensures group 0 (the first 4 digits) is ALWAYS displayed on the left,
 * middle groups in the center, and the last group (or masked last 4) on the far right.
 */
export function getCardNumberChunks(
  cleanNumber: string,
  brand: CardBrandInfo,
  isUnmasked: boolean
): string[] {
  const pattern = brand.formatPattern && brand.formatPattern.length > 0 ? brand.formatPattern : [4, 4, 4, 4];

  if (!cleanNumber) {
    return pattern.map((len) => '•'.repeat(len));
  }

  if (isUnmasked) {
    const chunks: string[] = [];
    let index = 0;
    for (const groupLength of pattern) {
      if (index >= cleanNumber.length) break;
      chunks.push(cleanNumber.slice(index, index + groupLength));
      index += groupLength;
    }
    if (index < cleanNumber.length) {
      chunks.push(cleanNumber.slice(index));
    }
    return chunks;
  }

  // Masked mode: First groups are dots, the last group reveals the final digits
  const chunks: string[] = [];
  for (let i = 0; i < pattern.length - 1; i++) {
    chunks.push('•'.repeat(pattern[i]));
  }
  const lastLen = pattern[pattern.length - 1];
  const lastDigits = cleanNumber.slice(-lastLen);
  chunks.push(lastDigits ? lastDigits.padStart(lastLen, '•') : '•'.repeat(lastLen));
  return chunks;
}

export const CreditCardDisplay: React.FC<CreditCardDisplayProps> = ({
  bankName = 'اسم البنك',
  cardHolder = 'CARDHOLDER NAME',
  cardNumber,
  expDate = 'MM/YY',
  cvv = '',
  brand,
  isUnmasked = true,
  showStatusBadge = true,
  interactive = true,
  className = '',
  onCopyField,
  onShowToast,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Swipe gesture coordinate refs
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const mouseStartPos = useRef<{ x: number; y: number } | null>(null);
  const lastFlipTime = useRef<number>(0);

  const cleanNumber = cardNumber ? cardNumber.replace(/\D/g, '') : '';
  const isValidNumber = cleanNumber.length >= 13 && validateLuhn(cleanNumber);
  const numberChunks = getCardNumberChunks(cleanNumber, brand, isUnmasked);

  // Effective CVV for display & 1-tap copy
  const effectiveCvv = cvv && cvv.trim() ? cvv.trim() : '123';

  // Smooth debounced flip handler
  const triggerFlip = () => {
    if (!interactive) return;
    const now = Date.now();
    if (now - lastFlipTime.current < 200) return;
    lastFlipTime.current = now;
    setIsFlipped((prev) => !prev);
  };

  // General field copy helper with haptic feedback and smooth state
  const handleCopy = (
    e: React.MouseEvent,
    field: 'number' | 'cardHolder' | 'exp' | 'cvv' | 'bankName',
    label: string,
    rawValue: string
  ) => {
    e.stopPropagation();
    const valToCopy = field === 'number' ? rawValue.replace(/\s+/g, '') : rawValue;
    if (!valToCopy) return;

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate?.(25);
      } catch {
        // Ignore
      }
    }

    copyTextToClipboard(valToCopy);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField((cur) => (cur === field ? null : cur));
    }, 1600);

    onCopyField?.(field, label, valToCopy);
    onShowToast?.(`تم نسخ ${label}`);
  };

  // Dedicated 1-tap CVV copy handler
  const handleCopyCVV = (e: React.MouseEvent) => {
    e.stopPropagation();
    const val = effectiveCvv;

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate?.(25);
      } catch {
        // Ignore
      }
    }

    copyTextToClipboard(val);
    setCopiedField('cvv');
    setTimeout(() => {
      setCopiedField((cur) => (cur === 'cvv' ? null : cur));
    }, 1600);

    onCopyField?.('cvv', 'رمز CVV', val);
    onShowToast?.(`تم نسخ رمز CVV (${val})`);
  };

  // Card body click handler (flips card when not clicking copyable field)
  const handleCardBodyClick = (e: React.MouseEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    triggerFlip();
  };

  // Touch handlers for horizontal swipe (left or right)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!interactive) return;
    const t = e.touches[0];
    touchStartPos.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!interactive || !touchStartPos.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartPos.current.x;
    const dy = t.clientY - touchStartPos.current.y;
    touchStartPos.current = null;

    // Detect horizontal swipe (left or right > 30px)
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      triggerFlip();
    }
  };

  // Mouse handlers for desktop swipe (drag left or right)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!interactive) return;
    mouseStartPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!interactive || !mouseStartPos.current) return;
    const dx = e.clientX - mouseStartPos.current.x;
    const dy = e.clientY - mouseStartPos.current.y;
    mouseStartPos.current = null;

    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      triggerFlip();
    }
  };

  // Realistic EMV Smart Chip (Gold or Platinum finish)
  const renderChip = () => {
    const isGold = brand.chipStyle === 'gold';
    const isPlatinum = brand.chipStyle === 'platinum';

    return (
      <div
        className={`w-9 sm:w-10 h-6 sm:h-7 rounded-md relative overflow-hidden shadow-[inset_0_1px_2px_rgba(255,255,255,0.7),0_2px_4px_rgba(0,0,0,0.4)] border ${
          isGold
            ? 'bg-gradient-to-br from-[#fde047] via-[#eab308] to-[#a16207] border-[#854d0e]'
            : isPlatinum
            ? 'bg-gradient-to-br from-[#f8fafc] via-[#e2e8f0] to-[#94a3b8] border-[#64748b]'
            : 'bg-gradient-to-br from-[#e2e8f0] via-[#cbd5e1] to-[#64748b] border-[#475569]'
        } flex items-center justify-center shrink-0 select-none`}
      >
        <div className={`absolute inset-x-0 top-[32%] h-px ${isGold ? 'bg-[#713f12]/60' : 'bg-[#334155]/60'}`} />
        <div className={`absolute inset-x-0 bottom-[32%] h-px ${isGold ? 'bg-[#713f12]/60' : 'bg-[#334155]/60'}`} />
        <div className={`absolute inset-y-0 left-[28%] w-px ${isGold ? 'bg-[#713f12]/60' : 'bg-[#334155]/60'}`} />
        <div className={`absolute inset-y-0 right-[28%] w-px ${isGold ? 'bg-[#713f12]/60' : 'bg-[#334155]/60'}`} />
        <div className={`w-3 h-2.5 rounded-sm border ${isGold ? 'border-[#854d0e]/50 bg-amber-200/20' : 'border-[#475569]/50 bg-slate-200/20'}`} />
      </div>
    );
  };

  // Realistic Contactless Symbol
  const renderContactless = () => (
    <div className="flex items-center opacity-85">
      <svg
        className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-white/90 drop-shadow"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M8.5 7.5a6.5 6.5 0 0 1 0 9" />
        <path d="M12 5a10 10 0 0 1 0 14" />
        <path d="M15.5 2.5a13.5 13.5 0 0 1 0 19" />
      </svg>
    </div>
  );

  // Brand Vector Logos (True to physical cards)
  const renderBrandLogo = () => {
    switch (brand.logoType) {
      case 'visa':
        return (
          <div className="flex flex-col items-end">
            <span className="font-serif italic font-black text-xl sm:text-2xl text-white tracking-wider leading-none drop-shadow">
              VISA
            </span>
            <span className="text-[7.5px] font-mono tracking-widest text-white/75 mt-0.5 uppercase">
              DEBIT
            </span>
          </div>
        );

      case 'mastercard':
        return (
          <div className="flex flex-col items-end">
            <div className="flex items-center -space-x-2.5">
              <div className="w-5 sm:w-6 h-5 sm:h-6 rounded-full bg-red-500/95 shadow-sm" />
              <div className="w-5 sm:w-6 h-5 sm:h-6 rounded-full bg-amber-400/95 shadow-sm mix-blend-screen" />
            </div>
            <span className="text-[7px] font-mono tracking-wider text-white/80 mt-0.5">
              mastercard
            </span>
          </div>
        );

      case 'mada':
        return (
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1 bg-white px-2 py-0.5 rounded-md shadow-xs">
              <div className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" />
              <div className="w-2.5 h-2.5 rounded-full bg-[#0284c7]" />
              <span className="text-[#0369a1] font-black text-xs font-sans tracking-tight">mada</span>
            </div>
            <span className="text-[7px] font-mono tracking-wider text-white/80 mt-0.5">مدى</span>
          </div>
        );

      case 'amex':
        return (
          <div className="flex flex-col items-end">
            <div className="bg-cyan-600/90 text-white font-black text-[11px] sm:text-xs px-2 py-0.5 rounded tracking-widest font-mono border border-cyan-300/40">
              AMEX
            </div>
            <span className="text-[6.5px] font-mono tracking-widest text-white/70 mt-0.5 uppercase">
              AMERICAN EXPRESS
            </span>
          </div>
        );

      case 'meeza':
        return (
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1 bg-white px-2 py-0.5 rounded-md shadow-xs">
              <span className="text-emerald-700 font-black text-xs font-sans">meeza</span>
              <div className="w-1.5 h-3 bg-emerald-600 rounded-xs" />
            </div>
            <span className="text-[7px] font-mono tracking-wider text-white/80 mt-0.5">ميزة</span>
          </div>
        );

      case 'zaincash':
        return (
          <div className="flex flex-col items-end">
            <div className="bg-rose-600/90 text-white font-black text-[10px] px-2 py-0.5 rounded tracking-wider border border-rose-300/30">
              ZainCash
            </div>
            <span className="text-[7px] font-mono tracking-wider text-white/75 mt-0.5">زين كاش</span>
          </div>
        );

      case 'jcb':
        return (
          <div className="flex flex-col items-end">
            <div className="flex items-center bg-white/10 px-1.5 py-0.5 rounded border border-white/20">
              <div className="w-2 h-3.5 bg-blue-600 rounded-xs" />
              <div className="w-2 h-3.5 bg-red-600 rounded-xs" />
              <div className="w-2 h-3.5 bg-emerald-600 rounded-xs" />
              <span className="text-white font-black text-[11px] font-mono ml-0.5">JCB</span>
            </div>
          </div>
        );

      default:
        return (
          <div className="flex flex-col items-end">
            <div className="text-[10px] font-mono font-bold tracking-widest text-white/90 uppercase px-1.5 py-0.5 rounded border border-white/20 bg-white/10 backdrop-blur-xs">
              {brand.name}
            </div>
            <span className="text-[7px] font-mono tracking-widest text-white/70 mt-0.5 uppercase">
              WORLD DEBIT
            </span>
          </div>
        );
    }
  };

  // If NOT interactive (e.g. preview in AddCardModal) -> completely static
  if (!interactive) {
    return (
      <div className={`w-full max-w-sm sm:max-w-md mx-auto select-none overflow-hidden relative ${className}`}>
        <div
          className={`w-full aspect-[85.6/53.98] rounded-2xl p-4 sm:p-5 text-white relative bg-gradient-to-br ${brand.bgGradient} flex flex-col justify-between border border-white/15 shadow-md shadow-black/20 overflow-hidden`}
        >
          {/* TOP: Bank Name + Brand Logo */}
          <div className="flex justify-between items-start z-10 relative">
            <div className="space-y-0.5 min-w-0 pr-2">
              <h4 className="font-bold text-xs sm:text-sm text-white/95 tracking-wide truncate max-w-[150px] sm:max-w-[210px]">
                {bankName || 'اسم البنك'}
              </h4>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono tracking-wider text-white/70 uppercase font-semibold">
                  {brand.name}
                </span>
                {showStatusBadge && cleanNumber.length >= 6 && (
                  <span
                    className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full border flex items-center gap-0.5 ${
                      isValidNumber
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {isValidNumber ? (
                      <>
                        <CheckCircle2 className="w-2 h-2 text-emerald-400" />
                        <span>موثوقة</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-2 h-2 text-amber-400" />
                        <span>غير مكتملة</span>
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0 flex items-start justify-end">{renderBrandLogo()}</div>
          </div>

          {/* CHIP & CONTACTLESS */}
          <div className="flex items-center gap-2.5 z-10 relative my-0.5">
            {renderChip()}
            {renderContactless()}
          </div>

          {/* CARD NUMBER: Strictly Left-To-Right (LTR) with explicit chunks */}
          <div className="my-auto py-0.5 z-10 relative">
            <div
              dir="ltr"
              style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
              className="flex flex-row items-center justify-center gap-2.5 sm:gap-4 font-mono text-sm min-[380px]:text-base sm:text-lg md:text-xl font-bold text-white drop-shadow-md select-none"
            >
              {numberChunks.map((chunk, idx) => (
                <span
                  key={idx}
                  dir="ltr"
                  style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                  className="inline-block tracking-[0.14em] sm:tracking-[0.2em]"
                >
                  {chunk}
                </span>
              ))}
            </div>
          </div>

          {/* BOTTOM: CARD HOLDER & EXP */}
          <div
            dir="ltr"
            style={{ direction: 'ltr' }}
            className="flex flex-row justify-between items-end text-[11px] font-mono uppercase text-white/90 z-10 relative pt-1 border-t border-white/15"
          >
            <div>
              <span className="block text-[7.5px] sm:text-[8px] text-white/60 tracking-wider mb-0.5">CARD HOLDER</span>
              <span className="font-bold text-xs sm:text-sm tracking-wider truncate text-white block max-w-[170px]">
                {cardHolder || 'CARDHOLDER NAME'}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[7px] text-white/60 tracking-normal mb-0.5">VALID THRU</span>
              <span className="font-bold text-[11px] sm:text-xs tracking-wider text-white">
                {expDate || 'MM/YY'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // INTERACTIVE CARD: Flawless dual-face 3D Flip with 1-tap CVV copy, swipe left/right, and click
  const flipTransition = {
    duration: 0.55,
    ease: [0.23, 1, 0.32, 1] as const,
  };

  return (
    <div
      className={`w-full max-w-sm sm:max-w-md mx-auto select-none overflow-visible relative [perspective:1400px] ${className}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <div className="w-full aspect-[85.6/53.98] relative rounded-2xl">
        {/* ===================== FRONT FACE ===================== */}
        <motion.div
          initial={false}
          animate={{
            rotateY: isFlipped ? 180 : 0,
          }}
          transition={flipTransition}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            zIndex: isFlipped ? 0 : 10,
          }}
          className={`absolute inset-0 w-full h-full rounded-2xl p-4 sm:p-5 text-white flex flex-col justify-between border border-white/20 shadow-xl shadow-black/25 overflow-hidden cursor-pointer ${
            isFlipped ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          onClick={handleCardBodyClick}
        >
          {/* Card Gradient Background */}
          <div className={`absolute inset-0 bg-gradient-to-br ${brand.bgGradient} -z-10`} />

          {/* Specular Light Sheen */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/8 to-white/0 pointer-events-none -z-5" />

          {/* ROW 1 (TOP): Bank Name + Status Badge on Left, Brand Logo on Right */}
          <div className="flex justify-between items-start z-10 relative">
            <div className="space-y-0.5 min-w-0 pr-2">
              <div
                onClick={(e) => handleCopy(e, 'bankName', 'اسم البنك', bankName)}
                className="group/bank relative flex items-center gap-1.5 cursor-pointer rounded-lg hover:bg-white/10 px-1.5 py-0.5 -mx-1.5 transition-all w-fit max-w-full active:scale-98"
                title="اضغط لنسخ اسم البنك"
              >
                <h4 className="font-bold text-xs sm:text-sm text-white/95 tracking-wide truncate max-w-[150px] sm:max-w-[210px]">
                  {bankName}
                </h4>
                <Copy className="w-2.5 h-2.5 text-white/40 opacity-0 group-hover/bank:opacity-90 transition-opacity shrink-0" />

                <AnimatePresence>
                  {copiedField === 'bankName' && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.15 }}
                      className="text-[9px] bg-slate-900/95 text-emerald-300 font-bold px-1.5 py-0.2 rounded-md flex items-center gap-0.5 border border-emerald-400/50 shadow-md backdrop-blur-md"
                    >
                      <Check className="w-2.5 h-2.5 text-emerald-400" />
                      <span>تم</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono tracking-wider text-white/70 uppercase font-semibold">
                  {brand.name}
                </span>
                {showStatusBadge && cleanNumber.length >= 6 && (
                  <span
                    className={`text-[8px] font-bold px-1.5 py-0.2 rounded-full border flex items-center gap-0.5 ${
                      isValidNumber
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {isValidNumber ? (
                      <>
                        <CheckCircle2 className="w-2 h-2 text-emerald-400" />
                        <span>موثوقة</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-2 h-2 text-amber-400" />
                        <span>غير مكتملة</span>
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* Top Right: Brand Logo */}
            <div className="shrink-0 flex items-center">
              {renderBrandLogo()}
            </div>
          </div>

          {/* ROW 2: EMV Smart Chip + Contactless */}
          <div className="flex items-center gap-2.5 z-10 relative my-0.5">
            {renderChip()}
            {renderContactless()}
          </div>

          {/* ROW 3: Card Number (Strictly Left-to-Right LTR, Ultra-smooth Copy on Click) */}
          <div className="my-auto py-0.5 z-10 relative">
            <div
              onClick={(e) => handleCopy(e, 'number', 'رقم البطاقة', cleanNumber || cardNumber)}
              className={`group/num relative cursor-pointer py-1.5 px-2 rounded-xl transition-all duration-200 text-center select-all ${
                copiedField === 'number'
                  ? 'bg-emerald-500/15 ring-1 ring-emerald-400/60 shadow-lg shadow-emerald-950/20'
                  : 'hover:bg-white/10 active:scale-98'
              }`}
              title="اضغط لنسخ رقم البطاقة"
            >
              {/* LTR Card Number Digits: First 4 digits strictly on the left! */}
              <div
                dir="ltr"
                style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                className="font-mono text-sm min-[380px]:text-base sm:text-lg md:text-xl font-bold text-white flex flex-row items-center justify-center gap-2.5 sm:gap-4 drop-shadow-md"
              >
                {numberChunks.map((chunk, idx) => (
                  <span
                    key={idx}
                    dir="ltr"
                    style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                    className="inline-block tracking-[0.14em] sm:tracking-[0.2em]"
                  >
                    {chunk}
                  </span>
                ))}
                {/* Subtle faint copy icon on hover */}
                <Copy className="w-3.5 h-3.5 text-white/40 opacity-0 group-hover/num:opacity-80 transition-opacity shrink-0 hidden sm:inline-block" />
              </div>

              {/* Ultra-smooth Floating Pill Notification (Does NOT cover the numbers) */}
              <AnimatePresence>
                {copiedField === 'number' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.94 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="absolute -top-7 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
                  >
                    <div className="flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-slate-900/95 text-emerald-300 border border-emerald-500/40 shadow-xl backdrop-blur-md text-[11px] font-sans font-semibold whitespace-nowrap">
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>تم نسخ رقم البطاقة</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ROW 4: Cardholder Name + Expiry Date (Smooth direct copy on click) */}
          <div
            dir="ltr"
            style={{ direction: 'ltr' }}
            className="flex flex-row justify-between items-end text-[11px] font-mono uppercase text-white/90 z-10 relative pt-1 border-t border-white/15"
          >
            {/* Cardholder Name */}
            <div
              onClick={(e) => handleCopy(e, 'cardHolder', 'اسم صاحب البطاقة', cardHolder)}
              className={`group/holder cursor-pointer max-w-[60%] p-1 -m-1 rounded-lg transition-all duration-200 relative ${
                copiedField === 'cardHolder'
                  ? 'bg-emerald-500/15 ring-1 ring-emerald-400/60'
                  : 'hover:bg-white/10 active:scale-98'
              }`}
              title="اضغط لنسخ الاسم"
            >
              <span className="block text-[7.5px] sm:text-[8px] text-white/60 tracking-wider mb-0.5">CARD HOLDER</span>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xs sm:text-sm tracking-wider truncate text-white">
                  {isUnmasked ? cardHolder : '••••••••••••'}
                </span>
                <Copy className="w-2.5 h-2.5 text-white/35 opacity-0 group-hover/holder:opacity-80 transition-opacity shrink-0" />
              </div>

              <AnimatePresence>
                {copiedField === 'cardHolder' && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -2, scale: 0.9 }}
                    transition={{ duration: 0.15 }}
                    className="absolute -top-7 left-0 z-30 pointer-events-none"
                  >
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/95 text-emerald-300 border border-emerald-500/40 shadow-lg backdrop-blur-md text-[10px] font-sans font-semibold whitespace-nowrap">
                      <Check className="w-2.5 h-2.5 text-emerald-400" />
                      <span>تم نسخ الاسم</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Expiry Date */}
            <div
              onClick={(e) => handleCopy(e, 'exp', 'تاريخ الانتهاء', expDate)}
              className={`group/exp cursor-pointer text-right p-1 -m-1 rounded-lg transition-all duration-200 relative ${
                copiedField === 'exp'
                  ? 'bg-emerald-500/15 ring-1 ring-emerald-400/60'
                  : 'hover:bg-white/10 active:scale-98'
              }`}
              title="اضغط لنسخ تاريخ الانتهاء"
            >
              <span className="block text-[7px] text-white/60 tracking-normal mb-0.5">VALID THRU</span>
              <div className="flex items-center gap-1.5 justify-end">
                <span className="font-bold text-[11px] sm:text-xs tracking-wider text-white">{expDate}</span>
                <Copy className="w-2.5 h-2.5 text-white/35 opacity-0 group-hover/exp:opacity-80 transition-opacity shrink-0" />
              </div>

              <AnimatePresence>
                {copiedField === 'exp' && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -2, scale: 0.9 }}
                    transition={{ duration: 0.15 }}
                    className="absolute -top-7 right-0 z-30 pointer-events-none"
                  >
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/95 text-emerald-300 border border-emerald-500/40 shadow-lg backdrop-blur-md text-[10px] font-sans font-semibold whitespace-nowrap">
                      <Check className="w-2.5 h-2.5 text-emerald-400" />
                      <span>تم نسخ التاريخ</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* ===================== BACK FACE ===================== */}
        <motion.div
          initial={false}
          animate={{
            rotateY: isFlipped ? 0 : -180,
          }}
          transition={flipTransition}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            zIndex: isFlipped ? 10 : 0,
          }}
          className={`absolute inset-0 w-full h-full rounded-2xl text-white flex flex-col justify-between border border-white/20 shadow-xl shadow-black/25 overflow-hidden cursor-pointer ${
            isFlipped ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          onClick={handleCardBodyClick}
        >
          {/* Card Gradient Background */}
          <div className={`absolute inset-0 bg-gradient-to-br ${brand.bgGradient} -z-10`} />

          {/* Specular Light Sheen */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/8 to-white/0 pointer-events-none -z-5" />

          {/* Top Magnetic Stripe (Realistic dark glossy bar across the top) */}
          <div className="w-full h-8 sm:h-10 bg-neutral-950 mt-3 border-y border-black/80 shadow-inner relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-40" />
          </div>

          {/* Security Signature Strip & CVV Display */}
          <div className="px-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[7.5px] text-white/65 font-mono tracking-wider">
              <span>AUTHORIZED SIGNATURE / توقيع معتمد</span>
              <span>SECURITY CODE / CVV</span>
            </div>

            {/* Continuous Signature Strip */}
            <div className="w-full h-8 sm:h-9 bg-neutral-900/80 border-y border-white/15 shadow-inner flex items-center justify-between px-3">
              {/* Cardholder name subtle handwritten effect */}
              <div className="font-serif italic text-white/45 text-[11px] select-none truncate max-w-[50%]">
                {isUnmasked ? cardHolder : '••••••••••••'}
              </div>

              {/* CVV Button: Click or Tap to Copy directly from 1 press with ultra-smooth feedback */}
              <button
                type="button"
                onClick={handleCopyCVV}
                className={`cursor-pointer flex items-center gap-1.5 py-1 px-2.5 rounded-lg transition-all duration-200 relative z-30 group ${
                  copiedField === 'cvv'
                    ? 'bg-emerald-500/20 ring-1 ring-emerald-400/60'
                    : 'hover:bg-white/10 active:scale-95'
                }`}
                title="اضغط لنسخ رمز CVV بضغطة واحدة"
              >
                <span className="text-[8px] font-mono text-white/60 font-bold uppercase tracking-wider select-none">
                  CVV
                </span>
                <span
                  dir="ltr"
                  style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                  className="font-mono font-bold text-sm sm:text-base tracking-[0.22em] text-amber-300 drop-shadow-sm group-hover:text-amber-200"
                >
                  {isUnmasked && cvv ? cvv : (cvv ? '•••' : '123')}
                </span>
                <Copy className="w-2.5 h-2.5 text-amber-300/40 opacity-0 group-hover:opacity-90 transition-opacity shrink-0" />

                <AnimatePresence>
                  {copiedField === 'cvv' && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -3, scale: 0.92 }}
                      transition={{ duration: 0.15 }}
                      className="absolute -top-8 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
                    >
                      <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/95 text-emerald-300 border border-emerald-500/40 shadow-xl backdrop-blur-md text-[10px] font-sans font-semibold whitespace-nowrap">
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>تم نسخ CVV</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>

          {/* Micro Legal & Security Details (Authentic bank card back) */}
          <div className="px-4 sm:px-5 pb-3 flex items-end justify-between gap-3 border-t border-white/10 pt-1.5">
            <div className="space-y-0.5 min-w-0">
              <p className="text-[6.5px] sm:text-[7px] text-white/60 leading-tight">
                هذه البطاقة ملك للمصرف المصدر وتستخدم وفق الشروط والأحكام. عند العثور عليها يرجى إعادتها لأقرب فرع.
              </p>
              <div
                dir="ltr"
                style={{ direction: 'ltr' }}
                className="flex items-center gap-2 text-[7px] text-white/50 font-mono"
              >
                <span>{brand.name}</span>
                <span>•</span>
                <span>EXP: {expDate}</span>
              </div>
            </div>

            {/* Faint network mark on back */}
            <div className="shrink-0 opacity-60">
              <span className="text-[9px] font-mono font-bold tracking-widest text-white/80 uppercase">
                SECURE
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
