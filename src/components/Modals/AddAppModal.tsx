import React, { useState, useEffect, useRef } from 'react';
import { X, Upload, Sparkles, Image as ImageIcon, Crop, Trash2, RefreshCw, Mail, Phone, Unlink, Check, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { VaultApp, VaultEmail, VaultPhone } from '../../types';
import { EyeToggleButton } from '../EyeToggleButton';
import { POPULAR_30_APPS, PresetApp } from '../../data/presetAppsAndCategories';
import { BrandIcon, isBrandIcon } from '../BrandIcons';
import { AppleEmoji } from '../AppleEmoji';
import { AppleEmojiPicker } from '../AppleEmojiPicker';
import { SquareImageCropper } from '../SquareImageCropper';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';

interface AddAppModalProps {
  isOpen: boolean;
  type: 'apps' | 'websites';
  appToEdit: VaultApp | null;
  emails: VaultEmail[];
  phones?: VaultPhone[];
  onClose: () => void;
  onSave: (
    name: string,
    user: string,
    pass: string,
    emailId?: string | null,
    icon?: string,
    type?: 'apps' | 'websites',
    id?: string,
    category?: string,
    customIconUrl?: string,
    phoneId?: string | null,
    customPhone?: string | null
  ) => void;
}

export const AddAppModal: React.FC<AddAppModalProps> = ({
  isOpen,
  type,
  appToEdit,
  emails,
  phones = [],
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [linkMode, setLinkMode] = useState<'none' | 'email' | 'phone'>('none');
  const [emailId, setEmailId] = useState<string>('');
  const [phoneId, setPhoneId] = useState<string>('');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [iconEmoji, setIconEmoji] = useState<string>('📱');
  const [customIconUrl, setCustomIconUrl] = useState<string>('');
  const [rawImageForCrop, setRawImageForCrop] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [activeTabMode, setActiveTabMode] = useState<'famous' | 'emoji' | 'image'>('famous');

  const [emailSearch, setEmailSearch] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [isEmailMenuOpen, setIsEmailMenuOpen] = useState(false);
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState(false);
  const emailMenuRef = useRef<HTMLDivElement>(null);
  const phoneMenuRef = useRef<HTMLDivElement>(null);

  // Close linking menus on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emailMenuRef.current && !emailMenuRef.current.contains(event.target as Node)) {
        setIsEmailMenuOpen(false);
      }
      if (phoneMenuRef.current && !phoneMenuRef.current.contains(event.target as Node)) {
        setIsPhoneMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    setRawImageForCrop(null);
    setIsEmailMenuOpen(false);
    setIsPhoneMenuOpen(false);
    setEmailSearch('');
    setPhoneSearch('');
    if (appToEdit) {
      setName(appToEdit.name || '');
      setUser(appToEdit.user || '');
      setPass(appToEdit.pass || '');
      if (appToEdit.phoneId || appToEdit.linkedPhoneId) {
        setLinkMode('phone');
        setPhoneId(appToEdit.phoneId || appToEdit.linkedPhoneId || '');
        setEmailId('');
      } else if (appToEdit.emailId) {
        setLinkMode('email');
        setEmailId(appToEdit.emailId || '');
        setPhoneId('');
      } else {
        setLinkMode('none');
        setEmailId('');
        setPhoneId('');
      }
      setIconEmoji(appToEdit.icon || '📱');
      setCustomIconUrl(appToEdit.customIconUrl || '');
      if (appToEdit.customIconUrl) {
        setActiveTabMode('image');
      } else if (isBrandIcon(appToEdit.icon || '')) {
        setActiveTabMode('famous');
      } else {
        setActiveTabMode('emoji');
      }
    } else {
      setName('');
      setUser('');
      setPass('');
      setLinkMode('none');
      setEmailId('');
      setPhoneId('');
      setSelectedPresetId(null);
      setIconEmoji('📱');
      setCustomIconUrl('');
      setActiveTabMode('famous');
    }
  }, [appToEdit, isOpen]);

  // When selecting a preset app: Auto fills the app name and icon
  const handleSelectPresetApp = (preset: PresetApp) => {
    setSelectedPresetId(preset.id);
    setName(preset.name);
    setIconEmoji(preset.id);
    setCustomIconUrl('');
    setRawImageForCrop(null);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const changeFileInputRef = useRef<HTMLInputElement>(null);

  // Upload custom image icon from phone/device and launch square cropper
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawData = event.target?.result as string;
      if (!rawData) return;

      // Downscale image if larger than 1200px to ensure smooth loading and prevent canvas memory issues
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        if (img.width > maxDim || img.height > maxDim) {
          const ratio = Math.min(maxDim / img.width, maxDim / img.height);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            setRawImageForCrop(canvas.toDataURL('image/jpeg', 0.92));
            setSelectedPresetId(null);
            return;
          }
        }
        setRawImageForCrop(rawData);
        setSelectedPresetId(null);
      };
      img.onerror = () => {
        setRawImageForCrop(rawData);
        setSelectedPresetId(null);
      };
      img.src = rawData;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCropApply = (croppedDataUrl: string) => {
    setCustomIconUrl(croppedDataUrl);
    setRawImageForCrop(null);
    setSelectedPresetId(null);
  };

  const handleCropCancel = () => {
    setRawImageForCrop(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !pass.trim()) return;
    const finalEmailId = linkMode === 'email' && emailId ? emailId : null;
    const finalPhoneId = linkMode === 'phone' && phoneId ? phoneId : null;
    onSave(
      name.trim(),
      user.trim(),
      pass.trim(),
      finalEmailId,
      customIconUrl ? '' : iconEmoji,
      type,
      appToEdit?.id,
      undefined,
      customIconUrl,
      finalPhoneId,
      null
    );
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
            className="w-full max-w-lg modal-glass-card rounded-3xl relative max-h-[92vh] overflow-y-auto hide-scrollbar my-auto shadow-2xl"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title={appToEdit ? `تعديل ${type === 'apps' ? 'التطبيق' : 'الموقع'}` : `إضافة ${type === 'apps' ? 'تطبيق' : 'موقع'}`}
              subtitle="أيقونات التطبيقات، إيموجي الآيفون، أو صورة من جهازك"
              icon={
                <div className="w-8 h-8 flex items-center justify-center shrink-0">
                  {customIconUrl ? (
                    <img src={customIconUrl} alt="icon" className="w-8 h-8 object-contain rounded-lg" />
                  ) : isBrandIcon(iconEmoji) ? (
                    <BrandIcon id={iconEmoji} className="w-7 h-7" />
                  ) : (
                    <AppleEmoji emoji={iconEmoji || '📱'} className="w-7 h-7" />
                  )}
                </div>
              }
              onClose={onClose}
              tooltipContent="إغلاق النافذة"
            />

            <form onSubmit={handleSubmit} className="px-5 pb-6 pt-1 space-y-4">
              {/* Icon Mode Tabs: Famous Apps | Apple Emoji | Device Image */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    نوع الأيقونة:
                  </label>
                </div>

                {/* Segmented Control */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 relative select-none">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTabMode('famous')}
                    className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer z-10 ${
                      activeTabMode === 'famous'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {activeTabMode === 'famous' && (
                      <motion.div
                        layoutId="activeAppIconModeIndicator"
                        className="absolute inset-0 bg-blue-600 rounded-lg shadow-md shadow-blue-600/30 -z-10"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>تطبيقات مشهورة</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setActiveTabMode('emoji');
                      if (isBrandIcon(iconEmoji)) {
                        setIconEmoji('📱');
                      }
                    }}
                    className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer z-10 ${
                      activeTabMode === 'emoji'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {activeTabMode === 'emoji' && (
                      <motion.div
                        layoutId="activeAppIconModeIndicator"
                        className="absolute inset-0 bg-blue-600 rounded-lg shadow-md shadow-blue-600/30 -z-10"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <AppleEmoji emoji="🍏" className="w-3.5 h-3.5" />
                    <span>إيموجي الآيفون</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTabMode('image')}
                    className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer z-10 ${
                      activeTabMode === 'image'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {activeTabMode === 'image' && (
                      <motion.div
                        layoutId="activeAppIconModeIndicator"
                        className="absolute inset-0 bg-blue-600 rounded-lg shadow-md shadow-blue-600/30 -z-10"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Upload className="w-3.5 h-3.5" />
                    <span>صورة من الجهاز</span>
                  </motion.button>
                </div>

                <AnimatePresence mode="wait">
                  {/* Tab 1: Famous Apps Only - Completely borderless/box-free */}
                  {activeTabMode === 'famous' && (
                    <motion.div
                      key="famous-tab"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-1.5 bg-slate-50/70 dark:bg-slate-900/50 p-2.5 rounded-2xl"
                    >
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium px-0.5">
                        اختر تطبيقاً مشهوراً للتعبئة الفورية للاسم والشعار:
                      </p>
                      <div className="grid grid-cols-5 sm:grid-cols-6 gap-1 max-h-44 overflow-y-auto hide-scrollbar p-0.5">
                        {POPULAR_30_APPS.map((preset) => {
                          const isSelected = selectedPresetId === preset.id || (!customIconUrl && iconEmoji === preset.id);
                          return (
                            <motion.button
                              key={preset.id}
                              type="button"
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              transition={{ duration: 0.12 }}
                              onClick={() => handleSelectPresetApp(preset)}
                              className={`group py-2 px-1 rounded-xl text-center transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-500/15 dark:bg-blue-500/25 text-blue-600 dark:text-blue-400 font-bold ring-2 ring-blue-500/60 shadow-xs'
                                  : 'hover:bg-slate-200/60 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <div className="w-7 h-7 flex items-center justify-center shrink-0">
                                <BrandIcon id={preset.id} className="w-6 h-6 shrink-0 transition-transform duration-150 group-hover:scale-110 drop-shadow-xs" />
                              </div>
                              <span className={`text-[10px] font-medium leading-none truncate w-full text-center transition-colors ${
                                isSelected
                                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                                  : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                              }`}>
                                {preset.name.split(' ')[0]}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {/* Tab 2: Apple Emoji Picker */}
                  {activeTabMode === 'emoji' && (
                    <motion.div
                      key="emoji-tab"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                    >
                      <AppleEmojiPicker
                        selectedEmoji={iconEmoji}
                        appName={name}
                        onSelect={(selectedChar) => {
                          setIconEmoji(selectedChar);
                          setSelectedPresetId(null);
                          setCustomIconUrl('');
                        }}
                      />
                    </motion.div>
                  )}

                  {/* Tab 3: Custom Device Image Upload & Square Cropper */}
                  {activeTabMode === 'image' && (
                    <motion.div
                      key="image-tab"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl"
                    >
                      {rawImageForCrop ? (
                        /* Mini Square Image Cropper to ensure strict 1:1 aspect ratio */
                        <SquareImageCropper
                          imageSrc={rawImageForCrop}
                          onApply={handleCropApply}
                          onCancel={handleCropCancel}
                        />
                      ) : customIconUrl ? (
                        /* Cropped Square Image Preview with edit/re-crop options */
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                            <div className="w-14 h-14 aspect-square rounded-xl overflow-hidden border border-blue-500/30 dark:border-blue-500/40 bg-slate-100 dark:bg-slate-950 shrink-0 flex items-center justify-center shadow-xs">
                              <img
                                src={customIconUrl}
                                alt="custom cropped"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                  تم تجهيز الصورة بالمقاس المربع 1:1
                                </p>
                                <span className="text-[9px] bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold px-1.5 py-0.5 rounded-md">
                                  جاهز
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                ستظهر كأيقونة مربعة متناسقة للتطبيق
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRawImageForCrop(customIconUrl)}
                              className="py-1.5 px-2 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-300 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Crop className="w-3.5 h-3.5" />
                              <span>إعادة القص</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => changeFileInputRef.current?.click()}
                              className="py-1.5 px-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer text-center"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>تغيير</span>
                            </button>
                            <input
                              ref={changeFileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleFileUpload}
                              className="hidden"
                            />

                            <button
                              type="button"
                              onClick={() => {
                                setCustomIconUrl('');
                                setRawImageForCrop(null);
                              }}
                              className="py-1.5 px-2 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* File upload picker */
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                            اختر صورة من استوديو الصور أو ملفات جهازك:
                          </label>

                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full flex flex-col items-center justify-center gap-2 p-5 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-dashed border-blue-500/40 rounded-2xl cursor-pointer text-xs font-bold text-blue-600 dark:text-blue-300 transition-colors text-center"
                          >
                            <div className="w-11 h-11 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                            <span className="text-sm font-bold">اضغط لاختيار صورة من جهازك</span>
                            <span className="text-[11px] text-slate-400 font-normal">
                              سيتم فتح أداة القص المصغرة لضبط المقاس المربع 1:1 فوراً
                            </span>
                            <span className="text-[10px] text-blue-500 font-semibold">
                              PNG, JPG, SVG, WebP
                            </span>
                          </button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Linking Section with Segmented Tabs (دون ربط | بريد إلكتروني | رقم هاتف) */}
              <div className="space-y-2.5">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    ربط الحساب بـ:
                  </label>
                  {linkMode === 'email' && (
                    <span className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>ربط ببريد إلكتروني</span>
                    </span>
                  )}
                  {linkMode === 'phone' && (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      <span>ربط برقم هاتف</span>
                    </span>
                  )}
                  {linkMode === 'none' && (
                    <span className="text-[11px] text-slate-400 font-normal">
                      حساب مستقل دون ربط
                    </span>
                  )}
                </div>

                {/* Segmented Control */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 relative select-none">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setLinkMode('none');
                      setEmailId('');
                      setPhoneId('');
                      setIsEmailMenuOpen(false);
                      setIsPhoneMenuOpen(false);
                    }}
                    className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer z-10 ${
                      linkMode === 'none'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {linkMode === 'none' && (
                      <motion.div
                        layoutId="activeAppTabLinkModeIndicator"
                        className="absolute inset-0 bg-slate-600 dark:bg-slate-700 rounded-lg shadow-md -z-10"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Unlink className="w-3.5 h-3.5" />
                    <span>دون ربط</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setLinkMode('email');
                      setPhoneId('');
                      setIsPhoneMenuOpen(false);
                      if (!emailId) setIsEmailMenuOpen(true);
                    }}
                    className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer z-10 ${
                      linkMode === 'email'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {linkMode === 'email' && (
                      <motion.div
                        layoutId="activeAppTabLinkModeIndicator"
                        className="absolute inset-0 bg-rose-600 rounded-lg shadow-md shadow-rose-600/30 -z-10"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Mail className="w-3.5 h-3.5" />
                    <span>بريد إلكتروني</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setLinkMode('phone');
                      setEmailId('');
                      setIsEmailMenuOpen(false);
                      if (!phoneId) setIsPhoneMenuOpen(true);
                    }}
                    className={`relative py-2 px-2 rounded-lg text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer z-10 ${
                      linkMode === 'phone'
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {linkMode === 'phone' && (
                      <motion.div
                        layoutId="activeAppTabLinkModeIndicator"
                        className="absolute inset-0 bg-emerald-600 rounded-lg shadow-md shadow-emerald-600/30 -z-10"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Phone className="w-3.5 h-3.5" />
                    <span>رقم هاتف</span>
                  </motion.button>
                </div>

                {/* Sub-view: Smooth, easy-to-use collapsible dropdown lists for Email or Phone */}
                <AnimatePresence mode="wait">
                  {linkMode === 'email' && (
                    <motion.div
                      key="link-email-picker"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-1.5"
                    >
                      {emails.length === 0 ? (
                        <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                          <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>لا توجد حسابات بريد مسجلة في الخزنة حالياً</span>
                        </div>
                      ) : (
                        (() => {
                          const selectedEmail = emails.find((e) => e.id === emailId);
                          const filteredEmails = emails.filter((e) =>
                            e.address.toLowerCase().includes(emailSearch.toLowerCase().trim())
                          );

                          return (
                            <div ref={emailMenuRef} className="relative space-y-1.5">
                              {/* Trigger Card */}
                              <div
                                onClick={() => setIsEmailMenuOpen(!isEmailMenuOpen)}
                                className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                                  selectedEmail
                                    ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300/80 dark:border-rose-900/60 shadow-xs'
                                    : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-800'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                      selectedEmail
                                        ? 'bg-rose-600 text-white shadow-xs'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                    }`}
                                  >
                                    <Mail className="w-4 h-4" />
                                  </div>
                                  {selectedEmail ? (
                                    <div className="flex flex-col min-w-0">
                                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold leading-tight">
                                        البريد المرتبط المحدد:
                                      </span>
                                      <span className="font-mono text-xs text-slate-800 dark:text-slate-100 font-bold dir-ltr text-right truncate">
                                        {selectedEmail.address}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                      اضغط لاختيار البريد الإلكتروني للربط ({emails.length} متوفر)...
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {selectedEmail && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEmailId('');
                                      }}
                                      className="p-1.5 rounded-lg hover:bg-rose-200/60 dark:hover:bg-rose-900/60 text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                                      title="إلغاء التحديد"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <div className="flex items-center gap-1 text-xs text-slate-400 font-medium px-1">
                                    <span className="text-[11px] hidden sm:inline">
                                      {isEmailMenuOpen ? 'إغلاق' : 'تغيير'}
                                    </span>
                                    {isEmailMenuOpen ? (
                                      <ChevronUp className="w-4 h-4" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4" />
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Expandable Menu */}
                              <AnimatePresence>
                                {isEmailMenuOpen && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.18, ease: 'easeOut' }}
                                    className="overflow-hidden"
                                  >
                                    <div className="p-2 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 shadow-md space-y-2">
                                      {/* Quick Search if more than 2 emails */}
                                      {emails.length > 2 && (
                                        <div className="relative">
                                          <input
                                            type="text"
                                            value={emailSearch}
                                            onChange={(e) => setEmailSearch(e.target.value)}
                                            placeholder="بحث في العناوين..."
                                            className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-sans text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-rose-500"
                                          />
                                          <Search className="w-3.5 h-3.5 absolute right-2 top-2 text-slate-400 pointer-events-none" />
                                          {emailSearch && (
                                            <button
                                              type="button"
                                              onClick={() => setEmailSearch('')}
                                              className="absolute left-2 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                            >
                                              <X className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      )}

                                      {/* List of Emails */}
                                      <div className="max-h-48 overflow-y-auto space-y-1 pr-0.5 hide-scrollbar">
                                        {filteredEmails.length === 0 ? (
                                          <div className="p-3 text-center text-xs text-slate-400">
                                            لا توجد نتائج تطابق البحث
                                          </div>
                                        ) : (
                                          filteredEmails.map((e) => {
                                            const isSelected = emailId === e.id;
                                            return (
                                              <button
                                                key={e.id}
                                                type="button"
                                                onClick={() => {
                                                  setEmailId(e.id);
                                                  setIsEmailMenuOpen(false);
                                                }}
                                                className={`w-full flex items-center justify-between p-2 rounded-lg transition-all text-right cursor-pointer select-none ${
                                                  isSelected
                                                    ? 'bg-rose-500 text-white font-bold shadow-xs'
                                                    : 'bg-white dark:bg-slate-800/80 hover:bg-rose-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700/60'
                                                }`}
                                              >
                                                <div className="flex items-center gap-2 min-w-0">
                                                  <Mail
                                                    className={`w-3.5 h-3.5 shrink-0 ${
                                                      isSelected ? 'text-white' : 'text-rose-500'
                                                    }`}
                                                  />
                                                  <span className="font-mono text-xs dir-ltr text-right truncate">
                                                    {e.address}
                                                  </span>
                                                </div>
                                                {isSelected && (
                                                  <Check className="w-4 h-4 stroke-[2.5] text-white shrink-0 mr-1" />
                                                )}
                                              </button>
                                            );
                                          })
                                        )}
                                      </div>

                                      {/* Clear Selection Option */}
                                      {emailId && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEmailId('');
                                            setIsEmailMenuOpen(false);
                                          }}
                                          className="w-full py-1.5 text-center text-[11px] text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 font-medium border-t border-slate-200/80 dark:border-slate-800 pt-1.5 transition-colors cursor-pointer"
                                        >
                                          إلغاء التحديد (دون ربط بريد)
                                        </button>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })()
                      )}
                    </motion.div>
                  )}

                  {linkMode === 'phone' && (
                    <motion.div
                      key="link-phone-picker"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-1.5"
                    >
                      {phones.length === 0 ? (
                        <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                          <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>لا توجد أرقام هواتف مسجلة في الخزنة حالياً</span>
                        </div>
                      ) : (
                        (() => {
                          const selectedPhone = phones.find((p) => p.id === phoneId);
                          const filteredPhones = phones.filter((p) => {
                            const q = phoneSearch.toLowerCase().trim();
                            const num = (p.phoneNumber || p.number || '').toLowerCase();
                            const label = (p.label || '').toLowerCase();
                            const notes = (p.notes || '').toLowerCase();
                            return num.includes(q) || label.includes(q) || notes.includes(q);
                          });

                          return (
                            <div ref={phoneMenuRef} className="relative space-y-1.5">
                              {/* Trigger Card */}
                              <div
                                onClick={() => setIsPhoneMenuOpen(!isPhoneMenuOpen)}
                                className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                                  selectedPhone
                                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300/80 dark:border-emerald-900/60 shadow-xs'
                                    : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                      selectedPhone
                                        ? 'bg-emerald-600 text-white shadow-xs'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                    }`}
                                  >
                                    <Phone className="w-4 h-4" />
                                  </div>
                                  {selectedPhone ? (
                                    <div className="flex flex-col min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold leading-tight">
                                          رقم الهاتف المحدد:
                                        </span>
                                        {selectedPhone.label && (
                                          <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                                            {selectedPhone.label}
                                          </span>
                                        )}
                                      </div>
                                      <span className="font-mono text-xs text-slate-800 dark:text-slate-100 font-bold dir-ltr text-right truncate">
                                        {selectedPhone.phoneNumber || selectedPhone.number}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                      اضغط لاختيار رقم الهاتف للربط ({phones.length} متوفر)...
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {selectedPhone && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setPhoneId('');
                                      }}
                                      className="p-1.5 rounded-lg hover:bg-emerald-200/60 dark:hover:bg-emerald-900/60 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
                                      title="إلغاء التحديد"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <div className="flex items-center gap-1 text-xs text-slate-400 font-medium px-1">
                                    <span className="text-[11px] hidden sm:inline">
                                      {isPhoneMenuOpen ? 'إغلاق' : 'تغيير'}
                                    </span>
                                    {isPhoneMenuOpen ? (
                                      <ChevronUp className="w-4 h-4" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4" />
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Expandable Menu */}
                              <AnimatePresence>
                                {isPhoneMenuOpen && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.18, ease: 'easeOut' }}
                                    className="overflow-hidden"
                                  >
                                    <div className="p-2 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 shadow-md space-y-2">
                                      {/* Quick Search if more than 2 phones */}
                                      {phones.length > 2 && (
                                        <div className="relative">
                                          <input
                                            type="text"
                                            value={phoneSearch}
                                            onChange={(e) => setPhoneSearch(e.target.value)}
                                            placeholder="بحث في الأرقام والتصنيفات..."
                                            className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-sans text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                                          />
                                          <Search className="w-3.5 h-3.5 absolute right-2 top-2 text-slate-400 pointer-events-none" />
                                          {phoneSearch && (
                                            <button
                                              type="button"
                                              onClick={() => setPhoneSearch('')}
                                              className="absolute left-2 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                            >
                                              <X className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      )}

                                      {/* List of Phones */}
                                      <div className="max-h-48 overflow-y-auto space-y-1 pr-0.5 hide-scrollbar">
                                        {filteredPhones.length === 0 ? (
                                          <div className="p-3 text-center text-xs text-slate-400">
                                            لا توجد نتائج تطابق البحث
                                          </div>
                                        ) : (
                                          filteredPhones.map((p) => {
                                            const isSelected = phoneId === p.id;
                                            const num = p.phoneNumber || p.number || '';
                                            return (
                                              <button
                                                key={p.id}
                                                type="button"
                                                onClick={() => {
                                                  setPhoneId(p.id);
                                                  setIsPhoneMenuOpen(false);
                                                }}
                                                className={`w-full flex items-center justify-between p-2 rounded-lg transition-all text-right cursor-pointer select-none ${
                                                  isSelected
                                                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                                                    : 'bg-white dark:bg-slate-800/80 hover:bg-emerald-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700/60'
                                                }`}
                                              >
                                                <div className="flex items-center gap-2 min-w-0">
                                                  <Phone
                                                    className={`w-3.5 h-3.5 shrink-0 ${
                                                      isSelected ? 'text-white' : 'text-emerald-600'
                                                    }`}
                                                  />
                                                  <span className="font-mono text-xs dir-ltr text-right truncate">
                                                    {num}
                                                  </span>
                                                  {p.label && (
                                                    <span
                                                      className={`text-[9px] px-1.5 py-0.5 rounded font-medium shrink-0 ${
                                                        isSelected
                                                          ? 'bg-white/20 text-white'
                                                          : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                                                      }`}
                                                    >
                                                      {p.label}
                                                    </span>
                                                  )}
                                                </div>
                                                {isSelected && (
                                                  <Check className="w-4 h-4 stroke-[2.5] text-white shrink-0 mr-1" />
                                                )}
                                              </button>
                                            );
                                          })
                                        )}
                                      </div>

                                      {/* Clear Selection Option */}
                                      {phoneId && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setPhoneId('');
                                            setIsPhoneMenuOpen(false);
                                          }}
                                          className="w-full py-1.5 text-center text-[11px] text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium border-t border-slate-200/80 dark:border-slate-800 pt-1.5 transition-colors cursor-pointer"
                                        >
                                          إلغاء التحديد (دون ربط رقم)
                                        </button>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })()
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* App / Website Name */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  الاسم <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setSelectedPresetId(null);
                  }}
                  placeholder={type === 'apps' ? 'مثال: WhatsApp أو Instagram' : 'مثال: google.com'}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500"
                />
              </div>

              {/* Username / ID */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">اسم المستخدم / ID / رقم الهاتف</label>
                <input
                  type="text"
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  placeholder="Username / Phone / ID"
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500 dir-ltr text-right font-mono"
                />
              </div>

              {/* Password */}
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
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500 dir-ltr text-left font-mono tracking-widest pl-3.5 pr-11"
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
                disabled={!name.trim() || !pass.trim()}
                className={`w-full py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-xl font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] ${
                  !name.trim() || !pass.trim() ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                تشفير وحفظ {type === 'apps' ? 'التطبيق' : 'الموقع'}
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
