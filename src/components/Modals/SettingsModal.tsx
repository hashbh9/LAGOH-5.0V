import React, { useState } from 'react';
import {
  Bell,
  Download,
  Upload,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Lock,
  Smartphone,
  WifiOff,
  Eye,
  Database,
  Sliders,
  AlertTriangle,
  KeyRound,
  ClipboardPaste,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { InfoPopover } from '../Popover';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { PixelSwitch } from '../PixelSwitch';

interface SettingsModalProps {
  isOpen: boolean;
  remindersEnabled: boolean;
  isProtectionEnabled: boolean;
  isReadOnlyMode?: boolean;
  hasPin?: boolean;
  onClose: () => void;
  onToggleReminders: () => void;
  onToggleProtection: () => void;
  onToggleReadOnlyMode: () => void;
  onOpenChangePin: () => void;
  onViewRecoveryKey?: () => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onImportText?: (text: string) => void;
  onClearData: () => void;
}

type SettingsTab = 'security' | 'alerts' | 'backup';

const tabsConfig: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'security', label: 'الحماية', icon: ShieldCheck },
  { id: 'alerts', label: 'التنبيهات والنظام', icon: Bell },
  { id: 'backup', label: 'النسخ والبيانات', icon: Database },
];

const tabVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 30 : -30,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -30 : 30,
    opacity: 0,
  }),
};

