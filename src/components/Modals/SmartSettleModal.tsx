import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Currency, DebtType, Person } from '../../types';
import { tafqeet } from '../../utils/tafqeet';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { Wand2, Sparkles, Trash2, AlertTriangle, ArrowDownUp } from 'lucide-react';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface SmartSettleModalProps {
  isOpen: boolean;
  person: Person | null;
  onClose: () => void;
  onSmartSettle: (personId: string, amount: number, currency: Currency, type: DebtType) => void;
  onClearSettled: (personId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const SmartSettleModal: React.FC<SmartSettleModalProps> = ({
  isOpen,
  person,
  onClose,
  onSmartSettle,
  onClearSettled,
  onShowToast,
}) => {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('YER');
  const [debtType, setDebtType] = useState<DebtType>('to_me');
  const [isConfirming, setIsConfirming] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const amountInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus amount input immediately when modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Determine unique currencies available in this person's debts
  const availableCurrencies = useMemo(() => {
    if (!person || person.debts.length === 0) return ['YER', 'SAR', 'USD'] as Currency[];
    const set = new Set<Currency>();
    person.debts.forEach((d) => set.add(d.currency));
    const list = Array.from(set);
    return list.length > 0 ? list : (['YER', 'SAR', 'USD'] as Currency[]);
  }, [person]);

  // Set initial default currency based on person debts and reset confirmation
  useEffect(() => {
    if (isOpen && availableCurrencies.length > 0) {
      if (!availableCurrencies.includes(currency)) {
        setCurrency(availableCurrencies[0]);
      }
      setAmount('');
      setIsConfirming(false);
      setShowClearConfirm(false);
    }
  }, [isOpen, availableCurrencies]);

  // Reset confirmation whenever inputs change
  useEffect(() => {
    setIsConfirming(false);
  }, [amount, currency, debtType]);

  // Eligible open debts (not fully settled) matching currency & type, sorted oldest to newest
  const eligibleDebts = useMemo(() => {
    if (!person) return [];
    return person.debts
      .filter((d) => d.currency === currency && d.type === debtType)
      .map((d) => {
        const settledSum = (d.settlements || []).reduce((sum, s) => sum + s.amount, 0);
        const remaining = Math.max(0, d.amount - settledSum);
        return {
          ...d,
          settledSum,
          remaining,
        };
      })
      .filter((d) => d.remaining > 0)
      // Sort oldest to newest
      .sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0;
        const dateB = b.date ? new Date(b.date).getTime() : 0;
        return dateA - dateB;
      });
  }, [person, currency, debtType]);

  // Total remaining amount for selected currency & type
  const totalRemaining = useMemo(() => {
    return eligibleDebts.reduce((sum, d) => sum + d.remaining, 0);
  }, [eligibleDebts]);

  // Count of fully settled transactions across all currencies / types for this person
  const fullySettledDebtsCount = useMemo(() => {
    if (!person) return 0;
    return person.debts.filter((d) => {
      const settledSum = (d.settlements || []).reduce((sum, s) => sum + s.amount, 0);
      return settledSum >= d.amount;
    }).length;
  }, [person]);

  const numAmt = parseFloat(amount) || 0;

  // Real-time preview of how the entered amount distributes
  const distributionPreview = useMemo(() => {
    if (!numAmt || numAmt <= 0) return [];
    let remainingBudget = numAmt;
    const result: Array<{
      id: string;
      note: string;
      debtAmount: number;
      remainingBefore: number;
      allocated: number;
      remainingAfter: number;
      isFullyPaid: boolean;
      date: string;
    }> = [];

    for (const d of eligibleDebts) {
      if (remainingBudget <= 0) break;
      const allocated = Math.min(remainingBudget, d.remaining);
      const remainingAfter = d.remaining - allocated;
      result.push({
        id: d.id,
        note: d.note || (d.type === 'to_me' ? 'دين لك' : 'دين عليك'),
        debtAmount: d.amount,
        remainingBefore: d.remaining,
        allocated,
        remainingAfter,
        isFullyPaid: remainingAfter <= 0,
        date: d.date,
      });
      remainingBudget -= allocated;
    }

    return result;
  }, [eligibleDebts, numAmt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!person || !numAmt || numAmt <= 0) return;
    if (eligibleDebts.length === 0) {
      onShowToast('لا توجد ديون مفتوحة ومستحقة لهذا النوع والعملة', 'warning');
      return;
    }

    // Confirmation step before final execution
    if (!isConfirming) {
      setIsConfirming(true);
      return;
    }

    onSmartSettle(person.id, numAmt, currency, debtType);
    setIsConfirming(false);
    onClose();
  };

  const handleClearSettledClick = () => {
    if (!person) return;
    if (fullySettledDebtsCount === 0) {
      onShowToast('لا توجد معاملات مسددة بالكامل لمسحها', 'info');
      return;
    }
    onClearSettled(person.id);
    setShowClearConfirm(false);
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && person && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3.5 sm:p-4 modal-overlay overflow-y-auto hide-scrollbar"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md modal-glass-card rounded-3xl relative my-auto max-h-[85vh] overflow-y-auto hide-scrollbar scrollbar-hide shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title="السداد الذكي التلقائي"
              icon={<Wand2 className="w-6 h-6 text-indigo-500 dark:text-indigo-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة السداد الذكي"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* Person Info Banner */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-100/90 dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    {person.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate whitespace-nowrap">{person.name}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">توزيع السداد التلقائي من الأقدم للأحدث</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold shrink-0 whitespace-nowrap">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>توزيع ذكي</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* 1. Debt Type Segmented Control with layoutId animation & Semantic Colors */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 whitespace-nowrap">
                    نوع الدين المستهدف
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-900/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 relative select-none">
                    <button
                      type="button"
                      onClick={() => setDebtType('to_me')}
                      className={`relative py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors duration-200 flex items-center justify-center gap-1.5 select-none active:scale-[0.98] whitespace-nowrap z-10 ${
                        debtType === 'to_me'
                          ? 'text-white'
                          : 'text-emerald-600 dark:text-emerald-400/80 hover:text-emerald-500'
                      }`}
                    >
                      {debtType === 'to_me' && (
                        <motion.div
                          layoutId="activeSmartSettleTypeIndicator"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 shadow-md -z-10"
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                      <span>له (أنا أطالبه)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDebtType('i_owe')}
                      className={`relative py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors duration-200 flex items-center justify-center gap-1.5 select-none active:scale-[0.98] whitespace-nowrap z-10 ${
                        debtType === 'i_owe'
                          ? 'text-white'
                          : 'text-rose-600 dark:text-rose-400/80 hover:text-rose-500'
                      }`}
                    >
                      {debtType === 'i_owe' && (
                        <motion.div
                          layoutId="activeSmartSettleTypeIndicator"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 shadow-md -z-10"
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                      <span>عليّ (يطالبني)</span>
                    </button>
                  </div>
                </div>

                {/* 2. Custom Currency Selector UI (Rendered ONLY if there are 2 or more currencies) */}
                {availableCurrencies.length > 1 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 whitespace-nowrap">
                      العملة المستهدفة
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-900/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 relative">
                      {availableCurrencies.map((c) => {
                        const isSelected = currency === c;
                        const label = c === 'YER' ? 'ريال يمني' : c === 'SAR' ? 'ريال سعودي' : 'دولار أمريكي';
                        const symbol = c === 'YER' ? 'ر.ي' : c === 'SAR' ? 'ر.س' : '$';

                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCurrency(c)}
                            className={`relative py-2 px-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-0.5 select-none active:scale-[0.98] ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-md'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <span className="text-xs font-bold whitespace-nowrap">{label}</span>
                            <span className="text-[10px] font-mono opacity-80 whitespace-nowrap">{c} ({symbol})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Target Debt Status Summary with Semantic Theme */}
                <div className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                  debtType === 'to_me'
                    ? 'bg-emerald-500/10 dark:bg-emerald-950/30 border-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                    : 'bg-rose-500/10 dark:bg-rose-950/30 border-rose-500/20 text-rose-800 dark:text-rose-300'
                }`}>
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block whitespace-nowrap">إجمالي الديون المفتوحة:</span>
                    <span className="font-mono text-sm font-bold block truncate">
                      {totalRemaining.toLocaleString()} {currency}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block whitespace-nowrap">المعاملات المستحقة:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {eligibleDebts.length} {eligibleDebts.length === 1 ? 'معاملة' : 'معاملات'}
                    </span>
                  </div>
                </div>

                {/* 4. Amount Input with Badge Button above it */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      مبلغ السداد المطلوب توزيعه <span className="text-rose-500">*</span>
                    </label>
                    {totalRemaining > 0 && (
                      <button
                        type="button"
                        onClick={() => setAmount(totalRemaining.toString())}
                        className="text-xs font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-lg cursor-pointer transition-colors select-none whitespace-nowrap shrink-0"
                      >
                        سداد كامل المبلغ ({totalRemaining.toLocaleString()})
                      </button>
                    )}
                  </div>
                  <input
                    ref={amountInputRef}
                    autoFocus
                    type="number"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    required
                    min="1"
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl p-3 text-lg font-mono font-bold text-right dir-ltr outline-none focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-inner-spin-button]:m-0"
                  />
                </div>

                {numAmt > 0 && (
                  <div className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold text-right dir-rtl leading-relaxed">
                    {tafqeet(numAmt)} {currency === 'YER' ? 'ريال يمني' : currency === 'SAR' ? 'ريال سعودي' : 'دولار أمريكي'}
                  </div>
                )}

                {/* 5. Distribution Preview Section */}
                {distributionPreview.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap">
                      <ArrowDownUp className="w-3.5 h-3.5 text-indigo-500" />
                      معاينة التوزيع التلقائي ({distributionPreview.length} معاملة):
                    </span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto hide-scrollbar scrollbar-hide p-1">
                      {distributionPreview.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex justify-between items-center p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs gap-2"
                        >
                          <div className="min-w-0 flex-1 pr-1">
                            <div className="flex items-center gap-1.5">
                              <span className="w-4.5 h-4.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                                {idx + 1}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.note}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 block mr-6 whitespace-nowrap">{item.date}</span>
                          </div>
                          <div className="text-left font-mono shrink-0 pl-1">
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 block whitespace-nowrap">
                              +{item.allocated.toLocaleString()} {currency}
                            </span>
                            <span className="text-[10px] text-slate-400 block whitespace-nowrap">
                              {item.isFullyPaid ? '✅ سداد كامل' : `متبقي: ${item.remainingAfter.toLocaleString()}`}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. Primary Action Submit Button with Confirmation Step */}
                <div className="space-y-1.5">
                  <motion.button
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    type="submit"
                    disabled={!numAmt || numAmt <= 0 || eligibleDebts.length === 0}
                    className={`w-full py-3.5 rounded-xl font-bold cursor-pointer transition-all flex items-center justify-center gap-2 border border-transparent whitespace-nowrap ${
                      isConfirming
                        ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-500 hover:to-orange-500 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:border-indigo-400/30'
                    } ${
                      !numAmt || numAmt <= 0 || eligibleDebts.length === 0 ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    {isConfirming ? (
                      <>
                        <AlertTriangle className="w-4.5 h-4.5 text-amber-200 animate-pulse" />
                        <span>تأكيد توزيع المبلغ؟ (لا يمكن التراجع)</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        <span>تطبيق السداد الذكي</span>
                      </>
                    )}
                  </motion.button>

                  {isConfirming && (
                    <button
                      type="button"
                      onClick={() => setIsConfirming(false)}
                      className="w-full text-center text-xs text-slate-400 hover:text-slate-200 py-1 transition-colors cursor-pointer"
                    >
                      إلغاء التأكيد والرجوع
                    </button>
                  )}
                </div>
              </form>

              {/* 7. Clear Fully Settled Section */}
              <div className="border-t border-slate-800/50 mt-4 pt-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block whitespace-nowrap">
                      مسح العمليات المسددة بالكامل
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block whitespace-nowrap truncate">
                      تنظيف الشاشة وحذف العمليات التي اكتمل سدادها 100%
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 whitespace-nowrap shrink-0">
                    {fullySettledDebtsCount} مسددة
                  </span>
                </div>

                {showClearConfirm ? (
                  <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-800/50 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs text-rose-300 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>هل أنت متأكد من مسح جميع العمليات المسددة نهائياً؟</span>
                    </div>
                    <div className="flex gap-2">
                      <motion.button
                        whileHover={{ y: -1.5, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        type="button"
                        onClick={handleClearSettledClick}
                        className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>نعم، امسح المسدد ({fullySettledDebtsCount})</span>
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => setShowClearConfirm(false)}
                        className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap border border-slate-200/80 dark:border-white/5 transition-colors"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <motion.button
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    type="button"
                    disabled={fullySettledDebtsCount === 0}
                    onClick={() => setShowClearConfirm(true)}
                    className={`w-full py-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-bold cursor-pointer flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                      fullySettledDebtsCount === 0 ? 'opacity-40 pointer-events-none' : ''
                    }`}
                  >
                    <Trash2 className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                    <span>مسح العمليات المسددة بالكامل ({fullySettledDebtsCount})</span>
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
