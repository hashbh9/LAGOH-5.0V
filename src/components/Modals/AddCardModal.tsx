import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultCard } from '../../types';
import { detectCardBrand, formatCardNumberByBrand } from '../../utils/cardDetector';
import { CreditCardDisplay } from '../CreditCardDisplay';
import { EyeToggleButton } from '../EyeToggleButton';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { CreditCard } from 'lucide-react';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddCardModalProps {
  isOpen: boolean;
  cardToEdit: VaultCard | null;
  onClose: () => void;
  onSave: (name: string, holder: string, num: string, exp: string, cvv: string, id?: string) => void;
}

export const AddCardModal: React.FC<AddCardModalProps> = ({
  isOpen,
  cardToEdit,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [holder, setHolder] = useState('');
  const [number, setNumber] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [showCvv, setShowCvv] = useState(false);

  useEffect(() => {
    if (cardToEdit) {
      setName(cardToEdit.name || '');
      setHolder(cardToEdit.cardHolder || '');
      setNumber(cardToEdit.number || '');
      setExp(cardToEdit.exp || '');
      setCvv(cardToEdit.cvv || '');
    } else {
      setName('');
      setHolder('');
      setNumber('');
      setExp('');
      setCvv('');
    }
  }, [cardToEdit, isOpen]);

  const detectedBrand = detectCardBrand(number);

  const handleCardNumberChange = (val: string) => {
    const rawDigits = val.replace(/\D/g, '');
    const brandInfo = detectCardBrand(rawDigits);
    const formatted = formatCardNumberByBrand(rawDigits, brandInfo);
    setNumber(formatted);
  };

  const handleExpiryChange = (val: string) => {
    let v = val.replace(/\D/g, '');
    if (v.length >= 2) {
      let month = parseInt(v.substring(0, 2));
      if (month > 12) month = 12;
      if (month === 0) month = 1;
      v = month.toString().padStart(2, '0') + (v.length > 2 ? '/' + v.substring(2, 4) : '');
    }
    setExp(v);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !holder.trim() || !number.trim() || !exp.trim()) return;
    onSave(name.trim(), holder.trim().toUpperCase(), number.replace(/\s/g, ''), exp.trim(), cvv.trim(), cardToEdit?.id);
  };

  const isValid = name.trim() !== '' && holder.trim() !== '' && number.replace(/\s/g, '').length >= 15 && exp.length === 5;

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
            className="w-full max-w-sm modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={cardToEdit ? 'تعديل البطاقة البنكية' : 'إضافة بطاقة بنكية'}
              icon={<CreditCard className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة البطاقة"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              {/* Live Card Preview with Offline Brand Detection - Static Non-interactive */}
              <CreditCardDisplay
                bankName={name || 'اسم البنك'}
                cardHolder={holder || 'CARDHOLDER NAME'}
                cardNumber={number}
                expDate={exp || 'MM/YY'}
                cvv={cvv}
                brand={detectedBrand}
                isUnmasked={true}
                showStatusBadge={true}
                interactive={false}
              />

              <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              وصف / اسم البنك <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: بطاقة الراجحي"
              required
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              الاسم على البطاقة <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              placeholder="CARDHOLDER NAME"
              required
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-orange-500 uppercase dir-ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              رقم البطاقة <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={number}
              onChange={(e) => handleCardNumberChange(e.target.value)}
              placeholder="XXXX XXXX XXXX XXXX"
              maxLength={19}
              required
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-orange-500 font-mono dir-ltr text-center tracking-widest"
            />
          </div>

          <div className="flex gap-2">
            <div className="w-1/2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">الانتهاء <span className="text-rose-500">*</span></label>
              <input
                type="text"
                value={exp}
                onChange={(e) => handleExpiryChange(e.target.value)}
                placeholder="MM/YY"
                maxLength={5}
                required
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-orange-500 font-mono dir-ltr text-center"
              />
            </div>
            <div className="w-1/2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">CVV</label>
              <div className="relative flex items-center">
                <input
                  type={showCvv ? 'text' : 'password'}
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                  placeholder="•••"
                  maxLength={4}
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-orange-500 font-mono dir-ltr text-center pr-8"
                />
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center">
                  <EyeToggleButton
                    show={showCvv}
                    onToggle={() => setShowCvv(!showCvv)}
                    iconClassName="w-3.5 h-3.5"
                  />
                </div>
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ y: -1.5, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            type="submit"
            disabled={!isValid}
            className={`w-full py-3.5 bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
              !isValid ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            تشفير وحفظ البطاقة
          </motion.button>
            </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
