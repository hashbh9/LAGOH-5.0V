import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Smile, Grid, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppleEmoji } from './AppleEmoji';
import { APPLE_EMOJIS, AppleEmojiItem } from '../data/appleEmojis';
import { CloseButton } from './CloseButton';
import { modalOverlayVariants, modalScaleInVariants } from './Modals/modalAnimation';

interface AppleEmojiPickerProps {
  selectedEmoji: string;
  appName?: string;
  category?: string;
  onSelect: (emoji: string) => void;
}

const CATEGORY_TABS: { id: string; name: string; icon: string }[] = [
  { id: 'أجهزة وأدوات', name: 'أجهزة', icon: '📱' },
  { id: 'رموز وعلامات', name: 'رموز', icon: '🔒' },
  { id: 'ابتسامات ومشاعر', name: 'ابتسامات', icon: '😄' },
  { id: 'أشخاص وإيماءات', name: 'أشخاص', icon: '👋' },
  { id: 'أنشطة وألعاب', name: 'أنشطة', icon: '⚽' },
  { id: 'حيوانات وطبيعة', name: 'طبيعة', icon: '🌿' },
  { id: 'أطعمة ومشروبات', name: 'أطعمة', icon: '☕' },
  { id: 'سفر وأماكن', name: 'سفر', icon: '✈️' },
  { id: 'أعلام ودول', name: 'أعلام', icon: '🏁' },
];

const BANNED_CHARS = new Set(['🇮🇱', '🏳️‍🌈', '🏳️‍⚧️', '🏳️‍⚧', '⚧️', '⚧']);

