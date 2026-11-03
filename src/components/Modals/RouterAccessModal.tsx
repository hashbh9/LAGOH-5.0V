import React, { useState, useEffect } from 'react';
import {
  Router,
  ExternalLink,
  Key,
  User,
  Globe,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultNetwork } from '../../types';
import { EyeToggleButton } from '../EyeToggleButton';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { TooltipPopover } from '../Popover';
import { AnimatedCopyIcon } from '../AnimatedCopyIcon';
import { openExternalUrl } from '../../utils/helpers';

interface RouterAccessModalProps {
  isOpen: boolean;
  network: VaultNetwork | null;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const RouterAccessModal: React.FC<RouterAccessModalProps> = ({
  isOpen,
  network,
  onClose,
  onShowToast,
}) => {
  const [showPass, setShowPass] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [copiedUser, setCopiedUser] = useState(false);
  const [copiedIp, setCopiedIp] = useState(false);

  const ipAddress = network?.ipAddress || '192.168.1.1';
  const hasUsername = network?.hasIpUsername !== false && Boolean(network?.ipUsername);
  const username = network?.ipUsername || 'admin';
  const password = network?.ipPassword || network?.password || 'admin';
  const cleanIp = ipAddress.replace(/^https?:\/\//i, '');
  const routerUrl = `http://${cleanIp}`;

  // نسخ كلمة السر تلقائياً عند فتح النافذة
  useEffect(() => {
    if (isOpen && password) {
      navigator.clipboard.writeText(password).catch(() => {});
    }
  }, [isOpen, password]);

  if (!network) return null;

  const handleCopyUser = () => {
    navigator.clipboard.writeText(username);
    setCopiedUser(true);
    onShowToast(`تم نسخ اسم المستخدم (${username})`);
    setTimeout(() => setCopiedUser(false), 2000);
  };

  const handleCopyPass = () => {
    navigator.clipboard.writeText(password);
    setCopiedPass(true);
    onShowToast('تم نسخ كلمة سر الراوتر بنجاح');
    setTimeout(() => setCopiedPass(false), 2000);
  };

  const handleCopyIp = () => {
    navigator.clipboard.writeText(cleanIp);
    setCopiedIp(true);
    onShowToast(`تم نسخ عنوان IP (${cleanIp})`);
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const handleOpenRouter = () => {
    // 1. نسخ كلمة السر في الحافظة فورياً لتسهيل اللصق المباشر
    navigator.clipboard.writeText(password).catch(() => {});
    setCopiedPass(true);

    // 2. محاولة الدخول المباشر مع بيانات الاعتماد المضمنة عبر متصفح النظام
    const authUrl = hasUsername
      ? `http://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${cleanIp}`
      : `http://:${encodeURIComponent(password)}@${cleanIp}`;

    try {
      openExternalUrl(authUrl);
    } catch {
      openExternalUrl(routerUrl);
    }

    onShowToast(`تم فتح صفحة الراوتر (${cleanIp}) ونسخ كلمة المرور للحافظة`);
    setTimeout(() => setCopiedPass(false), 3000);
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
            className="w-full max-w-md modal-glass-card relative shadow-2xl my-auto overflow-y-auto max-h-[92vh] hide-scrollbar"
          >
            {/* Header */}
            <FloatingModalHeader
              title="دخول لصفحة الراوتر"
              subtitle={`الشبكة: ${network?.ssid || ''}`}
              icon={<Router className="w-6 h-6 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق"
            />

            {/* Content Body */}
            <div className="px-5 pb-6 pt-1 space-y-3">
              {/* Credentials Card */}
              {hasUsername ? (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {/* Username Field */}
                  <div className="bg-slate-50 dark:bg-slate-900/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                      <User className="w-3 h-3 text-slate-400" /> اسم المستخدم:
                    </span>
                    <div className="flex justify-between items-center font-mono font-bold text-slate-900 dark:text-slate-200 dir-ltr pt-1">
                      <span className="truncate">{username}</span>
                      <TooltipPopover content="نسخ اسم المستخدم" placement="top">
                        <button
                          type="button"
                          onClick={handleCopyUser}
                          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                          aria-label="نسخ اسم المستخدم"
                        >
                          <AnimatedCopyIcon
                            isCopied={copiedUser}
                            size={13}
                            className="w-6 h-6 rounded-md bg-slate-200/60 dark:bg-slate-800/80 flex items-center justify-center shrink-0"
                            copyIconClassName="text-slate-400 hover:text-cyan-500"
                            checkIconClassName="text-emerald-500"
                          />
                        </button>
                      </TooltipPopover>
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="bg-slate-50 dark:bg-slate-900/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                      <Key className="w-3 h-3 text-amber-500" /> كلمة سر الراوتر:
                    </span>
                    <div className="flex justify-between items-center font-mono font-bold text-amber-600 dark:text-amber-300 dir-ltr pt-1">
                      <span className="truncate">{showPass ? password : '••••••••'}</span>
                      <div className="flex items-center gap-1">
                        <EyeToggleButton
                          show={showPass}
                          onToggle={() => setShowPass(!showPass)}
                          iconClassName="w-3.5 h-3.5"
                        />
                        <TooltipPopover content="نسخ كلمة السر" placement="top">
                          <button
                            type="button"
                            onClick={handleCopyPass}
                            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                            aria-label="نسخ كلمة السر"
                          >
                            <AnimatedCopyIcon
                              isCopied={copiedPass}
                              size={13}
                              className="w-6 h-6 rounded-md bg-slate-200/60 dark:bg-slate-800/80 flex items-center justify-center shrink-0"
                              copyIconClassName="text-slate-400 hover:text-amber-500"
                              checkIconClassName="text-emerald-500"
                            />
                          </button>
                        </TooltipPopover>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 dark:bg-slate-900/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium mb-1">
                      <Key className="w-3.5 h-3.5 text-amber-500" /> كلمة سر الراوتر:
                    </span>
                    <span className="font-mono font-bold text-base text-amber-600 dark:text-amber-300 dir-ltr block">
                      {showPass ? password : '••••••••••••'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <EyeToggleButton
                      show={showPass}
                      onToggle={() => setShowPass(!showPass)}
                      iconClassName="w-4 h-4"
                    />
                    <TooltipPopover content="نسخ كلمة السر" placement="top">
                      <button
                        type="button"
                        onClick={handleCopyPass}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 text-xs font-semibold transition-all btn-press cursor-pointer"
                        aria-label="نسخ كلمة السر"
                      >
                        <AnimatedCopyIcon
                          isCopied={copiedPass}
                          size={14}
                          className="w-4 h-4 flex items-center justify-center shrink-0"
                          copyIconClassName="text-cyan-600 dark:text-cyan-400"
                          checkIconClassName="text-emerald-500"
                        />
                        <span>{copiedPass ? 'تم النسخ' : 'نسخ'}</span>
                      </button>
                    </TooltipPopover>
                  </div>
                </div>
              )}

              {/* IP Address Details */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-cyan-500" />
                  عنوان IP الراوتر:
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold dir-ltr">
                    {cleanIp}
                  </span>
                  <TooltipPopover content="نسخ عنوان IP" placement="top">
                    <button
                      type="button"
                      onClick={handleCopyIp}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      aria-label="نسخ عنوان IP"
                    >
                      <AnimatedCopyIcon
                        isCopied={copiedIp}
                        size={13}
                        className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                        copyIconClassName="text-slate-400"
                        checkIconClassName="text-emerald-500"
                      />
                    </button>
                  </TooltipPopover>
                </div>
              </div>

              {/* Direct Launch Action Button */}
              <div className="pt-1">
                <motion.button
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  type="button"
                  onClick={handleOpenRouter}
                  className="w-full py-3.5 bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 hover:brightness-110 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>دخول لصفحة الراوتر ({cleanIp})</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
