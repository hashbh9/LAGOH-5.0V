import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultEmail } from '../../types';
import { EyeToggleButton } from '../EyeToggleButton';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { Mail } from 'lucide-react';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddEmailModalProps {
  isOpen: boolean;
  emailToEdit: VaultEmail | null;
  customDomains?: string[];
  onClose: () => void;
  onSave: (address: string, pass: string, id?: string) => void;
}

export const AddEmailModal: React.FC<AddEmailModalProps> = ({
  isOpen,
  emailToEdit,
  onClose,
  onSave,
}) => {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (emailToEdit) {
      setEmail(emailToEdit.address || '');
      setPass(emailToEdit.pass || '');
    } else {
      setEmail('');
      setPass('');
    }
  }, [emailToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !pass.trim()) return;
    onSave(email.trim(), pass.trim(), emailToEdit?.id);
  };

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
              title={emailToEdit ? 'تعديل البريد الإلكتروني' : 'إضافة بريد إلكتروني'}
              icon={<Mail className="w-6 h-6 text-rose-500 dark:text-rose-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة البريد"
            />

            <form onSubmit={handleSubmit} className="px-5 pb-6 pt-1 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    البريد الإلكتروني <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@domain.com"
                    required
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white font-mono dir-ltr text-right outline-none focus:border-blue-500 placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    كلمة المرور <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={pass}
                      onChange={(e) => setPass(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white font-mono tracking-wider dir-ltr text-left outline-none focus:border-blue-500 pl-3.5 pr-11 placeholder-slate-400"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center">
                      <EyeToggleButton
                        show={showPass}
                        onToggle={() => setShowPass(!showPass)}
                      />
                    </div>
                  </div>
                </div>

                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="submit"
                  disabled={!email.trim() || !pass.trim()}
                  className={`w-full py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                    !email.trim() || !pass.trim() ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  تشفير وحفظ البريد
                </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