export const AppleEmojiPicker: React.FC<AppleEmojiPickerProps> = ({
  selectedEmoji,
  appName,
  category,
  onSelect,
}) => {
  // Modal State for phone-style emoji popup
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('أجهزة وأدوات');
  const [userInput, setUserInput] = useState('');
  const [popupSearch, setPopupSearch] = useState('');
  // Temporary selection inside popup before confirming
  const [tempSelectedEmoji, setTempSelectedEmoji] = useState<string>(selectedEmoji || '📱');

  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  // Touch gesture swipe coordinates
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const isTouchSwipingRef = useRef(false);

  // Open popup and initialize temp selection
  const handleOpenPopup = () => {
    setTempSelectedEmoji(selectedEmoji && !BANNED_CHARS.has(selectedEmoji) ? selectedEmoji : '📱');
    setPopupSearch('');
    setIsPopupOpen(true);
  };

  // Confirm selection from popup
  const handleConfirmSelection = () => {
    onSelect(tempSelectedEmoji);
    setIsPopupOpen(false);
  };

  // Keyboard navigation for categories (ArrowLeft, ArrowRight) and Esc to close
  useEffect(() => {
    if (!isPopupOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        // In Arabic RTL, left arrow advances forward to the next category tab
        const currentIndex = CATEGORY_TABS.findIndex((tab) => tab.id === selectedCategory);
        const nextIndex = currentIndex < CATEGORY_TABS.length - 1 ? currentIndex + 1 : 0;
        setSelectedCategory(CATEGORY_TABS[nextIndex].id);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        // In Arabic RTL, right arrow moves back to the previous category tab
        const currentIndex = CATEGORY_TABS.findIndex((tab) => tab.id === selectedCategory);
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : CATEGORY_TABS.length - 1;
        setSelectedCategory(CATEGORY_TABS[prevIndex].id);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setIsPopupOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPopupOpen, selectedCategory]);

  // Keep the active category tab in view within the horizontal category bar
  useEffect(() => {
    if (!isPopupOpen) return;
    const activeTabElem = document.getElementById(`cat-tab-${selectedCategory}`);
    if (activeTabElem && categoryScrollRef.current) {
      activeTabElem.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedCategory, isPopupOpen]);

  // Touch Swipe handlers on the emoji grid to switch between categories
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    isTouchSwipingRef.current = true;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isTouchSwipingRef.current || touchStartXRef.current === null || touchStartYRef.current === null) {
      return;
    }
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;

    // Minimum swipe threshold (40px) and predominantly horizontal swipe
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      const currentIndex = CATEGORY_TABS.findIndex((tab) => tab.id === selectedCategory);
      if (currentIndex !== -1) {
        // In Arabic RTL, swiping finger to left (deltaX < 0) advances to next category
        // Swiping finger to right (deltaX > 0) returns to previous category
        if (deltaX < 0 && currentIndex < CATEGORY_TABS.length - 1) {
          setSelectedCategory(CATEGORY_TABS[currentIndex + 1].id);
        } else if (deltaX > 0 && currentIndex > 0) {
          setSelectedCategory(CATEGORY_TABS[currentIndex - 1].id);
        }
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
    isTouchSwipingRef.current = false;
  };

  // Drag-to-scroll handlers for category tabs (mouse drag)
  const onMouseDown = (e: React.MouseEvent) => {
    if (!categoryScrollRef.current) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - categoryScrollRef.current.offsetLeft;
    scrollLeftRef.current = categoryScrollRef.current.scrollLeft;
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !categoryScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - categoryScrollRef.current.offsetLeft;
    const distance = (x - startXRef.current) * 1.5;
    categoryScrollRef.current.scrollLeft = scrollLeftRef.current - distance;
  };

  const onMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Extract unicode emojis from user input using grapheme segmentation
  const detectedEmojis = useMemo(() => {
    if (!userInput.trim()) return [];

    const extracted: string[] = [];
    const seen = new Set<string>();

    try {
      const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
      for (const { segment } of segmenter.segment(userInput)) {
        if (/\p{Extended_Pictographic}/u.test(segment)) {
          const clean = segment.trim();
          if (clean && !seen.has(clean) && !BANNED_CHARS.has(clean)) {
            seen.add(clean);
            extracted.push(clean);
          }
        }
      }
    } catch {
      const match = userInput.match(/\p{Extended_Pictographic}/gu);
      if (match) {
        for (const m of match) {
          if (!seen.has(m) && !BANNED_CHARS.has(m)) {
            seen.add(m);
            extracted.push(m);
          }
        }
      }
    }

    // Also match Arabic or English search terms
    const query = userInput.trim().toLowerCase();
    if (query && extracted.length === 0) {
      const matchedFromList = APPLE_EMOJIS.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.shortName.toLowerCase().includes(query) ||
          item.cat.toLowerCase().includes(query)
      ).slice(0, 16);

      for (const item of matchedFromList) {
        if (!seen.has(item.char)) {
          seen.add(item.char);
          extracted.push(item.char);
        }
      }
    }

    return extracted;
  }, [userInput]);

  // Emojis for the popup (either filtered by search or by category)
  const popupEmojis = useMemo(() => {
    const query = popupSearch.trim().toLowerCase();
    if (query) {
      return APPLE_EMOJIS.filter(
        (item: AppleEmojiItem) =>
          !BANNED_CHARS.has(item.char) &&
          (item.name.toLowerCase().includes(query) ||
            item.shortName.toLowerCase().includes(query) ||
            item.cat.toLowerCase().includes(query) ||
            item.char === query)
      );
    }
    return APPLE_EMOJIS.filter(
      (item: AppleEmojiItem) => item.cat === selectedCategory && !BANNED_CHARS.has(item.char)
    );
  }, [selectedCategory, popupSearch]);

  return (
    <div className="space-y-3 bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl">
      {/* 1. App Preview Card: High contrast & crystal clear in light and dark mode */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900/95 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80">
        <div className="flex items-center gap-3 min-w-0">
          <motion.div
            key={selectedEmoji}
            initial={{ scale: 0.85, opacity: 0.8 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0"
          >
            <AppleEmoji emoji={selectedEmoji || '📱'} className="w-5.5 h-5.5" />
          </motion.div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {appName?.trim() || 'اسم التطبيق'}
              </span>
              {category && (
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 font-semibold shrink-0">
                  {category}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              معاينة شكل التطبيق في الخزنة
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shrink-0">
          <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
            {selectedEmoji || '📱'}
          </span>
        </div>
      </div>

      {/* 2. Direct Input & Browse Button */}
      <div className="space-y-2.5">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            اكتب أو الصق الإيموجي من لوحة مفاتيحك:
          </label>
          <div className="relative">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="اكتب أو الصق إيموجي (مثال: 🔒 ، 🔥 ، 🚀 ، 📱)..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pr-3.5 pl-9 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Smile className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Compact Suggested/Detected Emoji Chips */}
        {detectedEmojis.length > 0 && (
          <div className="space-y-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/70 p-2.5 rounded-xl">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">
              الرموز المكتشفة (اضغط للاختيار):
            </span>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {detectedEmojis.map((emoji) => {
                const isSelected = selectedEmoji === emoji;
                return (
                  <motion.button
                    key={emoji}
                    type="button"
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => onSelect(emoji)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer relative shrink-0 transition-all ${
                      isSelected
                        ? 'bg-blue-500/15 dark:bg-blue-500/25 ring-1.5 ring-blue-500'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    aria-label={emoji}
                  >
                    <AppleEmoji emoji={emoji} className="w-5 h-5" />
                    {isSelected && (
                      <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[8px] font-bold border border-blue-400">
                        <Check className="w-2 h-2 text-white stroke-[3]" />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Popup Launcher Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.15 }}
          onClick={handleOpenPopup}
          className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border border-blue-500 transition-all duration-200 cursor-pointer"
        >
          <Grid className="w-4 h-4 shrink-0" />
          <span>تصفح مكتبة الإيموجي كاملة</span>
        </motion.button>
      </div>

      {/* 4. Phone-Style Emoji Popup with Multi-Modal Category Navigation */}
      <AnimatePresence>
        {isPopupOpen && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-3 sm:p-4">
            {/* Backdrop */}
            <motion.div
              variants={modalOverlayVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={() => setIsPopupOpen(false)}
              className="fixed inset-0 bg-black/60"
            />

            {/* Modal Dialog Card */}
            <motion.div
              variants={modalScaleInVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden relative z-10 flex flex-col max-h-[78vh]"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    مكتبة الإيموجي
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                    {popupEmojis.length} رمز
                  </span>
                </div>
                <CloseButton size="sm" onClick={() => setIsPopupOpen(false)} tooltipContent="إغلاق منتقي الإيموجي" />
              </div>

              {/* Search Bar inside Popup */}
              <div className="px-3 pt-2.5 pb-1 shrink-0">
                <div className="relative">
                  <input
                    type="text"
                    value={popupSearch}
                    onChange={(e) => setPopupSearch(e.target.value)}
                    placeholder="ابحث عن إيموجي بالاسم أو الرمز..."
                    className="w-full bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl pr-3.5 pl-8 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                  {popupSearch ? (
                    <button
                      type="button"
                      onClick={() => setPopupSearch('')}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                      <Smile className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              </div>

              {/* Category Tabs: Clear pills with icon + label */}
              {!popupSearch && (
                <div
                  ref={categoryScrollRef}
                  onMouseDown={onMouseDown}
                  onMouseMove={onMouseMove}
                  onMouseUp={onMouseUp}
                  onMouseLeave={onMouseUp}
                  className="flex items-center gap-1.5 overflow-x-auto py-2 px-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hide-scrollbar cursor-grab active:cursor-grabbing select-none shrink-0"
                >
                  {CATEGORY_TABS.map((tab) => {
                    const isActive = selectedCategory === tab.id;
                    return (
                      <button
                        key={tab.id}
                        id={`cat-tab-${tab.id}`}
                        type="button"
                        onClick={() => setSelectedCategory(tab.id)}
                        className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs transition-all duration-150 cursor-pointer shrink-0 ${
                          isActive
                            ? 'bg-blue-600 text-white font-bold border border-blue-400'
                            : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white font-medium'
                        }`}
                      >
                        <AppleEmoji emoji={tab.icon} className="w-4 h-4 shrink-0" />
                        <span className="text-[11px] leading-none whitespace-nowrap">{tab.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Emojis Grid: Clean, compact buttons with smaller emoji size */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="p-3 overflow-y-auto flex-1 min-h-0 bg-white dark:bg-slate-900 custom-scrollbar select-none"
              >
                {popupEmojis.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                    لا توجد نتائج مطابقة للبحث
                  </div>
                ) : (
                  <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5 justify-items-center">
                    {popupEmojis.map((item) => {
                      const isSelected = tempSelectedEmoji === item.char;
                      return (
                        <motion.button
                          key={item.char}
                          id={`emoji-btn-${item.shortName || item.char}`}
                          type="button"
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          transition={{ duration: 0.12 }}
                          onClick={() => setTempSelectedEmoji(item.char)}
                          onDoubleClick={() => {
                            onSelect(item.char);
                            setIsPopupOpen(false);
                          }}
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center cursor-pointer relative shrink-0 transition-all ${
                            isSelected
                              ? 'bg-blue-500/15 dark:bg-blue-500/25 ring-2 ring-blue-500 text-blue-600 scale-105'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                          }`}
                          aria-label={item.name}
                        >
                          <AppleEmoji emoji={item.char} x={item.x} y={item.y} className="w-5.5 h-5.5 sm:w-6 sm:h-6" />
                          {isSelected && (
                            <motion.span
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.16, ease: 'easeInOut' }}
                              className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[8px] font-bold border border-blue-400"
                            >
                              <Check className="w-2 h-2 text-white stroke-[3]" />
                            </motion.span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Confirmation Bar */}
              <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-indigo-500/20 bg-slate-50 dark:bg-[#0c1222] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <motion.div
                    key={tempSelectedEmoji}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.18, ease: 'easeInOut' }}
                    className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 select-none"
                  >
                    <AppleEmoji emoji={tempSelectedEmoji} className="w-5 h-5" />
                  </motion.div>
                  <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                    {tempSelectedEmoji}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPopupOpen(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.12 }}
                    onClick={handleConfirmSelection}
                    className="py-1.5 px-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 border border-blue-400 transition-all cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>تأكيد الاختيار</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

