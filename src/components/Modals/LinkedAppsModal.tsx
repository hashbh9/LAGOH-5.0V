import React, { useState } from 'react';
import { Copy, Check, Link as LinkIcon, Smartphone, Globe } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultApp, VaultWebsite } from '../../types';
import { escapeHTML } from '../../utils/helpers';
import { BrandIcon, isBrandIcon } from '../BrandIcons';
import { AppleEmoji } from '../AppleEmoji';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { TooltipPopover } from '../Popover';

interface LinkedAppsModalProps {
  isOpen: boolean;
  emailAddress: string;
  apps: VaultApp[];
  websites: VaultWebsite[];
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const LinkedAppsModal: React.FC<LinkedAppsModalProps> = ({
  isOpen,
  emailAddress,
  apps,
  websites,
  onClose,
  onShowToast,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [stepCopy, setStepCopy] = useState<{ id: string; step: 1 | 2 } | null>(null);

  // Combine apps and websites with type flags
  const items = [
    ...apps.map((a) => ({ ...a, itemType: 'app' as const })),
    ...websites.map((w) => ({ ...w, itemType: 'website' as const })),
  ];

  const copyToClipboardDirect = async (text: string): Promise<boolean> => {
    if (!text) return false;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, 99999);
      const res = document.execCommand('copy');
      document.body.removeChild(ta);
      return res;
    } catch {
      return false;
    }
  };

