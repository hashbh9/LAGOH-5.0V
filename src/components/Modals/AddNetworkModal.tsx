import React, { useState, useEffect } from 'react';
import { Wifi, Globe, Shield, Check, Router, EyeOff, User } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultNetwork, WifiSecurityType } from '../../types';
import { EyeToggleButton } from '../EyeToggleButton';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { TooltipPopover } from '../Popover';
import { PixelSwitch } from '../PixelSwitch';

const SECURITY_OPTIONS: { id: WifiSecurityType; name: string; shortName: string; tag: string }[] = [
  { id: 'WPA2', name: 'WPA2-Personal', shortName: 'WPA2', tag: 'الافتراضي والأكثر انتشاراً' },
  { id: 'WPA3', name: 'WPA3-Personal', shortName: 'WPA3', tag: 'الأعلى أماناً وتشفير' },
  { id: 'WPA_WPA2', name: 'WPA/WPA2', shortName: 'WPA/2', tag: 'مختلط (توافق واسع)' },
  { id: 'WEP', name: 'WEP', shortName: 'WEP', tag: 'تشفير كلاسيكي قديم' },
  { id: 'nopass', name: 'مفتوحة (Open)', shortName: 'مفتوحة', tag: 'بدون كلمة سر' },
];

interface AddNetworkModalProps {
  isOpen: boolean;
  networkToEdit: VaultNetwork | null;
  onClose: () => void;
  onSave: (net: Omit<VaultNetwork, 'id'>, id?: string) => void;
}

