import React, { useState, useEffect, useRef } from 'react';
import {
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Debt, Currency, DebtType } from '../../types';
import { tafqeet } from '../../utils/tafqeet';
import { CustomSelect } from '../CustomSelect';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddTransactionModalProps {
  isOpen: boolean;
  debtToEdit: Debt | null;
  onClose: () => void;
  onSave: (amt: number, curr: Currency, type: DebtType, note: string, id?: string) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  isOpen,
  debtToEdit,
  onClose,
  onSave,
}) => {
  const [currency, setCurrency] = useState<Currency>('YER');
  const [amount, setAmount] = useState<string>('');
  const [type, setType] = useState<DebtType>('to_me');
  const [note, setNote] = useState<string>('');
  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (debtToEdit) {
      setCurrency(debtToEdit.currency || 'YER');
      setAmount(debtToEdit.amount ? debtToEdit.amount.toString() : '');
      setType(debtToEdit.type || 'to_me');
      setNote(debtToEdit.note || '');
    } else {
      setCurrency('YER');
      setAmount('');
      setType('to_me');
      setNote('');
    }
  }, [debtToEdit, isOpen]);

  // Auto-focus amount input immediately when modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0 || !note.trim()) return;
    onSave(val, currency, type, note.trim(), debtToEdit?.id);
  };

  const numAmt = parseFloat(amount) || 0;

  return (
    <AnimatePresence>
      {isOpen && (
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
            className="w-full max-w-sm modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={debtToEdit ? 'تعديل المعاملة' : 'تسجيل دين جديد'}
              icon={<DollarSign className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة تسجيل دين"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* FORM FIELDS */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      المبلغ <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={amountInputRef}
                      autoFocus
                      type="text"
                      inputMode="decimal"
                      value={amount}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || /^\d*\.?\d*$/.test(val)) {
                          setAmount(val);
                        }
                      }}
                      placeholder="0"
                      required
                      className={`w-full h-11 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-base font-mono font-bold outline-none text-right dir-ltr placeholder-slate-400 ${
                        type === 'to_me'
                          ? 'text-emerald-600 dark:text-emerald-400 focus:border-emerald-500'
                          : 'text-rose-600 dark:text-rose-400 focus:border-rose-500'
                      }`}
                    />
                  </div>

                  <div className="w-44 sm:w-48 shrink-0">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">العملة</label>
                    <CustomSelect
                      value={currency}
                      onChange={(val) => setCurrency(val as Currency)}
                      options={[
                        { value: 'YER', label: 'ريال يمني', badge: 'ر.ي' },
                        { value: 'SAR', label: 'ريال سعودي', badge: 'ر.س' },
                        { value: 'USD', label: 'دولار أمريكي', badge: '$' },
                      ]}
                    />
                  </div>
                </div>

                {/* Tafqeet display */}
                {numAmt > 0 && (
                  <div
                    className={`text-xs font-semibold text-right dir-rtl ${
                      type === 'to_me'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {tafqeet(numAmt)}{' '}
                    {currency === 'YER' ? 'ريال يمني' : currency === 'SAR' ? 'ريال سعودي' : 'دولار أمريكي'}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">نوع المعاملة</label>
                  <div className="grid grid-cols-2 gap-2 bg-slate-100/80 dark:bg-slate-900/60 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 relative">
                    {/* زر أطلبه (دين لي) - أخضر */}
                    <button
                      type="button"
                      onClick={() => setType('to_me')}
                      className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold transition-colors duration-200 cursor-pointer select-none active:scale-[0.98] z-10 ${
                        type === 'to_me'
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400'
                      }`}
                    >
                      {type === 'to_me' && (
                        <motion.div
                          layoutId="activeTransactionTypeIndicator"
                          className="absolute inset-0 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-400 shadow-[0_0_15px_rgba(16,185,129,0.45)] -z-10"
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                      <span>أطلبه</span>
                    </button>

                    {/* زر يطلبني (دين علي) - أحمر */}
                    <button
                      type="button"
                      onClick={() => setType('i_owe')}
                      className={`relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold transition-colors duration-200 cursor-pointer select-none active:scale-[0.98] z-10 ${
                        type === 'i_owe'
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
                      }`}
                    >
                      {type === 'i_owe' && (
                        <motion.div
                          layoutId="activeTransactionTypeIndicator"
                          className="absolute inset-0 rounded-xl bg-gradient-to-l from-rose-500 to-pink-500 shadow-[0_0_15px_rgba(244,63,94,0.45)] -z-10"
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                      <ArrowDownLeft className="w-4 h-4 shrink-0" />
                      <span>يطلبني</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    البيان / الملاحظة <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="مثال: سلفة، قيمة بضاعة، إيصال مشتريات..."
                    required
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-emerald-500"
                  />
                </div>

                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="submit"
                  disabled={!numAmt || !note.trim()}
                  className={`w-full py-3.5 ${
                    type === 'to_me'
                      ? 'bg-gradient-to-l from-emerald-500 to-teal-400'
                      : 'bg-gradient-to-l from-rose-500 to-pink-500'
                  } text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                    !numAmt || !note.trim() ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  حفظ المعاملة
                </motion.button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