  const handleCopy = (text: string, label: string, keyId: string) => {
    copyToClipboardDirect(text);
    setCopiedId(keyId);
    onShowToast(`تم نسخ ${label}`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // زر النسخ الذكي: النقرة الأولى تنسخ اسم المستخدم، والنقرة الثانية المباشرة تنسخ كلمة السر
  const handleSequentialCopy = async (item: (VaultApp | VaultWebsite) & { itemType: 'app' | 'website' }) => {
    const userVal = item.user?.trim() || '';
    const passVal = item.pass?.trim() || '';

    if (!userVal && !passVal) return;

    if (!userVal || !passVal) {
      await copyToClipboardDirect(userVal || passVal);
      setCopiedId(`step_${item.id}`);
      onShowToast(userVal ? 'تم نسخ اسم المستخدم' : 'تم نسخ كلمة السر');
      setTimeout(() => setCopiedId(null), 1800);
      return;
    }

    // إذا كانت الخطوة 1 مفعلة -> تنفيذ الخطوة 2 (نسخ كلمة السر)
    if (stepCopy && stepCopy.id === item.id && stepCopy.step === 1) {
      await copyToClipboardDirect(passVal);
      setStepCopy({ id: item.id, step: 2 });
      setCopiedId(`step2_${item.id}`);
      onShowToast('تم نسخ كلمة السر أيضاً! (الخانتان مسجلتان بالحافظة)');
      setTimeout(() => {
        setStepCopy(null);
        setCopiedId(null);
      }, 2500);
    } else {
      // الخطوة 1: نسخ اسم المستخدم أولاً
      await copyToClipboardDirect(userVal);
      setStepCopy({ id: item.id, step: 1 });
      setCopiedId(`step1_${item.id}`);
      onShowToast('تم نسخ المستخدم! انقر ثانية لنسخ كلمة السر');
      setTimeout(() => {
        setStepCopy((prev) => (prev?.id === item.id && prev.step === 1 ? null : prev));
      }, 4500);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[160] flex items-center justify-center p-3 sm:p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-2xl modal-glass-card max-h-[90vh] rounded-3xl overflow-y-auto hide-scrollbar shadow-2xl my-auto"
          >
        
        {/* Top Header Bar */}
        <FloatingModalHeader
          title="التطبيقات والمواقع المرتبطة"
          subtitle={emailAddress}
          badge={
            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30">
              {items.length}
            </span>
          }
          icon={<LinkIcon className="w-6 h-6 text-purple-600 dark:text-purple-400 shrink-0" strokeWidth={1.75} />}
          onClose={onClose}
          tooltipContent="إغلاق نافذة التطبيقات المرتبطة"
        />

        {/* Cards Grid */}
        <div className="p-2 sm:p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center text-slate-600 dark:text-slate-400 text-xs py-12 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800/80 flex flex-col items-center justify-center gap-2">
              <LinkIcon className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-1" />
              <p className="font-semibold text-slate-800 dark:text-slate-200">لا توجد تطبيقات أو مواقع مرتبطة بهذا البريد</p>
              <p className="text-[11px] text-slate-500">يمكنك ربط التطبيقات عند إضافتها من قسم المحفظة</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:gap-3.5">
              {items.map((item) => {
                const userCopyKey = `usr_${item.id}`;
                const passCopyKey = `pass_${item.id}`;
                const isUserCopied = copiedId === userCopyKey;
                const isPassCopied = copiedId === passCopyKey;
                const itemStep = stepCopy?.id === item.id ? stepCopy.step : null;

                return (
                  <div
                    key={item.id}
                    className="p-2 sm:p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-purple-500/40 transition-all flex flex-col justify-between gap-2 relative"
                  >
                    {/* Header: Icon + Name + Badge */}
                    <div className="flex items-center justify-between gap-1.5 border-b border-slate-100 dark:border-slate-800/80 pb-1.5 sm:pb-2">
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <div className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center shrink-0">
                          {item.customIconUrl ? (
                            <img src={item.customIconUrl} alt="icon" className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />
                          ) : isBrandIcon(item.icon || '') ? (
                            <BrandIcon id={item.icon || ''} className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                          ) : item.icon ? (
                            <AppleEmoji emoji={item.icon} className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                          ) : item.itemType === 'app' ? (
                            <Smartphone className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-purple-600 dark:text-purple-400" />
                          ) : (
                            <Globe className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-blue-600 dark:text-blue-400" />
                          )}
                        </div>
                        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {escapeHTML(item.name)}
                        </span>
                      </div>

                      <span
                        className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold rounded-md border shrink-0 ${
                          item.itemType === 'app'
                            ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30'
                            : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30'
                        }`}
                      >
                        {item.itemType === 'app' ? 'تطبيق' : 'موقع'}
                      </span>
                    </div>

                    {/* Data Fields: Compact Rows */}
                    <div className="space-y-1.5 text-xs">
                      {/* Username Row */}
                      {item.user ? (
                        <TooltipPopover content="اضغط للنسخ" placement="top" triggerClassName="w-full">
                          <div
                            onClick={() => handleCopy(item.user, 'اسم المستخدم', userCopyKey)}
                            className="w-full flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-950/70 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200/70 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-1 min-w-0 flex-1">
                              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-semibold shrink-0">المستخدم:</span>
                              <span className="text-slate-900 dark:text-white font-mono text-[11px] sm:text-xs truncate dir-ltr text-right select-all">
                                {escapeHTML(item.user)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(item.user, 'اسم المستخدم', userCopyKey);
                              }}
                              className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold transition-all shrink-0 cursor-pointer ${
                                isUserCopied
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                                  : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60 shadow-2xs'
                              }`}
                            >
                              {isUserCopied ? (
                                <>
                                  <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 dark:text-emerald-400" />
                                  <span>تم</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-500" />
                                  <span>نسخ</span>
                                </>
                              )}
                            </button>
                          </div>
                        </TooltipPopover>
                      ) : null}

                      {/* Password Row */}
                      {item.pass ? (
                        <TooltipPopover content="اضغط للنسخ" placement="top" triggerClassName="w-full">
                          <div
                            onClick={() => handleCopy(item.pass, 'كلمة المرور', passCopyKey)}
                            className="w-full flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-950/70 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200/70 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-1 min-w-0 flex-1">
                              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-semibold shrink-0">السر:</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px] sm:text-xs font-bold truncate dir-ltr text-right select-all">
                                {escapeHTML(item.pass)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(item.pass, 'كلمة المرور', passCopyKey);
                              }}
                              className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold transition-all shrink-0 cursor-pointer ${
                                isPassCopied
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                                  : 'bg-purple-50 hover:bg-purple-100 dark:bg-purple-600/20 dark:hover:bg-purple-600/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 shadow-2xs'
                              }`}
                            >
                              {isPassCopied ? (
                                <>
                                  <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 dark:text-emerald-400" />
                                  <span>تم</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-600 dark:text-purple-400" />
                                  <span>نسخ</span>
                                </>
                              )}
                            </button>
                          </div>
                        </TooltipPopover>
                      ) : null}
                    </div>

                    {/* زر النسخ الذكي */}
                    <button
                      type="button"
                      onClick={() => handleSequentialCopy(item)}
                      className={`w-full py-1.5 px-2 rounded-xl text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer truncate ${
                        itemStep === 2
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 shadow-xs'
                          : itemStep === 1
                          ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40 animate-pulse shadow-xs'
                          : 'bg-gradient-to-r from-purple-600/10 to-blue-600/10 hover:from-purple-600/20 hover:to-blue-600/20 dark:from-purple-900/30 dark:to-blue-900/30 text-purple-700 dark:text-purple-300 border border-purple-300/80 dark:border-purple-700/60 shadow-xs'
                      }`}
                    >
                      {itemStep === 2 ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">✓ كلاهما بالحافظة</span>
                        </>
                      ) : itemStep === 1 ? (
                        <>
                          <Copy className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className="truncate">✓ انقر لكلمة السر 🔑</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                          <span className="truncate">نسخ ذكي (الخانتين)</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
