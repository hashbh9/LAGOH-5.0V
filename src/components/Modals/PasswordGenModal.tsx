import React, { useState, useEffect, useRef } from 'react';
import {
  RefreshCw,
  KeyRound,
  Plus,
  Minus,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generatePassword } from '../../utils/helpers';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { TooltipPopover } from '../Popover';
import { CopyButton } from '../CopyButton';
import { ToggleSwitch } from '../ToggleSwitch';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=~';

interface ScrambledChar {
  char: string;
  locked: boolean;
}

function useTextScramble(targetText: string, triggerId: number) {
  const [displayChars, setDisplayChars] = useState<ScrambledChar[]>([]);
  const [isScrambling, setIsScrambling] = useState(false);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!targetText) {
      setDisplayChars([]);
      setIsScrambling(false);
      return;
    }

    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
    }

    const maxDisplay = Math.min(targetText.length, 64);
    const displayedTarget = targetText.slice(0, maxDisplay);

    // Initial state: all characters start scrambled immediately in-place
    const initialChars: ScrambledChar[] = displayedTarget.split('').map(() => ({
      char: SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
      locked: false,
    }));
    setDisplayChars(initialChars);
    setIsScrambling(true);

    const totalDuration = 380; // Total duration in ms
    const startTime = performance.now();

    // Per-character lock thresholds: organic wave + random jitter so it scrambles in-place
    const lockTimes = displayedTarget.split('').map((_, idx) => {
      const progressFactor = idx / Math.max(displayedTarget.length, 1);
      const randomFactor = Math.random();
      // Lock time between 100ms and 360ms
      return 100 + (progressFactor * 0.35 + randomFactor * 0.65) * (totalDuration - 110);
    });

    let lastShuffleTime = 0;

    const frame = (now: number) => {
      const elapsed = now - startTime;
      let allLocked = true;

      const nextChars: ScrambledChar[] = displayedTarget.split('').map((targetChar, idx) => {
        const isLocked = elapsed >= lockTimes[idx];
        if (!isLocked) {
          allLocked = false;
          const randomChar = SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          return { char: randomChar, locked: false };
        }
        return { char: targetChar, locked: true };
      });

      // Throttle re-renders for smooth, consistent 40fps cyber scramble
      if (now - lastShuffleTime >= 24 || allLocked) {
        lastShuffleTime = now;
        setDisplayChars(nextChars);
      }

      if (!allLocked) {
        animRef.current = requestAnimationFrame(frame);
      } else {
        setDisplayChars(displayedTarget.split('').map((c) => ({ char: c, locked: true })));
        setIsScrambling(false);
      }
    };

    animRef.current = requestAnimationFrame(frame);

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [targetText, triggerId]);

  return { displayChars, isScrambling };
}

interface PasswordGenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const PasswordGenModal: React.FC<PasswordGenModalProps> = ({ isOpen, onClose, onShowToast }) => {
  const [length, setLength] = useState(16);
  const [isEditingLength, setIsEditingLength] = useState(false);
  const [lengthInputVal, setLengthInputVal] = useState('16');
  const [isExpanded, setIsExpanded] = useState(false);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [generatedPass, setGeneratedPass] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [triggerId, setTriggerId] = useState(0);

  const { displayChars, isScrambling } = useTextScramble(
    generatedPass,
    triggerId
  );

  const handleGenerate = () => {
    setIsGenerating(true);
    const pass = generatePassword(length, {
      upper,
      lower,
      numbers,
      symbols,
      excludeSimilar,
    });
    setGeneratedPass(pass);
    setTriggerId((c) => c + 1);
    setTimeout(() => setIsGenerating(false), 200);
  };

  useEffect(() => {
    if (isOpen) {
      handleGenerate();
    }
  }, [isOpen, length, upper, lower, numbers, symbols, excludeSimilar]);

  useEffect(() => {
    if (length <= 64 && isExpanded) {
      setIsExpanded(false);
    }
  }, [length, isExpanded]);

  // Handle option changes with safety check (at least one character type must be on)
  const toggleOption = (currentVal: boolean, setter: (v: boolean) => void) => {
    if (currentVal) {
      const activeCount = [upper, lower, numbers, symbols].filter(Boolean).length;
      if (activeCount <= 1) {
        onShowToast('يجب إبقاء نوع أحرف واحد على الأقل مفعّلاً');
        return;
      }
    }
    setter(!currentVal);
  };

