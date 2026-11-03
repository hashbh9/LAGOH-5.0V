import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import {
  Search,
  UserPlus,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  ArrowRight,
  Pencil,
  Trash2,
  ChevronDown,
  X,
  Lock,
  Wand2,
  ArrowUpDown,
} from 'lucide-react';
import { Person, Debt, Currency, DebtType } from '../types';
import { tafqeet } from '../utils/tafqeet';
import { escapeHTML, parseDebtDate } from '../utils/helpers';
import { TooltipPopover } from './Popover';
import { DebtsPieChart } from './DebtsPieChart';
import { SmartSettleModal } from './Modals/SmartSettleModal';
import { PersonActionsSpeedDial } from './PersonActionsSpeedDial';
import { DebtSortDropdown, DebtSortOption } from './DebtSortDropdown';

/**
 * Staggered Fade-in animation variants for list containers and their items.
 * Produces a responsive, ultra-fast fluid cascade entry.
 */
const staggerListContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.012,
      delayChildren: 0,
    },
  },
};

const staggerListItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 6,
    z: 0,
  },
  visible: {
    opacity: 1,
    y: 0,
    z: 0,
    transition: {
      duration: 0.18,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 4,
    z: 0,
    transition: {
      duration: 0.14,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
};

interface DebtsViewProps {
  people: Person[];
  activePersonId: string | null;
  isReadOnly?: boolean;
  onSelectPerson: (id: string | null) => void;
  onAddPerson: () => void;
  onEditPerson: (p: Person) => void;
  onDeletePerson: (id: string) => void;
  onAddTransaction: () => void;
  onEditTransaction: (debt: Debt) => void;
  onDeleteTransaction: (debtId: string) => void;
  onOpenSettleModal: (debt: Debt) => void;
  onEditSettlement: (settleId: string, debtId: string) => void;
  onDeleteSettlement: (settleId: string, debtId: string) => void;
  onSmartSettle?: (personId: string, amount: number, currency: Currency, type: DebtType) => void;
  onClearSettled?: (personId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const DebtsView: React.FC<DebtsViewProps> = ({
  people,
  activePersonId,
  isReadOnly = false,
  onSelectPerson,
  onAddPerson,
  onEditPerson,
  onDeletePerson,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onOpenSettleModal,
  onEditSettlement,
  onDeleteSettlement,
  onSmartSettle,
  onClearSettled,
  onShowToast,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedDebts, setExpandedDebts] = useState<Set<string>>(new Set());
  const [isSmartSettleOpen, setIsSmartSettleOpen] = useState(false);
  const [peopleSortBy, setPeopleSortBy] = useState<DebtSortOption>('none');

  const toggleExpand = (id: string) => {
    setExpandedDebts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const calculateNet = (debts: Debt[]) => {
    const res: Record<Currency, { to_me: number; i_owe: number }> = {
      YER: { to_me: 0, i_owe: 0 },
      SAR: { to_me: 0, i_owe: 0 },
      USD: { to_me: 0, i_owe: 0 },
    };

    debts.forEach((d) => {
      const amt = d.amount;
      const settled = d.settlements ? d.settlements.reduce((s, x) => s + x.amount, 0) : 0;
      const remaining = amt - settled;
      if (remaining <= 0) return;

      if (d.type === 'to_me') res[d.currency].to_me += remaining;
      else if (d.type === 'i_owe') res[d.currency].i_owe += remaining;
    });

    return res;
  };

  const activePerson = people.find((p) => p.id === activePersonId);

  // Global totals calculation (memoized for high performance)
  const globalTotals = useMemo(() => {
    const totals: Record<Currency, { to_me: number; i_owe: number }> = {
      SAR: { to_me: 0, i_owe: 0 },
      USD: { to_me: 0, i_owe: 0 },
      YER: { to_me: 0, i_owe: 0 },
    };

    people.forEach((p) => {
      const pNet = calculateNet(p.debts);
      (['SAR', 'USD', 'YER'] as Currency[]).forEach((curr) => {
        totals[curr].to_me += pNet[curr].to_me;
        totals[curr].i_owe += pNet[curr].i_owe;
      });
    });

    return totals;
  }, [people]);

  const filteredPeople = useMemo(() => {
    if (!searchTerm.trim()) return people;
    const term = searchTerm.toLowerCase();
    return people.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.contact && p.contact.toLowerCase().includes(term))
    );
  }, [people, searchTerm]);

  // Memoized sorted and filtered people for general view
  const sortedAndFilteredPeople = useMemo(() => {
    if (peopleSortBy === 'none') {
      return filteredPeople;
    }
    const list = [...filteredPeople];
    return list.sort((a, b) => {
      switch (peopleSortBy) {
        case 'amount-desc': {
          const netA = calculateNet(a.debts);
          const netB = calculateNet(b.debts);
          const totalA =
            netA.YER.to_me +
            netA.SAR.to_me +
            netA.USD.to_me +
            (netA.YER.i_owe + netA.SAR.i_owe + netA.USD.i_owe);
          const totalB =
            netB.YER.to_me +
            netB.SAR.to_me +
            netB.USD.to_me +
            (netB.YER.i_owe + netB.SAR.i_owe + netB.USD.i_owe);
          return totalB - totalA;
        }
        case 'amount-asc': {
          const netA = calculateNet(a.debts);
          const netB = calculateNet(b.debts);
          const totalA =
            netA.YER.to_me +
            netA.SAR.to_me +
            netA.USD.to_me +
            (netA.YER.i_owe + netA.SAR.i_owe + netA.USD.i_owe);
          const totalB =
            netB.YER.to_me +
            netB.SAR.to_me +
            netB.USD.to_me +
            (netB.YER.i_owe + netB.SAR.i_owe + netB.USD.i_owe);
          return totalA - totalB;
        }
        case 'date-asc': {
          const datesA = a.debts.map((d) => parseDebtDate(d.date)).filter((t) => t > 0);
          const datesB = b.debts.map((d) => parseDebtDate(d.date)).filter((t) => t > 0);
          const oldestA = datesA.length > 0 ? Math.min(...datesA) : Infinity;
          const oldestB = datesB.length > 0 ? Math.min(...datesB) : Infinity;
          return (oldestA === Infinity ? 0 : oldestA) - (oldestB === Infinity ? 0 : oldestB);
        }
        case 'date-desc': {
          const datesA = a.debts.map((d) => parseDebtDate(d.date)).filter((t) => t > 0);
          const datesB = b.debts.map((d) => parseDebtDate(d.date)).filter((t) => t > 0);
          const latestA = datesA.length > 0 ? Math.max(...datesA) : 0;
          const latestB = datesB.length > 0 ? Math.max(...datesB) : 0;
          return latestB - latestA;
        }
        default:
          return 0;
      }
    });
  }, [filteredPeople, peopleSortBy]);

  return (
    <div className="w-full h-full flex flex-col overflow-visible relative">
      <AnimatePresence mode="wait" initial={false}>
        {/* VIEW 1: PERSON DETAILS */}
        {activePerson ? (
          <motion.div
            key={activePerson.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
            className="w-full h-full flex flex-col overflow-visible"
          >
            {/* Unified Scrollable Container: Details Header + Contact Actions + Transactions List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-6 md:px-8 pt-1.5 sm:pt-2 pb-6 sm:pb-8 pb-[max(env(safe-area-inset-bottom),1.5rem)] hide-scrollbar">
              {/* Header Bar & Actions */}
              <div className="w-full mb-3 space-y-3 pb-1">
                <div className="flex justify-between items-center gap-3 w-full">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <TooltipPopover content="الرجوع لقائمة الديون" placement="bottom">
                      <motion.button
                        type="button"
                        whileHover={{ y: -2, scale: 1.04 }}
                        whileTap={{ scale: 0.92, y: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                        style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                        onClick={() => onSelectPerson(null)}
                        className="h-11 min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#0f172a] hover:bg-slate-100 dark:hover:bg-[#1a2540] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 justify-center cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shadow-xs shrink-0 transition-colors"
                        aria-label="الرجوع لقائمة الديون"
                      >
                        <ArrowRight className="w-5 h-5" />
                      </motion.button>
                    </TooltipPopover>
                    <div 
                      className="flex flex-col justify-center min-w-0"
                      style={{
                        WebkitTextSizeAdjust: '100%',
                        textSizeAdjust: '100%',
                      }}
                    >
                      <p className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 dir-ltr text-right truncate tracking-tight font-sans">
                        {activePerson.contact || 'بدون تفاصيل تواصل'}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 shrink-0 items-center">
                    <PersonActionsSpeedDial
                      person={activePerson}
                      onShowToast={onShowToast}
                      variant="header"
                    />
                    <motion.button
                      whileHover={{ y: -2, scale: 1.05 }}
                      whileTap={{ scale: 0.92, y: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                      style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                      onClick={() => {
                        if (isReadOnly) {
                          onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لإجراء تعديلات', 'warning');
                          return;
                        }
                        onEditPerson(activePerson);
                      }}
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                        isReadOnly 
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-60' 
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                      }`}
                    >
                      {isReadOnly ? <Lock className="w-4.5 h-4.5" /> : <Pencil className="w-4.5 h-4.5" />}
                    </motion.button>
                    <motion.button
                      whileHover={{ y: -2, scale: 1.05 }}
                      whileTap={{ scale: 0.92, y: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                      style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                      onClick={() => {
                        if (isReadOnly) {
                          onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لحذف السجلات', 'warning');
                          return;
                        }
                        onDeletePerson(activePerson.id);
                      }}
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                        isReadOnly 
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-60' 
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                      }`}
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </motion.button>
                  </div>
                </div>

                {/* Transactions Header & Add Button */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5 pt-1.5 w-full">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-nowrap flex items-center h-10 truncate">
                    المعاملات
                    <span className="text-[11px] text-slate-400 font-mono mr-1.5 font-normal">
                      ({activePerson.debts.length})
                    </span>
                  </h3>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Add Transaction Button */}
                    <TooltipPopover content={isReadOnly ? 'وضع القراءة فقط مفعل' : 'إضافة دين أو معاملة جديدة لهذه الجهة'} placement="bottom">
                      <motion.button
                        type="button"
                        whileHover={{ y: -2, scale: 1.03 }}
                        whileTap={{ scale: 0.94, y: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                        style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                        onClick={() => {
                          if (isReadOnly) {
                            onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع لإضافة معاملات', 'warning');
                            return;
                          }
                          onAddTransaction();
                        }}
                        className={`h-10 min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] whitespace-nowrap shadow-xs ${
                          isReadOnly
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 opacity-70'
                            : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>دين جديد</span>
                      </motion.button>
                    </TooltipPopover>

                    {/* Smart Settle Button */}
                    <TooltipPopover content={isReadOnly ? 'وضع القراءة فقط مفعل' : 'السداد الذكي التلقائي وتوزيع المبلغ على الديون'} placement="bottom">
                      <motion.button
                        type="button"
                        whileHover={{ y: -2, scale: 1.03 }}
                        whileTap={{ scale: 0.94, y: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                        style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                        onClick={() => {
                          if (isReadOnly) {
                            onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لاستخدام السداد الذكي', 'warning');
                            return;
                          }
                          setIsSmartSettleOpen(true);
                        }}
                        className={`h-10 min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] whitespace-nowrap shadow-xs ${
                          isReadOnly
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 opacity-70'
                            : 'bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white'
                        }`}
                      >
                        <Wand2 className="w-4 h-4 text-violet-200" />
                        <span>سداد ذكي</span>
                      </motion.button>
                    </TooltipPopover>
                  </div>
                </div>
              </div>

              {/* Transactions List */}
              {activePerson.debts.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                  <Plus className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
                  <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                    لا توجد معاملات مسجلة
                  </h4>
                  <p className="text-xs text-slate-500 mb-4">
                    أضف دين أو التزام مالي جديد لهذه الجهة لمتابعة الأرصدة
                  </p>
                  <motion.button
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    onClick={() => {
                      if (isReadOnly) {
                        onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع لإضافة معاملات', 'warning');
                        return;
                      }
                      onAddTransaction();
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
                  >
                    <Plus className="w-4 h-4" /> إضافة معاملة جديدة
                  </motion.button>
                </div>
              ) : (
                <motion.div
                  variants={staggerListContainerVariants}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start"
                >
                  <AnimatePresence initial={false}>
                  {activePerson.debts.map((d) => {
                    const amt = d.amount;
                    const settlements = d.settlements || [];
                    const settled = settlements.reduce((s, x) => s + x.amount, 0);
                    const remaining = Math.max(0, amt - settled);
                    const isToMe = d.type === 'to_me';
                    const isExpanded = expandedDebts.has(d.id);

                    return (
                      <motion.div
                        layout="position"
                        variants={staggerListItemVariants}
                        key={d.id}
                        whileHover={{ scale: 1.004 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ type: "spring", stiffness: 400, damping: 25 }}
                        style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
                        className="w-full flex flex-col bg-white dark:bg-[#0b101c] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3.5 sm:p-4 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] relative group shadow-xs"
                        onClick={() => {
                          if (isReadOnly) {
                            onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لتسجيل سداد', 'warning');
                            return;
                          }
                          onOpenSettleModal(d);
                        }}
                      >
                        {/* 1. Header: Amounts (Left) + Note & Date (Right) + Direction Icon */}
                        <div className="flex items-start justify-between gap-2 w-full">
                          {/* Right: Note & Date + Direction Icon */}
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            <div className="shrink-0 pt-0.5">
                              {isToMe ? (
                                <ArrowUpRight className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0" strokeWidth={2} />
                              ) : (
                                <ArrowDownLeft className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0" strokeWidth={2} />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 pt-0.5">
                              <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-tight truncate">
                                {escapeHTML(d.note) || (isToMe ? 'سلفة' : 'دين مستحق')}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                                {d.date}
                              </p>
                            </div>
                          </div>

                          {/* Left: Total Amount + Remaining */}
                          <div className="text-left font-mono shrink-0 pt-0.5">
                            <div
                              className={`text-sm sm:text-base font-extrabold dir-ltr flex items-center justify-end gap-1 ${
                                isToMe ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              <span className={`text-xs font-bold ${isToMe ? 'text-teal-600 dark:text-teal-400' : 'text-rose-600 dark:text-rose-300'}`}>
                                {d.currency}
                              </span>
                              <span>{amt.toLocaleString()}</span>
                            </div>
                            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-0.5 font-mono">
                              متبقي: {settled > 0 ? remaining.toLocaleString() : amt.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* 2. Middle: Arabic Tafqeet Text */}
                        <div className="text-xs text-slate-600 dark:text-slate-300 font-sans text-right mt-1.5 mb-2">
                          {tafqeet(amt)} {d.currency === 'YER' ? 'فقط لا غير ريال يمني' : d.currency === 'SAR' ? 'فقط لا غير ريال سعودي' : 'فقط لا غير دولار أمريكي'}
                        </div>

                        {/* 3. Footer Bar: Single horizontal row (.debt-card-footer) */}
                        <div className="debt-card-footer flex flex-row items-center gap-1.5 mt-1.5 w-full">
                          {/* Settle / Settlements button (flex-1) */}
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.96 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                            style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(d.id);
                            }}
                            className="flex-1 h-8 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-[#080d1a] dark:hover:bg-[#0e1424] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between cursor-pointer select-none transition-colors"
                            aria-label="عرض سجل التسديدات"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                            />
                            <span>سجل التسديدات ({settlements.length})</span>
                          </motion.button>

                          {/* Edit Button (Icon Only) */}
                          <TooltipPopover content={isReadOnly ? 'وضع القراءة فقط مفعل' : 'تعديل المعاملة'} placement="top">
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.1, y: -1 }}
                              whileTap={{ scale: 0.9, y: 0 }}
                              transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                              style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isReadOnly) {
                                  onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لإجراء تعديلات', 'warning');
                                  return;
                                }
                                onEditTransaction(d);
                              }}
                              className={`w-8 h-8 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-[#0f1d38] dark:hover:bg-[#162d54] text-sky-600 dark:text-[#38bdf8] border border-sky-200/60 dark:border-transparent flex items-center justify-center cursor-pointer select-none transition-colors shrink-0 ${
                                isReadOnly ? 'opacity-50 pointer-events-none' : ''
                              }`}
                              aria-label="تعديل المعاملة"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </motion.button>
                          </TooltipPopover>

                          {/* Delete Button (Icon Only) */}
                          <TooltipPopover content={isReadOnly ? 'وضع القراءة فقط مفعل' : 'حذف المعاملة'} placement="top">
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.1, y: -1 }}
                              whileTap={{ scale: 0.9, y: 0 }}
                              transition={{ type: 'spring', stiffness: 500, damping: 22, mass: 0.5 }}
                              style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isReadOnly) {
                                  onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لحذف المعاملة', 'warning');
                                  return;
                                }
                                onDeleteTransaction(d.id);
                              }}
                              className={`w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-[#2b0e1a] dark:hover:bg-[#3d1326] text-rose-600 dark:text-[#f43f5e] border border-rose-200/60 dark:border-transparent flex items-center justify-center cursor-pointer select-none transition-colors shrink-0 ${
                                isReadOnly ? 'opacity-50 pointer-events-none' : ''
                              }`}
                              aria-label="حذف المعاملة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          </TooltipPopover>
                        </div>

                        {/* 4. Expanded Settlements Details List */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              key="settlements-expanded"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                              style={{ willChange: 'height, opacity', transform: 'translate3d(0, 0, 0)' }}
                              className="overflow-hidden w-full"
                            >
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200/80 dark:border-slate-800/80 space-y-1.5 cursor-default"
                              >
                                {settlements.length === 0 ? (
                                  <div className="text-center py-1 text-xs text-slate-500 font-medium">
                                    لا توجد دفعات تسديد مسجلة
                                  </div>
                                ) : (
                                  settlements.map((s) => (
                                    <div
                                      key={s.id}
                                      className="flex justify-between items-center py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/50 text-xs"
                                    >
                                      {/* Left: Amount */}
                                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold text-xs dir-ltr">
                                        + {s.amount.toLocaleString()}
                                      </span>

                                      {/* Right: Actions + Date */}
                                      <div className="flex items-center gap-1.5">
                                        <motion.button
                                          whileHover={{ scale: 1.15 }}
                                          whileTap={{ scale: 0.88 }}
                                          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                                          type="button"
                                          onClick={() => {
                                            if (isReadOnly) {
                                              onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لحذف التسديد', 'warning');
                                              return;
                                            }
                                            onDeleteSettlement(s.id, d.id);
                                          }}
                                          className="p-1 rounded text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
                                          title="حذف دفعة التسديد"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </motion.button>

                                        <motion.button
                                          whileHover={{ scale: 1.15 }}
                                          whileTap={{ scale: 0.88 }}
                                          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                                          type="button"
                                          onClick={() => {
                                            if (isReadOnly) {
                                              onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لإجراء تعديلات', 'warning');
                                              return;
                                            }
                                            onEditSettlement(s.id, d.id);
                                          }}
                                          className="p-1 rounded text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/10 cursor-pointer transition-colors"
                                          title="تعديل دفعة التسديد"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </motion.button>

                                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono mr-1">
                                          {s.date}
                                        </span>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
        )}
      </div>
        </motion.div>
      ) : (
        /* VIEW 2: PEOPLE LIST & GENERAL TOTALS */
        <motion.div
          key="people-list"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-full flex flex-col overflow-visible pt-3 sm:pt-4 pt-[max(env(safe-area-inset-top),0.875rem)] pb-4"
        >
          {/* Non-scrollable Top Section: Statistics Widget + Search Bar & Add Button */}
          <div className="shrink-0 w-full mb-3 space-y-3 px-3.5 sm:px-6 md:px-8 relative z-[50]">
            {/* Single Interactive Circular Statistics Widget */}
            <DebtsPieChart
              people={people}
              globalTotals={globalTotals}
            />

            {/* Search, Sort & Add Person Row */}
            <div className="flex items-center gap-2 sm:gap-2.5 w-full">
              <div className="relative flex-1 min-w-0 h-11 flex items-center">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="البحث عن شخص..."
                  className="w-full h-11 bg-white dark:bg-[#0d1424] shadow-none rounded-xl pr-10 pl-9 text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:shadow-[3px_3px_0_0_theme(colors.indigo.500)] dark:focus:shadow-[3px_3px_0_0_rgba(99,102,241,0.8)]"
                />
                {searchTerm && (
                  <TooltipPopover content="مسح البحث" placement="top">
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-rose-500 dark:hover:bg-rose-600 text-slate-600 dark:text-slate-300 hover:text-white dark:hover:text-white flex items-center justify-center transition-colors duration-150 ease-in-out cursor-pointer"
                      aria-label="مسح البحث"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </TooltipPopover>
                )}
              </div>

              {/* Sort Button */}
              <DebtSortDropdown
                value={peopleSortBy}
                onChange={setPeopleSortBy}
                variant="button"
                align="left"
              />
            </div>
          </div>

          {/* Scrollable People List Container */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-6 md:px-8 py-2 pb-28 sm:pb-32 hide-scrollbar relative z-[10]">
            {sortedAndFilteredPeople.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                <UserPlus className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
                <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                  {searchTerm ? 'لا توجد جهات مطابقة للبحث' : 'لا توجد جهات مسجلة'}
                </h4>
                <p className="text-xs text-slate-500 mb-4">
                  {searchTerm
                    ? 'جرب البحث باسم شخص أو جهة أخرى'
                    : 'قم بإضافة أشخاص أو جهات لتسجيل الديون والمستحقات ومتابعتها'}
                </p>
                {!searchTerm && (
                  <motion.button
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    onClick={() => {
                      if (isReadOnly) {
                        onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع لإضافة جهات', 'warning');
                        return;
                      }
                      onAddPerson();
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
                  >
                    <UserPlus className="w-4 h-4" /> إضافة جهة جديدة
                  </motion.button>
                )}
              </div>
            ) : (
              <motion.div
                key={searchTerm ? `search-${searchTerm}` : `all-people-${peopleSortBy}`}
                variants={staggerListContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start"
              >
                <AnimatePresence initial={false}>
                  {sortedAndFilteredPeople.map((p) => {
                    const pNet = calculateNet(p.debts);
                    let hasDebts = false;
                    const badges: React.ReactNode[] = [];

                    (['YER', 'SAR', 'USD'] as Currency[]).forEach((curr) => {
                      const net = pNet[curr].to_me - pNet[curr].i_owe;
                      if (net !== 0) {
                        hasDebts = true;
                        const isPos = net > 0;
                        badges.push(
                          <span
                            key={curr}
                            className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${
                              isPos
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            } dir-ltr whitespace-nowrap transition-colors`}
                          >
                            {Math.abs(net).toLocaleString()} {curr}
                          </span>
                        );
                      }
                    });

                    return (
                      <motion.div
                        layout="position"
                        variants={staggerListItemVariants}
                        key={p.id}
                        whileHover={{ y: -2, scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                        style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
                        onClick={() => onSelectPerson(p.id)}
                        className="person-card p-4 rounded-3xl bg-white dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-500/40 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] relative group flex items-center justify-between gap-3.5 w-full transition-colors duration-200"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-sm font-bold text-base shrink-0 group-hover:scale-105 transition-transform duration-150">
                            <span>{p.name.charAt(0)}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {escapeHTML(p.name)}
                            </h4>
                            {p.contact && (
                              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate dir-ltr text-right mt-0.5">
                                {p.contact}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <motion.div
                            layout="position"
                            transition={{ duration: 0.24, ease: [0.25, 0.1, 0.25, 1] }}
                            className="flex items-center gap-1.5 flex-nowrap justify-end"
                          >
                            {hasDebts ? (
                              badges
                            ) : (
                              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                                حساب مصفر
                              </span>
                            )}
                          </motion.div>
                          <PersonActionsSpeedDial
                            person={p}
                            onShowToast={onShowToast}
                            variant="compact"
                          />
                          <ChevronLeft className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:-translate-x-1 transition-all duration-150 shrink-0" strokeWidth={2} />
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Smart Settle Modal */}
    <SmartSettleModal
      isOpen={isSmartSettleOpen}
      person={activePerson}
      onClose={() => setIsSmartSettleOpen(false)}
      onSmartSettle={onSmartSettle || (() => {})}
      onClearSettled={onClearSettled || (() => {})}
      onShowToast={onShowToast}
    />
  </div>
);
};