export const AddNetworkModal: React.FC<AddNetworkModalProps> = ({
  isOpen,
  networkToEdit,
  onClose,
  onSave,
}) => {
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [securityType, setSecurityType] = useState<WifiSecurityType>('WPA2');
  const [isHidden, setIsHidden] = useState(false);

  // IP Settings Toggle & Fields
  const [enableIp, setEnableIp] = useState(false);
  const [ipAddress, setIpAddress] = useState('192.168.1.1');
  const [hasIpUsername, setHasIpUsername] = useState(true);
  const [ipUsername, setIpUsername] = useState('admin');
  const [ipPassword, setIpPassword] = useState('admin');

  // Show/Hide password toggles
  const [showWifiPass, setShowWifiPass] = useState(false);
  const [showIpPass, setShowIpPass] = useState(false);

  useEffect(() => {
    if (networkToEdit) {
      setSsid(networkToEdit.ssid || '');
      setPassword(networkToEdit.password || '');
      setSecurityType(networkToEdit.securityType || 'WPA2');
      setIsHidden(networkToEdit.isHidden || false);
      setEnableIp(networkToEdit.enableIp || false);
      setIpAddress(networkToEdit.ipAddress || '192.168.1.1');
      setHasIpUsername(networkToEdit.hasIpUsername !== false);
      setIpUsername(networkToEdit.ipUsername || 'admin');
      setIpPassword(networkToEdit.ipPassword || 'admin');
    } else {
      setSsid('');
      setPassword('');
      setSecurityType('WPA2');
      setIsHidden(false);
      setEnableIp(false);
      setIpAddress('192.168.1.1');
      setHasIpUsername(true);
      setIpUsername('admin');
      setIpPassword('admin');
    }
    setShowWifiPass(false);
    setShowIpPass(false);
  }, [networkToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ssid.trim()) return;
    if (securityType !== 'nopass' && !password.trim()) return;

    onSave(
      {
        ssid: ssid.trim(),
        password: securityType === 'nopass' ? '' : password.trim(),
        securityType,
        category: networkToEdit?.category || 'home',
        notes: '',
        isHidden,
        enableIp,
        ipAddress: enableIp ? ipAddress.trim() : undefined,
        hasIpUsername: enableIp ? hasIpUsername : undefined,
        ipUsername: enableIp && hasIpUsername ? ipUsername.trim() : undefined,
        ipPassword: enableIp ? ipPassword.trim() : undefined,
      },
      networkToEdit?.id
    );
  };

  const isFormValid = ssid.trim() !== '' && (securityType === 'nopass' || password.trim() !== '');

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
            className="w-full max-w-md modal-glass-card rounded-3xl relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={networkToEdit ? 'تعديل بيانات الشبكة' : 'إضافة شبكة Wi-Fi جديدة'}
              icon={<Wifi className="w-6 h-6 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة الشبكة"
            />

            <div className="px-5 pb-6 pt-1 space-y-4">
              <form onSubmit={handleSubmit} className="space-y-4">
              {/* Mandatory Field 1: Network Name (اسم الشبكة) */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 flex justify-between">
                  <span>
                    اسم الشبكة (SSID) <span className="text-rose-500">* (إجباري)</span>
                  </span>
                </label>
                <input
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  placeholder="مثال: Home_Fiber_5G"
                  required
                  className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/70 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-cyan-500 transition-colors shadow-inner dir-ltr text-right"
                />
              </div>

              {/* Security Type Selector (مجموعة اختيارات نوع الحماية - مدمجة وصغيرة) */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>نوع الحماية والأمان</span>
                  </span>
                  <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-bold dir-ltr">
                    {SECURITY_OPTIONS.find((s) => s.id === securityType)?.name}
                  </span>
                </label>

                {/* مجموعة اختيارات مختصرة ومصغرة في شريط واحد */}
                <div className="p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-5 gap-1 relative select-none">
                  {SECURITY_OPTIONS.map((sec) => {
                    const isSelected = securityType === sec.id;
                    return (
                      <TooltipPopover key={sec.id} content={`${sec.name} - ${sec.tag}`} placement="top">
                        <button
                          type="button"
                          onClick={() => setSecurityType(sec.id)}
                          aria-label={`${sec.name} - ${sec.tag}`}
                          className={`relative w-full py-1.5 px-0.5 sm:px-1 rounded-lg text-center font-mono text-[11px] sm:text-xs font-semibold transition-colors duration-200 cursor-pointer flex items-center justify-center truncate active:scale-95 z-10 ${
                            isSelected
                              ? 'text-white font-bold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {isSelected && (
                            <motion.div
                              layoutId="activeNetworkSecurityIndicator"
                              className="absolute inset-0 bg-cyan-600 rounded-lg shadow-sm shadow-cyan-600/30 -z-10"
                              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                            />
                          )}
                          <span className="truncate">{sec.shortName}</span>
                        </button>
                      </TooltipPopover>
                    );
                  })}
                </div>
              </div>

              {/* Password Field (يصبح غير إجباري عند اختيار شبكة مفتوحة) */}
              {securityType === 'nopass' ? (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/30 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                  <span className="font-medium">شبكة مفتوحة (Open) — لا تتطلب كلمة مرور</span>
                  <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded-full font-bold">اتصال مباشر</span>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 flex justify-between">
                    <span>
                      كلمة سر الشبكة <span className="text-rose-500">* (إجباري)</span>
                    </span>
                  </label>
                    <div className="relative flex items-center">
                      <input
                        type={showWifiPass ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/70 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-cyan-500 transition-colors shadow-inner dir-ltr text-left font-mono pl-3.5 pr-11"
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center">
                        <EyeToggleButton
                          show={showWifiPass}
                          onToggle={() => setShowWifiPass(!showWifiPass)}
                        />
                      </div>
                    </div>
                </div>
              )}

              {/* Hidden Network Toggle (خيار هل الشبكة مخفية أم لا) */}
              <div
                onClick={() => setIsHidden(!isHidden)}
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-200 ${
                  isHidden
                    ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 shadow-inner'
                    : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EyeOff className={`w-4 h-4 shrink-0 ${isHidden ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 truncate">شبكة مخفية (Hidden)</h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap max-w-[210px] sm:max-w-xs">
                      إخفاء بث اسم الشبكة للعامة
                    </p>
                  </div>
                </div>

                <PixelSwitch
                  checked={isHidden}
                  onChange={setIsHidden}
                  ariaLabel="تفعيل شبكة مخفية"
                />
              </div>

              {/* Optional Toggle: IP Settings Button / Switch (زر يفتح خيار ip الشبكة) */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div
                  onClick={() => setEnableIp(!enableIp)}
                  className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-300 ${
                    enableIp
                      ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-300 dark:border-cyan-500/40 shadow-inner'
                      : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Globe className={`w-5 h-5 shrink-0 ${enableIp ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 truncate">إعدادات الـ IP والراوتر</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap max-w-[210px] sm:max-w-xs">
                        خيارات IP وصفحة الراوتر
                      </p>
                    </div>
                  </div>

                  <PixelSwitch
                    checked={enableIp}
                    onChange={setEnableIp}
                    ariaLabel="تفعيل إعدادات الـ IP والراوتر"
                  />
                </div>
              </div>

              {/* IP Settings Expansion Panel (تظهر بعد تفعيل الـ IP) */}
              <AnimatePresence>
                {enableIp && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden bg-slate-50 dark:bg-slate-950/70 p-4 rounded-xl border border-cyan-300 dark:border-cyan-500/30 space-y-3"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 mb-1 border-b border-slate-200 dark:border-slate-800 pb-2">
                      <Router className="w-4 h-4" /> خيارات الـ IP والراوتر التفصيلية
                    </div>

                    {/* IP Address Field */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">عنوان IP الشبكة / الراوتر</label>
                      <input
                        type="text"
                        value={ipAddress}
                        onChange={(e) => setIpAddress(e.target.value)}
                        placeholder="192.168.1.1"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-xs text-cyan-600 dark:text-cyan-300 font-mono outline-none focus:border-cyan-500 dir-ltr placeholder-slate-400"
                      />
                    </div>

                    {/* Router Username Option Toggle (بعض الراوترات لا تدعم اسم المستخدم) */}
                    <div
                      onClick={() => setHasIpUsername(!hasIpUsername)}
                      className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <User className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate">
                            اسم المستخدم للراوتر
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate whitespace-nowrap max-w-[160px] sm:max-w-xs">
                            {hasIpUsername ? 'مطلوب اسم مستخدم' : 'كلمة مرور فقط'}
                          </span>
                        </div>
                      </div>

                      <PixelSwitch
                        checked={hasIpUsername}
                        onChange={setHasIpUsername}
                        color="cyan"
                        ariaLabel="طلب اسم مستخدم للراوتر"
                      />
                    </div>

                    {/* Option 1: IP Username Field (تظهر فقط عند تفعيل خيار اسم المستخدم) */}
                    <AnimatePresence>
                      {hasIpUsername ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            اسم المستخدم للـ IP / الراوتر (Username)
                          </label>
                          <input
                            type="text"
                            value={ipUsername}
                            onChange={(e) => setIpUsername(e.target.value)}
                            placeholder="admin"
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-xs text-slate-900 dark:text-white font-mono outline-none focus:border-cyan-500 dir-ltr placeholder-slate-400"
                          />
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>تم إلغاء اسم المستخدم — الدخول لصفحة الراوتر يعتمد على كلمة المرور فقط.</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Option 2: IP Password (كلمة السر للـ IP / الراوتر) */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        كلمة السر للـ IP / الراوتر (Password)
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type={showIpPass ? 'text' : 'password'}
                          value={ipPassword}
                          onChange={(e) => setIpPassword(e.target.value)}
                          placeholder="admin"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-xs text-amber-600 dark:text-amber-400 font-mono outline-none focus:border-cyan-500 dir-ltr text-left pl-3 pr-10 placeholder-slate-400"
                        />
                        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center">
                          <EyeToggleButton
                            show={showIpPass}
                            onToggle={() => setShowIpPass(!showIpPass)}
                            iconClassName="w-3.5 h-3.5"
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Save Button */}
              <motion.button
                whileHover={{ y: -1.5, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                type="submit"
                disabled={!isFormValid}
                className={`w-full py-3.5 bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                  !isFormValid ? 'btn-disabled opacity-50 pointer-events-none' : ''
                }`}
              >
                <Check className="w-5 h-5" />
                {networkToEdit ? 'تحديث بيانات الشبكة' : 'حفظ الشبكة في الخزنة'}
              </motion.button>
            </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

