import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Debt } from '../../types';
import { tafqeet } from '../../utils/tafqeet';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { CheckCircle2 } from 'lucide-react';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface SettleTransactionModalProps {
  isOpen: boolean;
  debt: Debt | null;
  settlementIdToEdit?: string | null;
  onClose: () => void;
  onSave: (amt: number, debtId: string, settleId?: string | null) => void;
}

export const SettleTransactionModal: React.FC<SettleTransactionModalProps> = ({
  isOpen,
  debt,
  settlementIdToEdit,
  onClose,
  onSave,
}) => {
  const [amount, setAmount] = useState('');
  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (debt && settlementIdToEdit) {
      const s = debt.settlements?.find((x) => x.id === settlementIdToEdit);
      if (s) setAmount(s.amount.toString());
    } else {
      setAmount('');
    }
  }, [debt, settlementIdToEdit, isOpen]);

  // Auto-focus amount input immediately when modal opens
  useEffect(() => {
    if (isOpen && debt) {
      const timer = setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, debt]);

  const totalSettled = debt?.settlements
    ? debt.settlements.reduce((sum, s) => sum + s.amount, 0)
    : 0;

  const editingSettleAmt = settlementIdToEdit && debt
    ? debt.settlements?.find((s) => s.id === settlementIdToEdit)?.amount || 0
    : 0;

  const maxAllowed = debt ? debt.amount - (totalSettled - editingSettleAmt) : 0;
  const numAmt = parseFloat(amount) || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!numAmt || numAmt <= 0 || numAmt > maxAllowed || !debt) return;
    onSave(numAmt, debt.id, settlementIdToEdit);
  };

  const handleQuickAdd = (addAmt: number) => {
    const current = parseFloat(amount) || 0;
    const next = Math.min(maxAllowed, current + addAmt);
    setAmount(next.toString());
  };

  return (
    <AnimatePresence>
      {isOpen && debt && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-sm modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={settlementIdToEdit ? 'تعديل دفعة السداد' : 'تسجيل تسديد دفعة'}
              icon={<CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة السداد"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* Summary Card */}
            <div className="bg-slate-50 dark:bg-slate-900/70 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>المبلغ الأصلي:</span>
                <span className="font-mono text-slate-900 dark:text-white font-bold">
                  {debt.amount.toLocaleString()} {debt.currency}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>إجمالي ما تم سداده:</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  {(totalSettled - editingSettleAmt).toLocaleString()} {debt.currency}
                </span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-slate-200 border-t border-slate-200 dark:border-slate-800 pt-2">
                <span>الحد المسموح سداده:</span>
                <span className="font-mono text-amber-600 dark:text-amber-400 text-sm">
                  {maxAllowed.toLocaleString()} {debt.currency}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  مبلغ الدفعة <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={amountInputRef}
                  autoFocus
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    if (val > maxAllowed) setAmount(maxAllowed.toString());
                    else setAmount(e.target.value);
                  }}
                  placeholder="0"
                  required
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3.5 text-lg text-amber-600 dark:text-amber-400 font-mono font-bold text-right dir-ltr outline-none focus:border-amber-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-inner-spin-button]:m-0"
                />
              </div>

              {numAmt > 0 && (
                <div className="text-xs text-amber-600 dark:text-amber-400/90 font-semibold text-right dir-rtl">
                  {tafqeet(numAmt)} {debt.currency === 'YER' ? 'ريال يمني' : debt.currency === 'SAR' ? 'ريال سعودي' : 'دولار أمريكي'}
                </div>
              )}

              {/* Quick Amount Buttons */}
              <div className="grid grid-cols-5 gap-1.5 dir-ltr">
                {[100, 500, 1000, 2500, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAdd(amt)}
                    className="py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-mono font-bold text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg btn-press cursor-pointer"
                  >
                    +{amt}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAmount(maxAllowed.toString())}
                  className="col-span-5 py-2 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20 btn-press cursor-pointer"
                >
                  تعبئة المبلغ المتبقي بالكامل ({maxAllowed.toLocaleString()})
                </button>
              </div>

              <motion.button
                whileHover={{ y: -1.5, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                type="submit"
                disabled={!numAmt || numAmt <= 0 || numAmt > maxAllowed}
                className={`w-full py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                  !numAmt || numAmt <= 0 || numAmt > maxAllowed ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                تأكيد السداد
              </motion.button>
            </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
