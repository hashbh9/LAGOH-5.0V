import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Sector,
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { Person, Currency } from '../types';
import { TooltipPopover } from './Popover';
import { AppleEmoji } from './AppleEmoji';

export const CURRENCY_CONFIG: Record<Currency, {
  label: string;
  symbol: string;
  flag: string;
  color: string;
}> = {
  SAR: {
    label: 'ريال سعودي',
    symbol: 'ر.س',
    flag: '🇸🇦',
    color: '#10b981',
  },
  USD: {
    label: 'دولار أمريكي',
    symbol: '$',
    flag: '🇺🇸',
    color: '#3b82f6',
  },
  YER: {
    label: 'ريال يمني',
    symbol: 'ر.ي',
    flag: '🇾🇪',
    color: '#f59e0b',
  },
};

// High-contrast vivid colors
const INACTIVE_SLICE_DARK = '#1e293b';
const INACTIVE_STROKE_DARK = '#334155';

// Helper for compact number abbreviations
export const formatCompactCurrency = (val: number): string => {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : val > 0 ? '+' : '';

  if (abs >= 1_000_000_000) {
    const num = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `${sign}${num} مليار`;
  }
  if (abs >= 1_000_000) {
    const num = (abs / 1_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `${sign}${num} مليون`;
  }
  if (abs >= 100_000) {
    const num = (abs / 1_000).toFixed(1).replace(/\.?0+$/, '');
    return `${sign}${num} ألف`;
  }
  return `${sign}${abs.toLocaleString()}`;
};

// Helper for exact mathematical percentage with sub-1% decimal precision
export const formatExactPercent = (val: number, total: number): string => {
  if (total <= 0 || val <= 0) return '0%';
  const pct = (val / total) * 100;
  if (pct > 0 && pct < 1) {
    return `${Number(pct.toFixed(1))}%`;
  }
  if (pct > 99 && pct < 100) {
    return `${Number(pct.toFixed(1))}%`;
  }
  return `${Math.round(pct)}%`;
};

export const formatRatioPercent = (ratio: number): string => {
  if (ratio <= 0) return '0%';
  const pct = ratio * 100;
  if (pct > 0 && pct < 1) {
    return `${Number(pct.toFixed(1))}%`;
  }
  if (pct > 99 && pct < 100) {
    return `${Number(pct.toFixed(1))}%`;
  }
  return `${Math.round(pct)}%`;
};

// Backward-compatible alias for other components
export const formatShortAmount = formatCompactCurrency;

interface DebtsPieChartProps {
  people: Person[];
  globalTotals: Record<Currency, { to_me: number; i_owe: number }>;
}

export const DebtsPieChart: React.FC<DebtsPieChartProps> = ({
  globalTotals,
}) => {
  const currenciesList: Currency[] = ['SAR', 'USD', 'YER'];

  // Popover state for exact details of clicked button
  const [activePopover, setActivePopover] = useState<'to_me' | 'i_owe' | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setActivePopover(null);
      }
    };

    if (activePopover) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activePopover]);

  // Only active currencies with debts > 0
  const activeCurrencies = useMemo(() => {
    return currenciesList.filter((c) => {
      const vol = (globalTotals[c]?.to_me || 0) + (globalTotals[c]?.i_owe || 0);
      return vol > 0;
    });
  }, [globalTotals]);

  const [selectedCurrency, setSelectedCurrency] = useState<Currency>(() => {
    return activeCurrencies.length > 0 ? activeCurrencies[0] : 'SAR';
  });

  // Keep selected currency valid
  useEffect(() => {
    if (activeCurrencies.length > 0 && !activeCurrencies.includes(selectedCurrency)) {
      setSelectedCurrency(activeCurrencies[0]);
    }
  }, [activeCurrencies, selectedCurrency]);

  // Guaranteed minimum visual share (at least 20%) for each active currency
  const slices = useMemo(() => {
    if (activeCurrencies.length === 0) {
      return [];
    }

    const n = activeCurrencies.length;
    const minVisualRatio = 0.20;
    const reservedTotal = n * minVisualRatio;
    const pool = Math.max(0, 1 - reservedTotal);

    let totalRawVolume = 0;
    activeCurrencies.forEach((c) => {
      const vol = (globalTotals[c]?.to_me || 0) + (globalTotals[c]?.i_owe || 0);
      totalRawVolume += vol;
    });

    return activeCurrencies.map((c) => {
      const vol = (globalTotals[c]?.to_me || 0) + (globalTotals[c]?.i_owe || 0);
      const rawShare = totalRawVolume > 0 ? vol / totalRawVolume : 1 / n;
      const visualShare = minVisualRatio + rawShare * pool;
      return {
        name: CURRENCY_CONFIG[c].label,
        value: visualShare * 100,
        currency: c,
      };
    });
  }, [activeCurrencies, globalTotals]);

  const toMe = globalTotals[selectedCurrency]?.to_me || 0;
  const iOwe = globalTotals[selectedCurrency]?.i_owe || 0;
  const net = toMe - iOwe;
  const isPos = net > 0;
  const isNeg = net < 0;

  const currentCfg = CURRENCY_CONFIG[selectedCurrency] || {
    label: selectedCurrency,
    symbol: selectedCurrency,
    flag: '💵',
    color: '#10b981',
  };

  // Compute percentages based on the relative debt ratio (baseline is max(toMe, iOwe)):
  // e.g., if toMe = 5000 and iOwe = 2500, ratio is 50% and 50% instead of 67% and 33%.
  let toMeRatio = 0;
  let iOweRatio = 0;

  if (toMe > 0 && iOwe > 0) {
    if (toMe === iOwe) {
      toMeRatio = 0.5;
      iOweRatio = 0.5;
    } else if (toMe > iOwe) {
      iOweRatio = iOwe / toMe;
      toMeRatio = 1 - iOweRatio;
    } else {
      toMeRatio = toMe / iOwe;
      iOweRatio = 1 - toMeRatio;
    }
  } else if (toMe > 0) {
    toMeRatio = 1;
    iOweRatio = 0;
  } else if (iOwe > 0) {
    toMeRatio = 0;
    iOweRatio = 1;
  }

  const toMePercentText = formatRatioPercent(toMeRatio);
  const iOwePercentText = formatRatioPercent(iOweRatio);

  // Auto-dismiss active popover immediately on currency change
  useEffect(() => {
    setActivePopover(null);
  }, [selectedCurrency]);

  // Handler to switch currency by direct click on a slice
  const handleSelectDirect = (currency: Currency) => {
    setSelectedCurrency(currency);
    setActivePopover(null);
  };

  // Handler for Center Click to cycle through active currencies
  const handleCycleCurrency = () => {
    if (activeCurrencies.length === 0) return;
    const currentIndex = activeCurrencies.indexOf(selectedCurrency);
    const nextIndex = (currentIndex + 1) % activeCurrencies.length;
    setSelectedCurrency(activeCurrencies[nextIndex]);
    setActivePopover(null);
  };

  // Helper to compute polar coordinates for SVG text labels
  const getCoordinates = (cx: number, cy: number, r: number, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(-rad),
      y: cy + r * Math.sin(-rad),
    };
  };

  // Custom Sector renderer with crisp vector styling and targeted sector spring motion
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderSector = (props: any) => {
    const {
      cx,
      cy,
      startAngle,
      endAngle,
      payload,
    } = props;

    const isCurrent = payload.currency === selectedCurrency;

    if (isCurrent) {
      const sliceTotal = toMe + iOwe;
      const angleSpan = endAngle - startAngle;

      // When active currency has both to_me and i_owe:
      if (sliceTotal > 0 && toMe > 0 && iOwe > 0) {
        // Mathematical exact split without artificial clamping
        const splitAngle = startAngle + angleSpan * toMeRatio;

        const toMeMidAngle = startAngle + (splitAngle - startAngle) / 2;
        const iOweMidAngle = splitAngle + (endAngle - splitAngle) / 2;

        const greenPos = getCoordinates(cx, cy, 64, toMeMidAngle);
        const redPos = getCoordinates(cx, cy, 64, iOweMidAngle);

        // Only show label if sector is wide enough (>= 6% of total span or >= 8 degrees)
        const showToMeText = Math.abs(splitAngle - startAngle) >= 8;
        const showIOweText = Math.abs(endAngle - splitAngle) >= 8;

        return (
          <motion.g
            key={`active-split-${payload.currency}`}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            tabIndex={-1}
            className="cursor-pointer select-none outline-none focus:outline-none"
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              userSelect: 'none',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleSelectDirect(payload.currency);
            }}
          >
            {/* Green Sector: نسبة الاستحقاق (لك) */}
            <Sector
              cx={cx}
              cy={cy}
              innerRadius={47}
              outerRadius={81}
              startAngle={startAngle}
              endAngle={splitAngle}
              fill="url(#emeraldPieGradient)"
              stroke="#0f172a"
              strokeWidth={2}
              tabIndex={-1}
              style={{ outline: 'none', WebkitTapHighlightColor: 'transparent' }}
              className="cursor-pointer outline-none focus:outline-none"
            />
            {/* Red Sector: نسبة المطالبة (عليك) */}
            <Sector
              cx={cx}
              cy={cy}
              innerRadius={47}
              outerRadius={81}
              startAngle={splitAngle}
              endAngle={endAngle}
              fill="url(#rosePieGradient)"
              stroke="#0f172a"
              strokeWidth={2}
              tabIndex={-1}
              style={{ outline: 'none', WebkitTapHighlightColor: 'transparent' }}
              className="cursor-pointer outline-none focus:outline-none"
            />

            {/* % text on Green Sector */}
            {showToMeText && (
              <text
                x={greenPos.x}
                y={greenPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fontSize={10.5}
                fontWeight="900"
                fontFamily="monospace"
                tabIndex={-1}
                style={{
                  outline: 'none',
                  userSelect: 'none',
                  pointerEvents: 'none',
                }}
                className="select-none pointer-events-none outline-none font-bold"
              >
                {toMePercentText}
              </text>
            )}

            {/* % text on Red Sector */}
            {showIOweText && (
              <text
                x={redPos.x}
                y={redPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fontSize={10.5}
                fontWeight="900"
                fontFamily="monospace"
                tabIndex={-1}
                style={{
                  outline: 'none',
                  userSelect: 'none',
                  pointerEvents: 'none',
                }}
                className="select-none pointer-events-none outline-none font-bold"
              >
                {iOwePercentText}
              </text>
            )}
          </motion.g>
        );
      }

      // If only to_me > 0 (100% green)
      if (toMe > 0 && iOwe === 0) {
        const midAngle = startAngle + angleSpan / 2;
        const pos = getCoordinates(cx, cy, 64, midAngle);

        return (
          <motion.g
            key={`active-green-${payload.currency}`}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            tabIndex={-1}
            className="cursor-pointer select-none outline-none focus:outline-none"
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              userSelect: 'none',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleSelectDirect(payload.currency);
            }}
          >
            <Sector
              cx={cx}
              cy={cy}
              innerRadius={47}
              outerRadius={81}
              startAngle={startAngle}
              endAngle={endAngle}
              fill="url(#emeraldPieGradient)"
              stroke="#0f172a"
              strokeWidth={2}
              tabIndex={-1}
              style={{ outline: 'none', WebkitTapHighlightColor: 'transparent' }}
              className="cursor-pointer outline-none focus:outline-none"
            />
            <text
              x={pos.x}
              y={pos.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#ffffff"
              fontSize={10.5}
              fontWeight="900"
              fontFamily="monospace"
              tabIndex={-1}
              style={{
                outline: 'none',
                userSelect: 'none',
                pointerEvents: 'none',
              }}
              className="select-none pointer-events-none outline-none font-bold"
            >
              100%
            </text>
          </motion.g>
        );
      }

      // If only i_owe > 0 (100% red)
      const midAngle = startAngle + angleSpan / 2;
      const pos = getCoordinates(cx, cy, 64, midAngle);

      return (
        <motion.g
          key={`active-red-${payload.currency}`}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 450, damping: 28 }}
          tabIndex={-1}
          className="cursor-pointer select-none outline-none focus:outline-none"
          style={{
            transformOrigin: `${cx}px ${cy}px`,
            outline: 'none',
            WebkitTapHighlightColor: 'transparent',
            userSelect: 'none',
          }}
          onClick={(e) => {
            e.stopPropagation();
            handleSelectDirect(payload.currency);
          }}
        >
          <Sector
            cx={cx}
            cy={cy}
            innerRadius={47}
            outerRadius={81}
            startAngle={startAngle}
            endAngle={endAngle}
            fill="url(#rosePieGradient)"
            stroke="#0f172a"
            strokeWidth={2}
            tabIndex={-1}
            style={{ outline: 'none', WebkitTapHighlightColor: 'transparent' }}
            className="cursor-pointer outline-none focus:outline-none"
          />
          <text
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize={10.5}
            fontWeight="900"
            fontFamily="monospace"
            tabIndex={-1}
            style={{
              outline: 'none',
              userSelect: 'none',
              pointerEvents: 'none',
            }}
            className="select-none pointer-events-none outline-none font-bold"
          >
            100%
          </text>
        </motion.g>
      );
    }

    // Inactive slices: Defined high-contrast clean slate sector with smooth hover
    return (
      <motion.g
        key={`inactive-${payload.currency}`}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 450, damping: 28 }}
        tabIndex={-1}
        className="cursor-pointer select-none outline-none focus:outline-none"
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          outline: 'none',
          WebkitTapHighlightColor: 'transparent',
          userSelect: 'none',
        }}
        onClick={(e) => {
          e.stopPropagation();
          handleSelectDirect(payload.currency);
        }}
      >
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={52}
          outerRadius={71}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={INACTIVE_SLICE_DARK}
          stroke={INACTIVE_STROKE_DARK}
          strokeWidth={1.5}
          opacity={0.75}
          tabIndex={-1}
          style={{ outline: 'none', WebkitTapHighlightColor: 'transparent', userSelect: 'none' }}
          className="cursor-pointer hover:opacity-100 hover:fill-slate-700 outline-none focus:outline-none"
        />
      </motion.g>
    );
  };

  // If no debts recorded across all currencies
  if (activeCurrencies.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-5 px-2 select-none">
        <div className="flex flex-col items-center justify-center text-center p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl max-w-[280px]">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center mb-2">
            <span className="text-xl">✨</span>
          </div>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            لا توجد ديون أو مطالبات حالية
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            الرصيد متزن في جميع العملات
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col md:flex-row landscape:flex-row items-center justify-between py-1.5 sm:py-2 landscape:py-1 px-1 select-none gap-3 sm:gap-4 landscape:gap-4 relative overflow-visible">
      {/* 
        Right Side: Clean high-contrast typography & interactive badges
      */}
      <div
        ref={popoverRef}
        className="flex-1 min-w-0 w-full flex flex-col items-start justify-center pr-1 z-20 relative overflow-visible"
      >
        {/* Section Header: Minimal & Crisp */}
        <div className="flex items-center gap-2 mb-0.5 sm:mb-1 landscape:mb-0.5 select-none relative">
          <span
            className={`w-2 h-2 rounded-full transition-colors duration-200 ${
              isPos
                ? 'bg-emerald-500'
                : isNeg
                ? 'bg-rose-500'
                : 'bg-slate-400'
            }`}
          />
          <span className="text-[11px] font-bold tracking-wide text-slate-600 dark:text-slate-300">
            الرصيد الصافي
          </span>
        </div>

        {/* Hero Net Amount with Instant Transition without layout pushing */}
        <div className="flex flex-col items-start w-full max-w-full relative">
          <motion.div
            key={selectedCurrency}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.05 }}
            className="flex items-baseline gap-1.5 dir-ltr my-0.5 max-w-full py-0.5"
          >
            {/* Number Text: Crisp & High-Contrast without blur */}
            <span
              className={`text-2xl sm:text-3xl landscape:text-2xl font-black font-mono tracking-tight transition-colors duration-200 ${
                isPos
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : isNeg
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {formatCompactCurrency(net)}
            </span>
            <span
              className={`text-xs font-bold font-mono shrink-0 transition-colors ${
                isPos
                  ? 'text-emerald-600/90 dark:text-emerald-300'
                  : isNeg
                  ? 'text-rose-600/90 dark:text-rose-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {currentCfg.symbol}
            </span>
          </motion.div>

          {/* Two Symmetrical Rows for Badges with clean borders and stable layout */}
          <div className="flex flex-row md:flex-col landscape:flex-row flex-wrap items-start gap-1.5 sm:gap-2 mt-1 sm:mt-2 landscape:mt-1 text-[11px] font-mono font-bold w-full">
            {/* Row 1: زر مستحق لك */}
            <TooltipPopover content="انقر لعرض تفاصيل مستحق لك" placement="top">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05, x: -2 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'easeInOut' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePopover((prev) => (prev === 'to_me' ? null : 'to_me'));
                }}
                className={`w-[125px] sm:w-[132px] landscape:w-[120px] h-[28px] sm:h-[30px] landscape:h-[26px] flex items-center justify-between px-2 sm:px-2.5 rounded-lg cursor-pointer shrink-0 border transition-all duration-200 ease-out [-webkit-tap-highlight-color:transparent] ${
                  activePopover === 'to_me'
                    ? 'bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 ring-2 ring-emerald-500/30 border-emerald-500/50'
                    : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 dark:bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/20 hover:border-emerald-500/50'
                }`}
                aria-label="عرض تفاصيل مستحق لك"
              >
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span className="text-[10px] sm:text-[10.5px] font-sans font-bold text-emerald-800 dark:text-emerald-200">لك:</span>
                </div>
                <motion.span
                  key={`tome-${selectedCurrency}`}
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.05 }}
                  className="dir-ltr font-mono font-bold shrink-0 text-[10.5px] sm:text-xs"
                >
                  {formatCompactCurrency(toMe)}
                </motion.span>
              </motion.button>
            </TooltipPopover>

            {/* Row 2: زر مطلوب منك (عليك) */}
            <TooltipPopover content="انقر لعرض تفاصيل مطلوب منك" placement="top">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05, x: -2 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'easeInOut' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePopover((prev) => (prev === 'i_owe' ? null : 'i_owe'));
                }}
                className={`w-[125px] sm:w-[132px] landscape:w-[120px] h-[28px] sm:h-[30px] landscape:h-[26px] flex items-center justify-between px-2 sm:px-2.5 rounded-lg cursor-pointer shrink-0 border transition-all duration-200 ease-out [-webkit-tap-highlight-color:transparent] ${
                  activePopover === 'i_owe'
                    ? 'bg-rose-500/25 text-rose-800 dark:text-rose-200 ring-2 ring-rose-500/30 border-rose-500/50'
                    : 'text-rose-700 dark:text-rose-300 bg-rose-500/10 dark:bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/20 hover:border-rose-500/50'
                }`}
                aria-label="عرض تفاصيل مطلوب منك"
              >
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                  <span className="text-[10px] sm:text-[10.5px] font-sans font-bold text-rose-800 dark:text-rose-200">عليك:</span>
                </div>
                <motion.span
                  key={`iowe-${selectedCurrency}`}
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.05 }}
                  className="dir-ltr font-mono font-bold shrink-0 text-[10.5px] sm:text-xs"
                >
                  {formatCompactCurrency(iOwe)}
                </motion.span>
              </motion.button>
            </TooltipPopover>
          </div>
        </div>

        {/* 
          Simple Focused Popover: Statistics of the button selected by the user
        */}
        <AnimatePresence>
          {activePopover && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -2 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -2 }}
              transition={{ duration: 0.08, ease: 'easeOut' }}
              className={`absolute right-0 top-full mt-2 z-50 p-2.5 rounded-xl shadow-2xl flex items-center justify-between gap-3 min-w-[200px] ${
                activePopover === 'to_me'
                  ? 'bg-white dark:bg-[#0d1424] text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                  : 'bg-white dark:bg-[#0d1424] text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/30'
              }`}
            >
              <div className="flex flex-col items-start font-mono">
                <span className="text-[10px] font-sans font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      activePopover === 'to_me'
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  {activePopover === 'to_me'
                    ? `مستحق لك (${toMePercentText}):`
                    : `مطلوب منك (${iOwePercentText}):`}
                </span>
                <span className="text-sm font-black dir-ltr mt-0.5 tracking-tight">
                  {activePopover === 'to_me' ? '+' : '-'}
                  {(activePopover === 'to_me' ? toMe : iOwe).toLocaleString()} {currentCfg.symbol}
                </span>
              </div>

              <TooltipPopover content="إغلاق" placement="top">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePopover(null);
                  }}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white text-xs p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  aria-label="إغلاق النافذة"
                >
                  ✕
                </button>
              </TooltipPopover>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 
        Left Side: Circle with high-contrast precision tracks, SVG Gradients, and Spring Motion
      */}
      <div className="relative w-[170px] h-[170px] min-w-[170px] shrink-0 flex items-center justify-center select-none overflow-visible">
        {/* Subtle decorative rotating precision dash ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 pointer-events-none"
        >
          <svg className="w-full h-full" viewBox="0 0 170 170">
            <circle
              cx="85"
              cy="85"
              r="83"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 6"
              className="text-slate-300 dark:text-slate-700/60 opacity-60"
            />
          </svg>
        </motion.div>

        <div className="w-full h-full relative select-none overflow-visible">
          <ResponsiveContainer width="100%" height={170} className="overflow-visible" style={{ overflow: 'visible' }}>
            <PieChart style={{ outline: 'none', border: 'none', overflow: 'visible' }} className="overflow-visible" tabIndex={-1}>
              {/* SVG Gradients for high-end vector look */}
              <defs>
                <linearGradient id="emeraldPieGradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <linearGradient id="rosePieGradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fb7185" />
                  <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
              </defs>

              <Pie
                key={`pie-chart-${selectedCurrency}`}
                data={slices}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                startAngle={90}
                endAngle={-270}
                paddingAngle={slices.length > 1 ? 2.5 : 0}
                cornerRadius={0}
                dataKey="value"
                shape={renderSector}
                isAnimationActive={true}
                animationDuration={450}
                animationEasing="ease-out"
                animationBegin={0}
                tabIndex={-1}
                onClick={(_, index) => {
                  const clickedCurr = slices[index]?.currency;
                  if (clickedCurr) {
                    handleSelectDirect(clickedCurr);
                  }
                }}
                cursor="pointer"
                stroke="none"
                style={{ outline: 'none', border: 'none' }}
              >
                {slices.map((entry) => (
                  <Cell
                    key={`cell-${entry.currency}`}
                    tabIndex={-1}
                    style={{ outline: 'none', border: 'none' }}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 
          Center Hole: Solid Centered Precision Badge with Fast 0.05s Opacity Switch
        */}
        <TooltipPopover content="انقر للتبديل السريع بين العملات" placement="top">
          <motion.div
            onClick={handleCycleCurrency}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeInOut' }}
            tabIndex={-1}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[76px] h-[76px] rounded-full flex flex-col items-center justify-center text-center cursor-pointer select-none p-1 bg-white dark:bg-[#0d1424] border-2 border-slate-200 dark:border-indigo-500/30 hover:border-indigo-500 dark:hover:border-indigo-400 outline-none focus:outline-none focus:ring-0 z-10 overflow-visible transition-all duration-200 ease-out"
            style={{ outline: 'none', WebkitTapHighlightColor: 'transparent', userSelect: 'none' }}
            aria-label="انقر للتبديل السريع بين العملات"
          >
            <motion.div
              key={selectedCurrency}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.05 }}
              className="flex flex-col items-center justify-center pointer-events-none select-none outline-none w-full h-full"
            >
              <AppleEmoji emoji={currentCfg.flag} className="w-5.5 h-5.5 sm:w-6 sm:h-6 mb-1" />
              <span className="text-[11px] font-bold font-sans text-slate-900 dark:text-white text-center leading-tight tracking-tight">
                {currentCfg.label}
              </span>
            </motion.div>
          </motion.div>
        </TooltipPopover>
      </div>
    </div>
  );
};