const springLayoutTransition = {
  type: 'spring' as const,
  stiffness: 350,
  damping: 30,
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  remindersEnabled,
  isProtectionEnabled,
  isReadOnlyMode = false,
  hasPin = false,
  onClose,
  onToggleReminders,
  onToggleProtection,
  onToggleReadOnlyMode,
  onOpenChangePin,
  onViewRecoveryKey,
  onExport,
  onImport,
  onImportText,
  onClearData,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('security');
  const [direction, setDirection] = useState<number>(0);
  const [pasteCode, setPasteCode] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);

  const handleTabChange = (newTab: SettingsTab) => {
    if (newTab === activeTab) return;
    const currentIndex = tabsConfig.findIndex((t) => t.id === activeTab);
    const newIndex = tabsConfig.findIndex((t) => t.id === newTab);
    setDirection(newIndex > currentIndex ? 1 : -1);
    setActiveTab(newTab);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 modal-overlay overflow-y-auto"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md modal-glass-card rounded-3xl overflow-y-auto max-h-[92vh] my-auto relative border border-slate-200/80 dark:border-slate-800 hide-scrollbar"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title="إعدادات التطبيق"
              icon={<Sliders className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة الإعدادات"
            />

            {/* Sub-tabs Navigation Bar */}
            <div className="px-5 pt-1 pb-2">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 relative select-none">
                {tabsConfig.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleTabChange(tab.id)}
                      className={`relative flex-1 py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer min-h-[38px] active:scale-[0.98] z-10 ${
                        isActive
                          ? 'text-indigo-600 dark:text-indigo-300'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeSettingsTabBox"
                          className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl border border-indigo-200 dark:border-indigo-500/30 shadow-xs -z-10"
                          transition={springLayoutTransition}
                        />
                      )}
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content Container */}
            <div className="px-5 pb-6 pt-2 relative">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                {activeTab === 'security' && (
                  <motion.div
                    key="security"
                    custom={direction}
                    variants={tabVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="space-y-3.5"
                  >
                    {/* Security Overview & Master PIN */}
                    <div
                      className="p-4 rounded-2xl space-y-3 border border-indigo-500/30 bg-indigo-500/10 overflow-hidden shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isProtectionEnabled ? (
                          <ShieldCheck className="w-6 h-6 text-indigo-500 shrink-0" />
                        ) : (
                          <ShieldOff className="w-6 h-6 text-slate-400 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">الأمان والوصول</h3>
                            <InfoPopover
                              title="مستوى الأمان"
                              description="حماية الخزنة وسجلات الديون برمز PIN وتشفير محلي متين يمنع أي شخص من استعراض كلمات السر أو الحسابات بدون إذن."
                              placement="top"
                            />
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap max-w-[210px] sm:max-w-xs">
                            قفل التطبيق وتأمين الخزنة
                          </p>
                        </div>
                      </div>

                      {/* Toggle PIN Protection */}
                      <div
                        onClick={onToggleProtection}
                        className="p-3.5 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 flex justify-between items-center cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-800/60 transition-all"
                      >
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {isProtectionEnabled ? 'حماية التطبيق بالرمز السري' : 'استخدام التطبيق بدون رمز'}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate whitespace-nowrap max-w-[190px] sm:max-w-xs">
                            {isProtectionEnabled ? 'طلب الرمز عند الفتح' : 'دخول مباشر بدون رمز'}
                          </p>
                        </div>
                        <PixelSwitch
                          checked={isProtectionEnabled}
                          onChange={onToggleProtection}
                          ariaLabel="تفعيل حماية التطبيق بالرمز السري"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={onOpenChangePin}
                        className="w-full py-3 min-h-[44px] px-3.5 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-900 dark:text-white rounded-xl font-bold text-xs flex items-center justify-between border border-slate-200 dark:border-slate-700 hover:border-indigo-500/40 btn-press transition-all cursor-pointer group"
                      >
                        <span className="flex items-center gap-2">
                          <Lock className="w-4 h-4 text-indigo-500 dark:text-indigo-400 group-hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors" />
                          <span>{hasPin ? 'تغيير الرمز السري (PIN)' : 'تعيين رمز سري (PIN)'}</span>
                        </span>
                        <span className="text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">&larr;</span>
                      </button>

                      {isProtectionEnabled && hasPin && onViewRecoveryKey && (
                        <button
                          type="button"
                          onClick={onViewRecoveryKey}
                          className="w-full py-3 min-h-[44px] px-3.5 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-900 dark:text-white rounded-xl font-bold text-xs flex items-center justify-between border border-slate-200 dark:border-slate-700 hover:border-emerald-500/40 btn-press transition-all cursor-pointer group"
                        >
                          <span className="flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-emerald-500 dark:text-emerald-400 group-hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors" />
                            <span>مفتاح استرداد الطوارئ (Recovery Key)</span>
                          </span>
                          <span className="text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">&larr;</span>
                        </button>
                      )}
                    </div>

                    {/* Read-Only Mode (Safe Sharing / Guest Protection) */}
                    <div
                      className={`p-4 rounded-2xl space-y-3 transition-colors duration-250 overflow-hidden shadow-xs ${
                        isReadOnlyMode 
                          ? 'border border-amber-500/40 bg-amber-500/10' 
                          : 'border border-amber-500/20 bg-amber-500/5'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                          isReadOnlyMode
                            ? 'bg-amber-500/25 text-amber-600 dark:text-amber-300 border-amber-500/40'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                        }`}>
                          <Eye className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">وضع القراءة فقط (مشاركة آمنة)</h3>
                            <AnimatePresence initial={false}>
                              {isReadOnlyMode && (
                                <motion.span
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.8 }}
                                  transition={{ duration: 0.15 }}
                                  className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-amber-500 text-slate-900 leading-none"
                                >
                                  مفعّل
                                </motion.span>
                              )}
                            </AnimatePresence>
                            <InfoPopover
                              title="وضع القراءة فقط"
                              description="يمنع إجراء أي إضافات أو تعديلات أو حذف في سجلات الديون أو بيانات الخزينة. يتطلب الرمز السري أو البصمة لتعطيله، مما يحمي خصوصيتك وأمان بياناتك عند إعطاء الهاتف لشخص آخر."
                              placement="top"
                            />
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate whitespace-nowrap max-w-[210px] sm:max-w-xs">
                            قفل التعديل عند إعطاء الهاتف لشخص آخر
                          </p>
                        </div>
                      </div>

                      {/* Toggle Switch */}
                      <div
                        onClick={onToggleReadOnlyMode}
                        className="p-3.5 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 flex justify-between items-center cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {isReadOnlyMode ? 'الوضع مفعل (التعديل والحذف مقفلان)' : 'الوضع معطل (التعديل متاح)'}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate whitespace-nowrap max-w-[190px] sm:max-w-xs">
                            {isReadOnlyMode ? 'يتطلب البصمة أو الرمز لتعطيله' : 'اضغط لتفعيل القفل المؤقت'}
                          </p>
                        </div>
                        <PixelSwitch
                          checked={!!isReadOnlyMode}
                          onChange={onToggleReadOnlyMode}
                          ariaLabel="تفعيل وضع القراءة فقط"
                        />
                      </div>

                      {/* Conditional Read-Only Explanatory Callout */}
                      <AnimatePresence initial={false}>
                        {isReadOnlyMode && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={springLayoutTransition}
                            className="overflow-hidden"
                          >
                            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200 font-medium leading-relaxed">
                              تنبيه أمان: تم قفل جميع عمليات الإضافة والتعديل والحذف في التطبيق لحماية الخصوصية.
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'alerts' && (
                  <motion.div
                    key="alerts"
                    custom={direction}
                    variants={tabVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="space-y-3.5"
                  >
                    {/* Reminders Toggle */}
                    <div
                      onClick={onToggleReminders}
                      className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex justify-between items-center cursor-pointer hover:border-amber-500/50 transition-all overflow-hidden shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                          <Bell className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">إشعارات وتنبيهات الديون</h3>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap max-w-[190px] sm:max-w-xs">
                            تنبيه دوري بمواعيد استحقاق السداد
                          </p>
                        </div>
                      </div>
                      <PixelSwitch
                        checked={remindersEnabled}
                        onChange={onToggleReminders}
                        ariaLabel="تفعيل إشعارات وتنبيهات الديون"
                      />
                    </div>

                    {/* Offline Android Status Card */}
                    <div
                      className="p-4 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 flex items-center gap-3 overflow-hidden shadow-xs"
                    >
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-xs font-bold text-cyan-800 dark:text-cyan-300 truncate">تطبيق أندرويد أوفلاين 100%</h3>
                          <WifiOff className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                          <InfoPopover
                            title="العمل بدون إنترنت"
                            description="كافة البيانات مشفرة ومخزنة محلياً في جهازك فقط، ولا يتم إرسال أي حرف أو رقم لخوادم خارجية."
                            placement="top"
                            iconClassName="text-cyan-600 dark:text-cyan-400 hover:text-cyan-800"
                          />
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5 truncate whitespace-nowrap max-w-[210px] sm:max-w-xs">
                          الخزنة ورموز QR تعمل محلياً أوفلاين
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'backup' && (
                  <motion.div
                    key="backup"
                    custom={direction}
                    variants={tabVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="space-y-3.5"
                  >
                    {/* Backup Management */}
                    <div
                      className="p-4 rounded-2xl space-y-3 border border-emerald-500/30 bg-emerald-500/10 overflow-hidden shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                          <Database className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">النسخ الاحتياطي والاستعادة</h3>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap max-w-[210px] sm:max-w-xs">
                            تصدير واستيراد البيانات محلياً كملف JSON
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={onExport}
                          className="py-3 min-h-[42px] bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 hover:brightness-110 btn-press cursor-pointer transition-all"
                        >
                          <Download className="w-4 h-4" /> تصدير ومشاركة
                        </button>
                        <label className="py-3 min-h-[42px] bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 hover:brightness-110 btn-press cursor-pointer transition-all text-center">
                          <Upload className="w-4 h-4" /> استعادة من ملف
                          <input type="file" accept=".json" onChange={onImport} className="hidden" />
                        </label>
                      </div>

                      {/* Paste Code Restore Alternative for Cordova */}
                      {onImportText && (
                        <div className="pt-1 border-t border-emerald-500/20">
                          <button
                            type="button"
                            onClick={() => setShowPasteBox(!showPasteBox)}
                            className="w-full py-1.5 text-center text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <ClipboardPaste className="w-3.5 h-3.5" />
                            {showPasteBox ? 'إخفاء خانة لصق الكود' : 'أو استعادة عبر لصق كود النسخة'}
                          </button>

                          {showPasteBox && (
                            <div className="mt-2 space-y-2">
                              <textarea
                                rows={3}
                                value={pasteCode}
                                onChange={(e) => setPasteCode(e.target.value)}
                                placeholder="الصق كود النسخة الاحتياطية (JSON) هنا..."
                                className="w-full p-2.5 text-[11px] font-mono rounded-xl bg-slate-50 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-emerald-500/40 outline-none resize-none dir-ltr text-left placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                              />
                              <button
                                type="button"
                                disabled={!pasteCode.trim()}
                                onClick={() => {
                                  if (pasteCode.trim() && onImportText) {
                                    onImportText(pasteCode.trim());
                                    setPasteCode('');
                                    setShowPasteBox(false);
                                  }
                                }}
                                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all"
                              >
                                <Upload className="w-3.5 h-3.5" /> تأكيد واستعادة البيانات
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Danger Zone */}
                    <div
                      className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 space-y-3 overflow-hidden shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/30">
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-rose-500 truncate">
                            منطقة الخطر (مسح البيانات)
                          </h3>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap">
                            حذف كافة السجلات والذمم والخزنة نهائياً
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onClearData}
                        className="w-full py-3 min-h-[44px] bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-xl font-bold text-xs border border-rose-400/40 shadow-lg shadow-rose-900/30 btn-press transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>مسح جميع البيانات نهائياً</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