  const handleCustomLengthSubmit = () => {
    setIsEditingLength(false);
    let val = parseInt(lengthInputVal, 10);
    if (isNaN(val) || val < 1) {
      val = 1;
      onShowToast('الحد الأدنى لطول كلمة السر هو 1 حرف');
    } else if (val > 1000000) {
      val = 1000000;
      onShowToast('الحد الأقصى لطول كلمة السر هو 1,000,000 حرف');
    }
    setLength(val);
    setLengthInputVal(val.toString());
  };

  const sliderVal = Math.min(128, length);
  const sliderPercentage = ((sliderVal - 1) / (128 - 1)) * 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[160] flex items-center justify-center p-3 sm:p-4 modal-overlay overflow-y-auto"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md modal-glass-card rounded-3xl shadow-2xl relative text-right my-auto max-h-[92vh] overflow-y-auto hide-scrollbar select-none"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title="توليد كلمة سر آمنة"
              icon={<KeyRound className="w-6 h-6 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />}
              badge={
                isScrambling ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20 animate-pulse">
                    <Sparkles className="w-2.5 h-2.5" /> جاري التشفير...
                  </span>
                ) : undefined
              }
              onClose={onClose}
              tooltipContent="إغلاق نافذة توليد كلمة السر"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* Password Display Card - With Luxury In-Place Text Scramble Effect */}
          <div
            className={`bg-slate-50 dark:bg-slate-950/70 border rounded-2xl p-4 space-y-2 transition-all duration-300 relative ${
              isScrambling
                ? 'border-cyan-500/60 dark:border-cyan-400/60 shadow-[0_0_24px_-4px_rgba(6,182,212,0.22)] ring-1 ring-cyan-500/30'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div
              className={`w-full font-mono dir-ltr select-all break-all tracking-wider text-left leading-relaxed text-sm font-semibold text-slate-800 dark:text-slate-100 transition-all duration-200 ${
                isExpanded && generatedPass.length > 64
                  ? 'max-h-60 overflow-y-auto pr-1'
                  : 'h-[50px] overflow-hidden'
              }`}
            >
              {!generatedPass ? (
                <span className="text-slate-400 text-sm font-sans font-normal">اضغط توليد...</span>
              ) : isScrambling ? (
                <>
                  {displayChars.map((item, idx) => (
                    <span
                      key={idx}
                      className={
                        item.locked
                          ? 'text-slate-900 dark:text-white transition-colors duration-150'
                          : 'text-cyan-500 dark:text-cyan-400'
                      }
                    >
                      {item.char}
                    </span>
                  ))}
                  {generatedPass.length > displayChars.length && (
                    <span className="text-slate-400 dark:text-slate-600">
                      {generatedPass.slice(displayChars.length, isExpanded ? 5000 : 64)}
                    </span>
                  )}
                </>
              ) : isExpanded ? (
                generatedPass.length > 5000 ? (
                  <>
                    <span className="text-slate-900 dark:text-white">{generatedPass.slice(0, 5000)}</span>
                    <span className="text-xs text-cyan-600 dark:text-cyan-400 block mt-2 font-sans font-medium bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/20">
                      ... تم اختصار العرض لـ 5,000 من {generatedPass.length.toLocaleString()} حرف لضمان سرعة التصفح (يتم نسخ الـ {generatedPass.length.toLocaleString()} حرف بالكامل عند النقر على نسخ)
                    </span>
                  </>
                ) : (
                  <span className="text-slate-900 dark:text-white">{generatedPass}</span>
                )
              ) : (
                <span className="text-slate-900 dark:text-white">{generatedPass.slice(0, 64)}</span>
              )}
            </div>

            {/* Expand / Collapse Toggle Arrow (Visible only if > 64 chars) */}
            {generatedPass.length > 64 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800/70 text-xs">
                <span className="text-[11px] text-slate-400 font-mono dir-ltr font-medium">
                  {generatedPass.length.toLocaleString()} chars
                </span>
                <TooltipPopover content={isExpanded ? 'تصغير الحاوية' : 'إظهار باقي كلمة السر'} placement="top">
                  <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-bold text-xs transition-colors cursor-pointer"
                    aria-label={isExpanded ? 'تصغير الحاوية' : 'إظهار باقي كلمة السر'}
                  >
                    <span>{isExpanded ? 'تصغير' : 'إظهار باقي كلمة السر'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </TooltipPopover>
              </div>
            )}
          </div>

          {/* Length Slider Control */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">طول كلمة السر</span>
              <div className="flex items-center gap-1.5">
                <TooltipPopover content="إنقاص خانة" placement="top">
                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = Math.max(1, length - 1);
                      setLength(nextVal);
                      setLengthInputVal(nextVal.toString());
                    }}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    aria-label="إنقاص خانة"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </TooltipPopover>

                {isEditingLength ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCustomLengthSubmit();
                    }}
                    className="inline-flex items-center"
                  >
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      value={lengthInputVal}
                      onChange={(e) => setLengthInputVal(e.target.value)}
                      onBlur={handleCustomLengthSubmit}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setIsEditingLength(false);
                          setLengthInputVal(length.toString());
                        }
                      }}
                      autoFocus
                      className="w-24 text-center font-mono font-bold text-xs px-1.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 border-2 border-cyan-500 shadow-sm focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-inner-spin-button]:m-0"
                      placeholder="1-1000000"
                    />
                  </form>
                ) : (
                  <TooltipPopover content="اضغط لكتابة عدد الأحرف يدوياً (من 1 إلى 1,000,000)" placement="top">
                    <button
                      type="button"
                      onClick={() => {
                        setLengthInputVal(length.toString());
                        setIsEditingLength(true);
                      }}
                      className="min-w-[56px] text-center font-mono font-bold text-xs px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 hover:border-cyan-500/50 transition-all cursor-pointer flex items-center justify-center gap-1 group"
                      aria-label="كتابة عدد الأحرف يدوياً"
                    >
                      <span>{length.toLocaleString()}</span>
                    </button>
                  </TooltipPopover>
                )}

                <TooltipPopover content="زيادة خانة" placement="top">
                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = Math.min(1000000, length + 1);
                      setLength(nextVal);
                      setLengthInputVal(nextVal.toString());
                    }}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    aria-label="زيادة خانة"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </TooltipPopover>
              </div>
            </div>

            <div className="relative pt-1">
              <input
                type="range"
                min={1}
                max={128}
                value={Math.min(128, length)}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10) || 1;
                  setLength(val);
                  setLengthInputVal(val.toString());
                }}
                className="w-full accent-cyan-600 dark:accent-cyan-400 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                style={{
                  background: `linear-gradient(to right, rgb(8, 145, 178) 0%, rgb(13, 148, 136) ${sliderPercentage}%, rgb(226, 232, 240) ${sliderPercentage}%, rgb(226, 232, 240) 100%)`,
                }}
              />
            </div>
          </div>

          {/* Character Options: Clean 2x2 Grid */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">خيارات الرموز والأحرف</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  id: 'upper',
                  label: 'حروف كبيرة',
                  sub: 'A-Z',
                  value: upper,
                  toggle: () => toggleOption(upper, setUpper),
                },
                {
                  id: 'lower',
                  label: 'حروف صغيرة',
                  sub: 'a-z',
                  value: lower,
                  toggle: () => toggleOption(lower, setLower),
                },
                {
                  id: 'numbers',
                  label: 'أرقام',
                  sub: '0-9',
                  value: numbers,
                  toggle: () => toggleOption(numbers, setNumbers),
                },
                {
                  id: 'symbols',
                  label: 'رموز خاصة',
                  sub: '!@#$',
                  value: symbols,
                  toggle: () => toggleOption(symbols, setSymbols),
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={opt.toggle}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    opt.value
                      ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-800 dark:text-cyan-200 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 dir-ltr font-bold">{opt.sub}</span>
                    <span>{opt.label}</span>
                  </div>
                  {opt.value ? (
                    <CheckCircle2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                </button>
              ))}
            </div>

            {/* Exclude Similar Characters Toggle */}
            <div
              onClick={() => setExcludeSimilar(!excludeSimilar)}
              className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                excludeSimilar
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-800 dark:text-cyan-200 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-right">
                <span className="font-bold block">تجنب الأحرف المتشابهة</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">استبعاد (0, O, 1, l, I) لسهولة القراءة</span>
              </div>
              <ToggleSwitch
                checked={excludeSimilar}
                onChange={setExcludeSimilar}
                color="cyan"
                aria-label="تجنب الأحرف المتشابهة"
              />
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-2 flex items-center gap-2">
            <TooltipPopover content="توليد كلمة سر جديدة" placement="top">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="h-11 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                aria-label="توليد كلمة سر جديدة"
              >
                <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>توليد</span>
              </button>
            </TooltipPopover>

            <CopyButton
              textToCopy={generatedPass}
              label="كلمة المرور"
              variant="button"
              className="flex-1 h-11"
              onShowToast={onShowToast}
            >
              نسخ كلمة المرور
            </CopyButton>
          </div>
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};

