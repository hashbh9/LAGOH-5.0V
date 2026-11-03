import React, { useState } from 'react';
import {
  Settings,
  Wifi,
  Pencil,
  Trash2,
  Globe,
  Router,
  Download,
  Smartphone,
  Calendar,
  KeyRound,
  Shield,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultNetwork } from '../../types';
import { escapeHTML } from '../../utils/helpers';
import { downloadWifiMobileConfig } from '../../utils/wifiHelpers';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { EyeToggleButton } from '../EyeToggleButton';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { CopyButton } from '../CopyButton';

interface NetworkSettingsModalProps {
  isOpen: boolean;
  network: VaultNetwork | null;
  isReadOnly?: boolean;
  onClose: () => void;
  onEdit: (net: VaultNetwork) => void;
  onDelete: (id: string) => void;
  onOpenRouterModal: (net: VaultNetwork) => void;
  onSaveQrImage: (net: VaultNetwork) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

type SettingsTab = 'info' | 'router';

export const NetworkSettingsModal: React.FC<NetworkSettingsModalProps> = ({
  isOpen,
  network,
  isReadOnly = false,
  onClose,
  onEdit,
  onDelete,
  onOpenRouterModal,
  onSaveQrImage,
  onShowToast,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SettingsTab>('info');
  const [showPassword, setShowPassword] = useState(false);
  const [showIpPassword, setShowIpPassword] = useState(false);

  const handleEditClick = () => {
    if (isReadOnly) {
      onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لتعديل الشبكة', 'warning');
      return;
    }
    onClose();
    if (network) onEdit(network);
  };

  const handleDeleteClick = () => {
    if (isReadOnly) {
      onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لحذف الشبكة', 'warning');
      return;
    }
    onClose();
    if (network) onDelete(network.id);
  };

  return (
    <AnimatePresence>
      {isOpen && network && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[160] flex items-center justify-center p-4 modal-overlay"
        >
          {/* Modal Container with identical borders and roundings to other modals */}
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl text-right"
          >
          {/* Top Header Bar */}
          <FloatingModalHeader
            title="إعدادات الشبكة"
            subtitle={escapeHTML(network.ssid)}
            icon={<Settings className="w-6 h-6 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />}
            onClose={onClose}
            tooltipContent="إغلاق إعدادات الشبكة"
          />

          <div className="px-5 pb-6 pt-1 space-y-4">
            {/* Segmented Tabs Navigation */}
          <div className="flex p-1 bg-slate-100 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800/80 relative select-none">
            <button
              type="button"
              onClick={() => setActiveSubTab('info')}
              className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer active:scale-95 ${
                activeSubTab === 'info'
                  ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>بيانات الشبكة</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('router')}
              className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer active:scale-95 ${
                activeSubTab === 'router'
                  ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>الراوتر والـ IP</span>
              {network.enableIp && (
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
              )}
            </button>
          </div>

          {/* Body Content */}
          <div className="space-y-4">
            <AnimatePresence mode="wait">
              {activeSubTab === 'info' ? (
                /* TAB 1: Network Details & Quick Tools */
                <motion.div
                  key="tab-info"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-3.5"
                >
                  {/* Wi-Fi Password Section */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-medium">
                      <span className="flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        كلمة سر الـ Wi-Fi
                      </span>
                      <div className="flex items-center gap-1.5">
                        {/* Security Type Badge */}
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 flex items-center gap-1">
                          <Shield className="w-2.5 h-2.5" />
                          <span>
                            {network.securityType === 'nopass'
                              ? 'شبكة مفتوحة'
                              : network.securityType === 'WPA_WPA2'
                              ? 'WPA/WPA2'
                              : network.securityType || 'WPA2'}
                          </span>
                        </span>
                        {network.isHidden && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                            شبكة مخفية
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 min-w-0 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                      {network.securityType === 'nopass' ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm truncate">
                          شبكة مفتوحة (لا تتطلب كلمة سر)
                        </span>
                      ) : (
                        <span
                          className="font-mono text-cyan-700 dark:text-cyan-300 tracking-wider font-bold text-sm dir-ltr select-all truncate min-w-0 flex-1"
                          title={showPassword ? network.password : undefined}
                        >
                          {showPassword ? escapeHTML(network.password) : '••••••••••••'}
                        </span>
                      )}

                      {network.securityType !== 'nopass' && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <EyeToggleButton
                            show={showPassword}
                            onToggle={() => setShowPassword(!showPassword)}
                            variant="input"
                            iconClassName="w-4 h-4"
                          />

                          <CopyButton
                            textToCopy={network.password}
                            label="كلمة سر Wi-Fi"
                            size="sm"
                            className="shrink-0"
                            onShowToast={onShowToast}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tools Section */}
                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">أدوات إضافية</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onSaveQrImage(network)}
                        className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-950/60 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-800 text-xs font-semibold transition-all btn-press cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>حفظ QR كصورة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          downloadWifiMobileConfig(network);
                          onShowToast('تم تنزيل ملف تكوين Wi-Fi (.mobileconfig)');
                        }}
                        className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-950/60 dark:hover:bg-slate-800 text-cyan-600 dark:text-cyan-400 border border-slate-200 dark:border-slate-800 text-xs font-semibold transition-all btn-press cursor-pointer"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>ملف تكوين للهاتف</span>
                      </button>
                    </div>
                  </div>

                  {network.date && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>تاريخ الحفظ: {network.date}</span>
                    </div>
                  )}
                </motion.div>
              ) : (
                /* TAB 2: Router & IP Configuration */
                <motion.div
                  key="tab-router"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-3.5"
                >
                  {/* Direct Router Action Button */}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRouterModal(network);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600/25 to-indigo-600/25 hover:from-purple-600/35 hover:to-indigo-600/35 text-purple-800 dark:text-purple-200 border border-purple-500/30 text-xs font-bold transition-all btn-press shadow-sm cursor-pointer"
                  >
                    <Router className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>دخول صفحة الراوتر (مع نسخ كلمة السر)</span>
                  </button>

                  {/* IP Address Details */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-gradient-to-br dark:from-slate-900/80 dark:to-slate-950/80 border border-slate-200 dark:border-cyan-500/30 text-xs">
                      <span className="text-slate-600 dark:text-slate-400 font-medium">عنوان IP للراوتر:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-cyan-600 dark:text-cyan-300 font-bold dir-ltr">
                          {network.ipAddress || '192.168.1.1'}
                        </span>
                        <CopyButton
                          textToCopy={network.ipAddress || '192.168.1.1'}
                          label="عنوان IP"
                          size="sm"
                          onShowToast={onShowToast}
                        />
                      </div>
                    </div>

                    {/* Admin Credentials */}
                    {network.hasIpUsername !== false && Boolean(network.ipUsername) ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-gradient-to-br dark:from-slate-900/80 dark:to-slate-950/80 border border-slate-200 dark:border-cyan-500/30 text-xs">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">اسم المستخدم:</span>
                          <div className="flex items-center justify-between font-mono font-bold text-slate-900 dark:text-slate-200">
                            <span className="truncate">{escapeHTML(network.ipUsername || 'admin')}</span>
                            <CopyButton
                              textToCopy={network.ipUsername || 'admin'}
                              label="اسم المستخدم"
                              size="sm"
                              onShowToast={onShowToast}
                            />
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-gradient-to-br dark:from-slate-900/80 dark:to-slate-950/80 border border-slate-200 dark:border-cyan-500/30 text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">كلمة سر الأدمن:</span>
                            <button
                              type="button"
                              onClick={() => setShowIpPassword(!showIpPassword)}
                              className="text-[10px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                            >
                              {showIpPassword ? 'إخفاء' : 'إظهار'}
                            </button>
                          </div>
                          <div className="flex items-center justify-between font-mono font-bold text-purple-600 dark:text-purple-300">
                            <span className="truncate">
                              {showIpPassword ? escapeHTML(network.ipPassword || 'admin') : '••••'}
                            </span>
                            <CopyButton
                              textToCopy={network.ipPassword || 'admin'}
                              label="كلمة سر الأدمن"
                              size="sm"
                              onShowToast={onShowToast}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-gradient-to-br dark:from-slate-900/80 dark:to-slate-950/80 border border-slate-200 dark:border-cyan-500/30 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-500">كلمة سر الأدمن (بدون اسم مستخدم):</span>
                          <button
                            type="button"
                            onClick={() => setShowIpPassword(!showIpPassword)}
                            className="text-[10px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                          >
                            {showIpPassword ? 'إخفاء' : 'إظهار'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between font-mono font-bold text-purple-700 dark:text-purple-300">
                          <span className="text-sm">
                            {showIpPassword ? escapeHTML(network.ipPassword || 'admin') : '••••••••••••'}
                          </span>
                          <CopyButton
                            textToCopy={network.ipPassword || 'admin'}
                            label="كلمة سر الأدمن"
                            size="sm"
                            onShowToast={onShowToast}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {!network.enableIp && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      القيم المعروضة أعلاه هي القيم الافتراضية للراوتر. لتخصيص عنوان IP مختلف أو كلمة سر خاصة بالأدمن، اضغط على زر &quot;تعديل الشبكة&quot; بالأسفل.
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer Actions: Delete & Edit */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700/50 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleDeleteClick}
              className="h-10 flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-xs font-semibold transition-all btn-press cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف الشبكة</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={handleEditClick}
                className="h-10 flex items-center justify-center gap-1.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 hover:brightness-110 text-white text-xs font-bold shadow-md shadow-cyan-950/40 transition-all btn-press cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>تعديل الشبكة</span>
              </button>
            </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
  );
};
