import React, { useState, useMemo } from 'react';
import {
  Wifi,
  Plus,
  Shield,
  QrCode,
  Router,
  Key,
  Settings,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultNetwork } from '../types';
import { escapeHTML } from '../utils/helpers';
import { downloadWifiQrCard } from '../utils/wifiHelpers';
import { RouterAccessModal } from './Modals/RouterAccessModal';
import { NetworkSettingsModal } from './Modals/NetworkSettingsModal';
import { AnimatedCopyIcon } from './AnimatedCopyIcon';
import { CopyButton } from './CopyButton';

interface NetworksTabProps {
  networks: VaultNetwork[];
  searchTerm?: string;
  isReadOnly?: boolean;
  onAddNetwork: () => void;
  onEditNetwork: (net: VaultNetwork) => void;
  onDeleteNetwork: (id: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
  onOpenQr: (net: VaultNetwork) => void;
  onOpenSettings?: (net: VaultNetwork) => void;
  onOpenRouter?: (net: VaultNetwork) => void;
}

export const NetworksTab: React.FC<NetworksTabProps> = ({
  networks,
  searchTerm = '',
  isReadOnly = false,
  onAddNetwork,
  onEditNetwork,
  onDeleteNetwork,
  onShowToast,
  onOpenQr,
  onOpenSettings,
  onOpenRouter,
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [routerModalNet, setRouterModalNet] = useState<VaultNetwork | null>(null);
  const [settingsModalNet, setSettingsModalNet] = useState<VaultNetwork | null>(null);

  const handleCopy = (text: string, label: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    onShowToast(`تم نسخ ${label} بنجاح`);
    setTimeout(() => setCopiedField(null), 1500);
  };

  // ميزة حفظ الكوار صورة للجهاز
  const handleSaveQrImage = async (net: VaultNetwork) => {
    onShowToast('جاري إنشاء صورة رمز الـ QR وحفظها...');
    const success = await downloadWifiQrCard(net);
    if (success) {
      onShowToast('تم حفظ صورة رمز QR بنجاح في جهازك');
    } else {
      onOpenQr(net);
    }
  };

  // الدخول لصفحة الراوتر
  const handleOpenRouter = (net: VaultNetwork) => {
    if (onOpenRouter) {
      onOpenRouter(net);
    } else {
      setRouterModalNet(net);
    }
  };

  const filteredNetworks = useMemo(() => {
    const term = (searchTerm || '').toLowerCase();
    return networks.filter((net) => {
      return (
        !term ||
        net.ssid.toLowerCase().includes(term) ||
        (net.ipAddress && net.ipAddress.toLowerCase().includes(term))
      );
    });
  }, [networks, searchTerm]);

  return (
    <div className="space-y-4">
      {/* Fallback local modals if not managed externally */}
      {!onOpenSettings && (
        <>
          <RouterAccessModal
            isOpen={routerModalNet !== null}
            network={routerModalNet}
            onClose={() => setRouterModalNet(null)}
            onShowToast={onShowToast}
          />
          <NetworkSettingsModal
            isOpen={settingsModalNet !== null}
            network={settingsModalNet}
            isReadOnly={isReadOnly}
            onClose={() => setSettingsModalNet(null)}
            onEdit={onEditNetwork}
            onDelete={onDeleteNetwork}
            onOpenRouterModal={(net) => setRouterModalNet(net)}
            onSaveQrImage={handleSaveQrImage}
            onShowToast={onShowToast}
          />
        </>
      )}

      {/* Network Cards List */}
      {filteredNetworks.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
          <Wifi className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
          <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
            {searchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد شبكات مسجلة'}
          </h4>
          <p className="text-xs text-slate-500 mb-4">
            {searchTerm
              ? 'جرب البحث باسم شبكة أو عنوان IP مختلف'
              : 'قم بإضافة شبكتك الخاصة لحفظ اسم الشبكة وكلمة السر وإعدادات الـ IP'}
          </p>
          {!searchTerm && (
            <motion.button
              whileHover={{ y: -1.5, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={() => {
                if (isReadOnly) {
                  onShowToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لإضافة شبكات', 'warning');
                  return;
                }
                onAddNetwork();
              }}
              className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-500 hover:to-sky-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
            >
              <Plus className="w-4 h-4" /> إضافة شبكة جديدة
            </motion.button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start">
          <AnimatePresence mode="popLayout">
            {filteredNetworks.map((net) => {
              return (
                <motion.div
                  key={net.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  style={{ willChange: 'transform, opacity' }}
                  className="w-full bg-white/95 dark:bg-[#0b1324]/85 backdrop-blur-md rounded-xl p-3 sm:p-3.5 border border-slate-200/80 dark:border-white/10 hover:border-cyan-500/40 transition-colors duration-150 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shadow-xs relative hover:z-30 z-0 flex flex-col justify-between overflow-hidden"
                >
                  {/* Subtle Ambient Brand Glow */}
                  <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-cyan-500/10 pointer-events-none blur-2xl" />

                  <div className="flex items-center justify-between gap-2.5 relative z-10">
                    {/* معلومات الشبكة والعنوان والأيقونة */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Wifi className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />
                      <div className="min-w-0 flex-1">
                        {/* اسم الشبكة مع حد أقصى للحروف حسب حجم الشاشة */}
                        <div className="flex items-center gap-1.5">
                          <h4
                            className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white dir-ltr font-mono select-all truncate max-w-[140px] min-[360px]:max-w-[180px] min-[420px]:max-w-[240px] sm:max-w-[340px] md:max-w-[440px]"
                          >
                            {escapeHTML(net.ssid)}
                          </h4>
                          <button
                            type="button"
                            onClick={() => handleCopy(net.ssid, 'اسم الشبكة (SSID)', `ssid_${net.id}`)}
                            className="p-1 flex items-center justify-center text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:opacity-80 transition-colors shrink-0 cursor-pointer [-webkit-tap-highlight-color:transparent]"
                            aria-label="نسخ اسم الشبكة"
                          >
                            <AnimatedCopyIcon
                              isCopied={copiedField === `ssid_${net.id}`}
                              size={14}
                              className="w-4 h-4 flex items-center justify-center"
                              copyIconClassName="text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400"
                              checkIconClassName="text-emerald-500"
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* زر سريع لنسخ كلمة المرور */}
                    {net.securityType === 'nopass' ? (
                      <div className="shrink-0 flex items-center gap-1 px-2.5 py-1 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold whitespace-nowrap">
                        <Shield className="w-3.5 h-3.5" strokeWidth={1.8} />
                        <span>بدون كلمة سر</span>
                      </div>
                    ) : (
                      <CopyButton
                        textToCopy={net.password}
                        label="كلمة مرور الشبكة"
                        tooltip="نسخ كلمة مرور الشبكة"
                        variant="pill"
                        onShowToast={onShowToast}
                      >
                        <Key className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" strokeWidth={1.8} />
                        <span className="text-xs font-sans text-slate-500 dark:text-slate-400 hidden min-[380px]:inline">السر:</span>
                        <span className="tracking-widest text-[10px] text-slate-400 dark:text-slate-500">••••••</span>
                      </CopyButton>
                    )}
                  </div>

                  {/* أزرار الإجراءات الثلاثة بتوزيع متناسق */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 relative z-10">
                    {/* الدخول لصفحة الراوتر */}
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => handleOpenRouter(net)}
                      className="w-full h-8 box-border flex items-center justify-center gap-1 px-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] text-xs font-semibold whitespace-nowrap min-w-0 transition-colors"
                      aria-label="الدخول لصفحة الراوتر ونسخ بيانات الدخول"
                    >
                      <Router className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.8} />
                      <span className="truncate text-center">صفحة الراوتر</span>
                    </motion.button>

                    {/* كود QR */}
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => onOpenQr(net)}
                      className="w-full h-8 box-border flex items-center justify-center gap-1 px-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] text-xs font-semibold whitespace-nowrap min-w-0 transition-colors"
                      aria-label="عرض رمز QR ومشاركته"
                    >
                      <QrCode className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.8} />
                      <span className="truncate text-center">كود QR</span>
                    </motion.button>

                    {/* الإعدادات */}
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => {
                        if (onOpenSettings) {
                          onOpenSettings(net);
                        } else {
                          setSettingsModalNet(net);
                        }
                      }}
                      className="w-full h-8 box-border flex items-center justify-center gap-1 px-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] text-xs font-semibold whitespace-nowrap min-w-0 transition-colors"
                      aria-label="إعدادات الشبكة"
                    >
                      <Settings className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.8} />
                      <span className="truncate text-center">الإعدادات</span>
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

