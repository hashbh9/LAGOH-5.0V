import React, { useState, useEffect, useRef } from 'react';
import {
  Wifi,
  Mail,
  Phone,
  Smartphone,
  Globe,
  CreditCard,
  FileText,
  Plus,
  Search,
  Copy,
  Pencil,
  Trash2,
  Lock,
  Link as LinkIcon,
  Check,
  ArrowRight,
  X,
  Pin,
  Clock,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { EyeToggleButton } from './EyeToggleButton';
import { detectCardBrand } from '../utils/cardDetector';
import { CreditCardDisplay } from './CreditCardDisplay';
import {
  VaultTab,
  VaultNetwork,
  VaultPhone,
  VaultEmail,
  VaultApp,
  VaultWebsite,
  VaultCard,
  VaultNote,
} from '../types';
import { NetworksTab } from './NetworksTab';
import { escapeHTML } from '../utils/helpers';
import { BrandIcon, isBrandIcon } from './BrandIcons';
import {
  getStoredNoteColors,
  NoteColorItem,
} from '../utils/noteStorage';
import { AppleEmoji } from './AppleEmoji';
import { TooltipPopover } from './Popover';
import { CopyButton } from './CopyButton';

interface VaultViewProps {
  networks: VaultNetwork[];
  phones: VaultPhone[];
  emails: VaultEmail[];
  apps: VaultApp[];
  websites: VaultWebsite[];
  cards: VaultCard[];
  notes: VaultNote[];
  unmaskedItems: Set<string>;
  activeCategory?: VaultTab | null;
  onSelectCategory?: (category: VaultTab | null) => void;
  onUnmask: (id: string) => void;
  onMask: (id: string) => void;
  onAddNetwork: () => void;
  onEditNetwork: (net: VaultNetwork) => void;
  onDeleteNetwork: (id: string) => void;
  onOpenQr: (net: VaultNetwork) => void;
  onOpenNetworkSettings?: (net: VaultNetwork) => void;
  onOpenRouterModal?: (net: VaultNetwork) => void;
  onAddPhone: () => void;
  onEditPhone: (item: VaultPhone) => void;
  onDeletePhone: (id: string) => void;
  onOpenLinkedPhoneApps: (phoneId: string, phoneNumber: string, phoneLabel?: string) => void;
  onAddEmail: () => void;
  onEditEmail: (item: VaultEmail) => void;
  onDeleteEmail: (id: string) => void;
  onAddApp: (type: 'apps' | 'websites') => void;
  onEditApp: (item: VaultApp, type: 'apps' | 'websites') => void;
  onDeleteApp: (id: string, type: 'apps' | 'websites') => void;
  onAddCard: () => void;
  onEditCard: (item: VaultCard) => void;
  onDeleteCard: (id: string) => void;
  onAddNote: () => void;
  onEditNote: (item: VaultNote) => void;
  onDeleteNote: (id: string) => void;
  onTogglePinNote?: (id: string) => void;
  onToggleChecklistItem?: (noteId: string, itemId: string) => void;
  onOpenLinkedApps: (emailId: string, emailAddress: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
  isReadOnly?: boolean;
}

export const VaultView: React.FC<VaultViewProps> = ({
  networks,
  phones = [],
  emails,
  apps,
  websites,
  cards,
  notes,
  unmaskedItems,
  activeCategory,
  isReadOnly = false,
  onSelectCategory,
  onUnmask,
  onMask,
  onAddNetwork,
  onEditNetwork,
  onDeleteNetwork,
  onOpenQr,
  onOpenNetworkSettings,
  onOpenRouterModal,
  onAddPhone,
  onEditPhone,
  onDeletePhone,
  onOpenLinkedPhoneApps,
  onAddEmail,
  onEditEmail,
  onDeleteEmail,
  onAddApp,
  onEditApp,
  onDeleteApp,
  onAddCard,
  onEditCard,
  onDeleteCard,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onTogglePinNote,
  onToggleChecklistItem,
  onOpenLinkedApps,
  onShowToast,
}) => {
  const [internalActiveTab, setInternalActiveTab] = useState<VaultTab | null>(null);
  const activeTab = activeCategory !== undefined ? activeCategory : internalActiveTab;
  const setActiveTab = (tab: VaultTab | null) => {
    setInternalActiveTab(tab);
    onSelectCategory?.(tab);
  };

  const ensureEditable = (actionName: string, callback: () => void) => {
    if (isReadOnly) {
      onShowToast(`وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لـ${actionName}`, 'warning');
      return;
    }
    callback();
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteFilterCategory, setNoteFilterCategory] = useState<string>('all');

  // Card Context Menu State (Triggered on long press, right-click, or options click)
  const [cardContextMenu, setCardContextMenu] = useState<{
    card: VaultCard;
    x: number;
    y: number;
  } | null>(null);
  const cardLongPressTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Custom Colors State
  const [noteColors, setNoteColors] = useState<NoteColorItem[]>([]);

  useEffect(() => {
    setNoteColors(getStoredNoteColors());

    const handleColorsUpdate = () => {
      setNoteColors(getStoredNoteColors());
    };

    window.addEventListener('vault-colors-updated', handleColorsUpdate);
    return () => {
      window.removeEventListener('vault-colors-updated', handleColorsUpdate);
    };
  }, []);

  const getNoteColorData = (colorKeyOrHex?: string) => {
    if (!colorKeyOrHex) return { hex: '#0d9488', label: 'زمردي' };
    const found = noteColors.find(
      (c) => c.id === colorKeyOrHex || c.hex.toLowerCase() === colorKeyOrHex.toLowerCase()
    );
    if (found) return found;
    if (/^#([0-9A-F]{3}){1,2}$/i.test(colorKeyOrHex)) {
      return { hex: colorKeyOrHex, label: 'لون مخصص' };
    }
    return { hex: '#0d9488', label: 'افتراضي' };
  };

  const categoriesConfig: Record<
    VaultTab,
    {
      id: VaultTab;
      label: string;
      sublabel: string;
      icon: React.ComponentType<{ className?: string; strokeWidth?: number | string; size?: number | string }>;
      count: number;
      theme: {
        border: string;
        cardBg: string;
        hex: string;
        iconBg: string;
        iconText: string;
        badgeBg: string;
        buttonGradient: string;
        searchFocus: string;
      };
    }
  > = {
    networks: {
      id: 'networks',
      label: 'الشبكات والـ IP',
      sublabel: 'بيانات الراوتر والواي فاي والـ IP',
      icon: Wifi,
      count: networks.length,
      theme: {
        border: 'border-cyan-500/20 hover:border-cyan-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#06b6d4',
        iconBg: 'bg-cyan-500/10 dark:bg-cyan-950/60',
        iconText: 'text-cyan-600 dark:text-cyan-400',
        badgeBg: 'bg-cyan-500/10 text-cyan-700 dark:bg-cyan-950/80 dark:text-cyan-300 border border-cyan-500/20',
        buttonGradient: 'from-cyan-600 to-sky-600 hover:from-cyan-500 hover:to-sky-500',
        searchFocus: 'focus:border-cyan-500',
      },
    },
    phones: {
      id: 'phones',
      label: 'أرقام الهواتف',
      sublabel: 'أرقام الجوال والشرائح والربط بالحسابات',
      icon: Phone,
      count: phones.length,
      theme: {
        border: 'border-emerald-500/20 hover:border-emerald-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#10b981',
        iconBg: 'bg-emerald-500/10 dark:bg-emerald-950/60',
        iconText: 'text-emerald-600 dark:text-emerald-400',
        badgeBg: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-500/20',
        buttonGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500',
        searchFocus: 'focus:border-emerald-500',
      },
    },
    emails: {
      id: 'emails',
      label: 'الإيميلات',
      sublabel: 'حسابات البريد الإلكتروني وكلمات المرور',
      icon: Mail,
      count: emails.length,
      theme: {
        border: 'border-rose-500/20 hover:border-rose-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#f43f5e',
        iconBg: 'bg-rose-500/10 dark:bg-rose-950/60',
        iconText: 'text-rose-600 dark:text-rose-400',
        badgeBg: 'bg-rose-500/10 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-500/20',
        buttonGradient: 'from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500',
        searchFocus: 'focus:border-rose-500',
      },
    },
    apps: {
      id: 'apps',
      label: 'التطبيقات',
      sublabel: 'بيانات تسجيل الدخول لتطبيقات الجوال',
      icon: Smartphone,
      count: apps.length,
      theme: {
        border: 'border-blue-500/20 hover:border-blue-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#3b82f6',
        iconBg: 'bg-blue-500/10 dark:bg-blue-950/60',
        iconText: 'text-blue-600 dark:text-blue-400',
        badgeBg: 'bg-blue-500/10 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-500/20',
        buttonGradient: 'from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500',
        searchFocus: 'focus:border-blue-500',
      },
    },
    websites: {
      id: 'websites',
      label: 'المواقع',
      sublabel: 'حسابات المواقع الإلكترونية والمنصات',
      icon: Globe,
      count: websites.length,
      theme: {
        border: 'border-purple-500/20 hover:border-purple-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#a855f7',
        iconBg: 'bg-purple-500/10 dark:bg-purple-950/60',
        iconText: 'text-purple-600 dark:text-purple-400',
        badgeBg: 'bg-purple-500/10 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-500/20',
        buttonGradient: 'from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500',
        searchFocus: 'focus:border-purple-500',
      },
    },
    cards: {
      id: 'cards',
      label: 'البطاقات البنكية',
      sublabel: 'البطاقات المصرفية والـ CVV المشفرة',
      icon: CreditCard,
      count: cards.length,
      theme: {
        border: 'border-amber-500/20 hover:border-amber-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#f59e0b',
        iconBg: 'bg-amber-500/10 dark:bg-amber-950/60',
        iconText: 'text-amber-600 dark:text-amber-400',
        badgeBg: 'bg-amber-500/10 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-500/20',
        buttonGradient: 'from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500',
        searchFocus: 'focus:border-amber-500',
      },
    },
    notes: {
      id: 'notes',
      label: 'الملاحظات السرية',
      sublabel: 'مذكرات مشفرة ومعلومات حساسة',
      icon: FileText,
      count: notes.length,
      theme: {
        border: 'border-teal-500/20 hover:border-teal-500/50',
        cardBg: 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md',
        hex: '#14b8a6',
        iconBg: 'bg-teal-500/10 dark:bg-teal-950/60',
        iconText: 'text-teal-600 dark:text-teal-400',
        badgeBg: 'bg-teal-500/10 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-500/20',
        buttonGradient: 'from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500',
        searchFocus: 'focus:border-teal-500',
      },
    },
  };

  const categoryKeys: VaultTab[] = ['networks', 'phones', 'emails', 'apps', 'websites', 'cards', 'notes'];

  const selectTab = (tabId: VaultTab) => {
    setActiveTab(tabId);
    setSearchTerm('');
    window.history.pushState({ vaultSubTab: tabId }, '');
  };

  const handleGoBack = () => {
    setActiveTab(null);
    setSearchTerm('');
  };

  // Listen to Esc key to return to category hub
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if ((window as any).__ignoreNextPopState) return;
        const hasOpenModal = document.querySelector('.modal-overlay') || document.querySelector('[role="dialog"]');
        if (hasOpenModal) return;

        if (searchTerm) {
          setSearchTerm('');
        } else if (activeTab !== null) {
          handleGoBack();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, searchTerm]);

  // Listen to browser / mobile back gesture (popstate)
  useEffect(() => {
    const handlePopState = () => {
      if ((window as any).__ignoreNextPopState) {
        return;
      }
      const hasOpenModal = document.querySelector('.modal-overlay') || document.querySelector('[role="dialog"]');
      if (hasOpenModal) return;

      if (activeTab !== null) {
        handleGoBack();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeTab]);

  const handleAddClick = () => {
    ensureEditable('إضافة عناصر جديدة', () => {
      if (activeTab === 'networks') onAddNetwork();
      else if (activeTab === 'phones') onAddPhone();
      else if (activeTab === 'emails') onAddEmail();
      else if (activeTab === 'apps') onAddApp('apps');
      else if (activeTab === 'websites') onAddApp('websites');
      else if (activeTab === 'cards') onAddCard();
      else if (activeTab === 'notes') onAddNote();
    });
  };

  const currentConfig = activeTab ? categoriesConfig[activeTab] : null;

  return (
    <section className="w-full h-full flex flex-col overflow-hidden pt-2 pb-4">
      <AnimatePresence initial={false} mode="popLayout">
        {activeTab === null ? (
          /* CATEGORY SELECTION HUB (No default tab open) */
          <motion.div
            key="category-hub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            style={{ willChange: 'transform, opacity', transform: 'translateZ(0)' }}
            className="w-full h-full flex flex-col min-h-0 overflow-y-auto hide-scrollbar px-3.5 sm:px-6 md:px-8 pt-3 sm:pt-4 pt-[max(env(safe-area-inset-top),0.875rem)] pb-28 sm:pb-32"
          >
            {/* 7 Category Distinct Glassmorphic Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3 lg:gap-4 my-1 w-full overflow-visible">
              {categoryKeys.map((catKey, index) => {
                const cat = categoriesConfig[catKey];
                const Icon = cat.icon;
                return (
                  <motion.button
                    key={cat.id}
                    initial={{ opacity: 0, y: 14, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      delay: index * 0.04,
                      type: 'spring',
                      stiffness: 450,
                      damping: 24,
                      mass: 0.7,
                    }}
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => selectTab(cat.id)}
                    className={`group relative text-right p-3 sm:p-3.5 rounded-xl sm:rounded-2xl ${cat.theme.cardBg} border border-slate-200/80 dark:border-white/10 ${cat.theme.border} flex flex-col justify-between min-h-[106px] sm:min-h-[114px] hover:z-30 z-0 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] hover:bg-slate-50/50 dark:hover:bg-[#0d162a]/90 transition-all duration-200 ease-out overflow-hidden shadow-xs hover:shadow-md`}
                  >
                    {/* Subtle Radial Ambient Glow on Card Hover */}
                    <div
                      className="absolute -top-10 -right-10 w-20 h-20 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 blur-xl"
                      style={{ backgroundColor: `${cat.theme.hex}20` }}
                    />

                    {/* Top Row: Floating Frameless Icon + Count Badge */}
                    <div className="flex items-center justify-between relative z-10 w-full">
                      <Icon className={`w-5 h-5 sm:w-5.5 sm:h-5.5 ${cat.theme.iconText} transition-transform duration-150 group-hover:scale-110 shrink-0`} strokeWidth={1.75} />
                      <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${cat.theme.badgeBg}`}>
                        {cat.count}
                      </span>
                    </div>

                    {/* Bottom Row: Title + Arrow indicator */}
                    <div className="space-y-0.5 mt-2.5 relative z-10 w-full">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white transition-colors duration-150 group-hover:text-slate-950 dark:group-hover:text-white">
                          {cat.label}
                        </h4>
                        <ArrowRight
                          className={`w-3.5 h-3.5 ${cat.theme.iconText} opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-150`}
                          strokeWidth={1.8}
                        />
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{cat.sublabel}</p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          /* DEDICATED SECTION VIEW */
          <motion.div
            key={`section-${activeTab}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={{ willChange: 'transform, opacity', transform: 'translateZ(0)' }}
            className="w-full h-full flex flex-col overflow-visible"
          >
            {/* Top Bar with Exit Arrow, Search & Add Button - Non-scrollable Top Section */}
            <div className="shrink-0 w-full mb-3 flex items-center gap-2 px-3.5 sm:px-6 md:px-8 pt-3 sm:pt-4 pt-[max(env(safe-area-inset-top),0.875rem)]">
              {/* Exit Arrow Button */}
              <TooltipPopover content="الرجوع للأقسام الرئيسية" placement="bottom">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  onClick={handleGoBack}
                  className="h-11 px-3 sm:px-3.5 rounded-xl bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 hover:border-indigo-500/40 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 group hover:bg-slate-50 dark:hover:bg-[#0e172a] transition-all duration-200 ease-out"
                  aria-label="الرجوع للأقسام"
                >
                  <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-transform duration-150 ease-in-out group-hover:-translate-x-1" />
                  <span className="hidden sm:inline text-xs font-bold">الأقسام</span>
                </motion.button>
              </TooltipPopover>

              {/* Search Bar - Responsive and flexible in the middle */}
              <div className="relative flex-1 min-w-0 h-11 flex items-center">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`ابحث في ${currentConfig?.label || 'القسم'}...`}
                  className={`w-full h-11 bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 ${currentConfig?.theme.searchFocus || 'focus:border-indigo-500'} rounded-xl pr-10 pl-8 text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-all duration-200 focus:shadow-[0_0_0_3px_${currentConfig?.theme.hex || '#6366f1'}20]`}
                />
                {searchTerm && (
                  <TooltipPopover content="مسح البحث" placement="top">
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200/80 dark:bg-slate-700/80 hover:bg-rose-500 dark:hover:bg-rose-600 text-slate-600 dark:text-slate-300 hover:text-white dark:hover:text-white flex items-center justify-center transition-colors duration-150 ease-in-out cursor-pointer"
                      aria-label="مسح البحث"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </TooltipPopover>
                )}
              </div>
            </div>

            {/* Scrollable Items Container */}
            <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar px-3.5 sm:px-6 md:px-8 py-2 pb-28 sm:pb-32 space-y-3.5">

            {/* RENDER NETWORKS TAB */}
            {activeTab === 'networks' && (
              <NetworksTab
                networks={networks}
                searchTerm={searchTerm}
                isReadOnly={isReadOnly}
                onAddNetwork={onAddNetwork}
                onEditNetwork={onEditNetwork}
                onDeleteNetwork={onDeleteNetwork}
                onShowToast={onShowToast}
                onOpenQr={onOpenQr}
                onOpenSettings={onOpenNetworkSettings}
                onOpenRouter={onOpenRouterModal}
              />
            )}

            {/* RENDER PHONES TAB */}
            {activeTab === 'phones' && (
              <div className="w-full overflow-visible">
                {phones.filter((p) => {
                  if (!searchTerm) return true;
                  const term = searchTerm.toLowerCase();
                  const num = (p.phoneNumber || p.number || '').toLowerCase();
                  const label = (p.label || '').toLowerCase();
                  const notes = (p.notes || '').toLowerCase();
                  return num.includes(term) || label.includes(term) || notes.includes(term);
                }).length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                    <Phone className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
                    <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                      {searchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد أرقام هواتف مسجلة'}
                    </h4>
                    <p className="text-xs text-slate-500 mb-4">
                      {searchTerm
                        ? 'جرب البحث برقم أو تسمية أخرى'
                        : 'قم بإضافة أرقام هواتفك أو شرائح الاتصال للرجوع إليها في أي وقت'}
                    </p>
                    {!searchTerm && (
                      <motion.button
                        whileHover={{ y: -1.5, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        onClick={() => ensureEditable('إضافة رقم هاتف', onAddPhone)}
                        className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
                      >
                        <Plus className="w-4 h-4" /> إضافة رقم هاتف جديد
                      </motion.button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start">
                    <AnimatePresence mode="popLayout">
                    {phones
                      .filter((p) => {
                        if (!searchTerm) return true;
                        const term = searchTerm.toLowerCase();
                        const num = (p.phoneNumber || p.number || '').toLowerCase();
                        const label = (p.label || '').toLowerCase();
                        const notes = (p.notes || '').toLowerCase();
                        return num.includes(term) || label.includes(term) || notes.includes(term);
                      })
                      .map((p) => {
                        const isUnmasked = unmaskedItems.has(p.id);
                        const phoneNum = p.phoneNumber || p.number || '';
                        const linkedApps = [...apps, ...websites].filter(
                          (a) => a.phoneId === p.id || a.linkedPhoneId === p.id
                        );

                        return (
                          <motion.div
                            key={p.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            style={{ willChange: 'transform, opacity' }}
                            className="w-full bg-white/95 dark:bg-[#0b1324]/85 backdrop-blur-md rounded-xl p-3 sm:p-3.5 border border-slate-200/80 dark:border-white/10 hover:border-emerald-500/40 transition-colors duration-150 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shadow-xs relative hover:z-30 z-0 overflow-hidden"
                          >
                            {/* Subtle Ambient Brand Glow */}
                            <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-emerald-500/10 pointer-events-none blur-2xl" />

                            <div className="flex justify-between items-start mb-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Phone className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.75} />
                                <div className="flex flex-col min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-bold text-sm sm:text-[15px] font-mono dir-ltr text-right text-slate-900 dark:text-white tracking-wide truncate">
                                      {isUnmasked ? escapeHTML(phoneNum) : '•••• ••• ••••'}
                                    </h4>
                                    {isUnmasked && (
                                      <CopyButton
                                        textToCopy={phoneNum}
                                        label="رقم الهاتف"
                                        size="md"
                                        onShowToast={onShowToast}
                                      />
                                    )}
                                  </div>
                                  {p.label && (
                                    <div className="mt-0.5 flex items-center gap-1.5">
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                        {escapeHTML(p.label)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {(p.pass || p.notes) && (
                              <div className="bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/5 p-2.5 rounded-lg space-y-1.5 text-xs font-mono dir-ltr">
                                {p.pass && (
                                  <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 gap-2 min-w-0">
                                    <span className="font-sans text-xs shrink-0 select-none">PIN / Code:</span>
                                    <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                                      <span
                                        className="text-slate-900 dark:text-slate-200 font-semibold tracking-wider truncate dir-ltr text-right select-all"
                                        title={isUnmasked ? p.pass : undefined}
                                      >
                                        {isUnmasked ? escapeHTML(p.pass) : '••••••••'}
                                      </span>
                                      {isUnmasked && (
                                        <CopyButton
                                          textToCopy={p.pass}
                                          label="رمز الحماية"
                                          size="md"
                                          className="shrink-0"
                                          onShowToast={onShowToast}
                                        />
                                      )}
                                    </div>
                                  </div>
                                )}
                                {p.notes && (
                                  <div className="text-right font-sans text-xs text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                                    {escapeHTML(p.notes)}
                                  </div>
                                )}
                              </div>
                            )}

                            {linkedApps.length > 0 && (
                              <div
                                onClick={() => onOpenLinkedPhoneApps(p.id, phoneNum, p.label)}
                                className="mt-2 bg-emerald-500/5 hover:bg-emerald-500/10 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 border border-emerald-500/15 rounded-lg p-2 cursor-pointer transition-colors"
                              >
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                                    <LinkIcon className="w-3.5 h-3.5" /> التطبيقات المرتبطة ({linkedApps.length})
                                  </span>
                                  <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">عرض الكل &larr;</span>
                                </div>
                              </div>
                            )}

                            <div className="flex justify-end items-center gap-1.5 mt-2.5">
                              <EyeToggleButton
                                show={isUnmasked}
                                onToggle={() => (isUnmasked ? onMask(p.id) : onUnmask(p.id))}
                                variant="button"
                                showTextLabel={true}
                              />
                              <TooltipPopover content="تعديل بيانات الرقم" placement="top">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1 }}
                                  whileTap={{ scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => ensureEditable('تعديل رقم الهاتف', () => onEditPhone(p))}
                                  className="flex items-center gap-1 px-2.5 h-8 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                                >
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.8} /> تعديل
                                </motion.button>
                              </TooltipPopover>
                              <TooltipPopover content="حذف رقم الهاتف من الخزنة" placement="top">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1 }}
                                  whileTap={{ scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => ensureEditable('حذف رقم الهاتف', () => onDeletePhone(p.id))}
                                  className="flex items-center gap-1 px-2.5 h-8 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} /> حذف
                                </motion.button>
                              </TooltipPopover>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}

            {/* RENDER EMAILS TAB */}
            {activeTab === 'emails' && (
              <div className="w-full overflow-visible">
                {emails.filter((e) => !searchTerm || e.address.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                    <Mail className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
                    <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                      {searchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد حسابات بريد إلكتروني مسجلة'}
                    </h4>
                    <p className="text-xs text-slate-500 mb-4">
                      {searchTerm
                        ? 'جرب البحث بعنوان بريد مختلف'
                        : 'قم بحفظ حسابات بريدك وكلمات المرور الخاصة بها بأمان تام'}
                    </p>
                    {!searchTerm && (
                      <motion.button
                        whileHover={{ y: -1.5, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        onClick={() => ensureEditable('إضافة بريد إلكتروني', onAddEmail)}
                        className="px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
                      >
                        <Plus className="w-4 h-4" /> إضافة حساب بريد جديد
                      </motion.button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start">
                    <AnimatePresence mode="popLayout">
                    {emails
                      .filter((e) => e.address.toLowerCase().includes(searchTerm.toLowerCase()))
                      .map((e) => {
                        const isUnmasked = unmaskedItems.has(e.id);
                        const linkedApps = [...apps, ...websites].filter((a) => a.emailId === e.id);

                        return (
                          <motion.div
                            key={e.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            style={{ willChange: 'transform, opacity' }}
                            className="w-full bg-white/95 dark:bg-[#0b1324]/85 backdrop-blur-md rounded-xl p-3 sm:p-3.5 border border-slate-200/80 dark:border-white/10 hover:border-rose-500/40 transition-colors duration-150 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shadow-xs relative hover:z-30 z-0 overflow-hidden"
                          >
                            {/* Subtle Ambient Brand Glow */}
                            <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-rose-500/10 pointer-events-none blur-2xl" />

                            <div className="flex justify-between items-start mb-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Mail className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" strokeWidth={1.75} />
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <h4 className="font-bold text-sm sm:text-[15px] font-mono dir-ltr text-right text-slate-900 dark:text-white tracking-wide truncate">
                                    {isUnmasked ? escapeHTML(e.address) : '••••••••@••••.com'}
                                  </h4>
                                  {isUnmasked && (
                                    <CopyButton
                                      textToCopy={e.address}
                                      label="البريد الإلكتروني"
                                      size="md"
                                      onShowToast={onShowToast}
                                    />
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/5 p-2.5 rounded-lg space-y-1.5 text-xs font-mono dir-ltr">
                              <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 gap-2 min-w-0">
                                <span className="font-sans text-xs shrink-0 select-none">Password:</span>
                                <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                                  <span
                                    className="text-slate-900 dark:text-slate-200 font-semibold tracking-wider truncate dir-ltr text-right select-all"
                                    title={isUnmasked ? e.pass : undefined}
                                  >
                                    {isUnmasked ? escapeHTML(e.pass) : '••••••••'}
                                  </span>
                                  {isUnmasked && (
                                    <CopyButton
                                      textToCopy={e.pass}
                                      label="كلمة مرور البريد"
                                      size="md"
                                      className="shrink-0"
                                      onShowToast={onShowToast}
                                    />
                                  )}
                                </div>
                              </div>
                            </div>

                            {linkedApps.length > 0 && (
                              <div
                                onClick={() => onOpenLinkedApps(e.id, e.address)}
                                className="mt-2 bg-rose-500/5 hover:bg-rose-500/10 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 border border-rose-500/15 rounded-lg p-2 cursor-pointer transition-colors"
                              >
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1.5">
                                    <LinkIcon className="w-3.5 h-3.5" /> التطبيقات المرتبطة ({linkedApps.length})
                                  </span>
                                  <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">عرض الكل &larr;</span>
                                </div>
                              </div>
                            )}

                            <div className="flex justify-end items-center gap-1.5 mt-2.5">
                              <EyeToggleButton
                                show={isUnmasked}
                                onToggle={() => (isUnmasked ? onMask(e.id) : onUnmask(e.id))}
                                variant="button"
                                showTextLabel={true}
                              />
                              <TooltipPopover content="تعديل بيانات الحساب" placement="top">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1 }}
                                  whileTap={{ scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => ensureEditable('تعديل الحساب', () => onEditEmail(e))}
                                  className="flex items-center gap-1 px-2.5 h-8 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                                >
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.8} /> تعديل
                                </motion.button>
                              </TooltipPopover>
                              <TooltipPopover content="حذف البريد من الخزنة" placement="top">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1 }}
                                  whileTap={{ scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => ensureEditable('حذف الحساب', () => onDeleteEmail(e.id))}
                                  className="flex items-center gap-1 px-2.5 h-8 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} /> حذف
                                </motion.button>
                              </TooltipPopover>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}

            {/* RENDER APPS OR WEBSITES TAB */}
            {(activeTab === 'apps' || activeTab === 'websites') && (
              <div className="w-full overflow-visible">
                {(activeTab === 'apps' ? apps : websites).filter((a) =>
                  !searchTerm || a.name.toLowerCase().includes(searchTerm.toLowerCase())
                ).length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                    {activeTab === 'apps' ? (
                      <Smartphone className="w-12 h-12 text-blue-400 dark:text-blue-600 mx-auto mb-3 animate-pulse" />
                    ) : (
                      <Globe className="w-12 h-12 text-purple-400 dark:text-purple-600 mx-auto mb-3 animate-pulse" />
                    )}
                    <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                      {searchTerm
                        ? 'لا توجد نتائج مطابقة للبحث'
                        : activeTab === 'apps'
                        ? 'لا توجد تطبيقات مسجلة'
                        : 'لا توجد مواقع إلكترونية مسجلة'}
                    </h4>
                    <p className="text-xs text-slate-500 mb-4">
                      {searchTerm
                        ? 'جرب البحث باسم تطبيق أو موقع مختلف'
                        : activeTab === 'apps'
                        ? 'قم بإضافة بيانات تسجيل الدخول لتطبيقاتك وحساباتك بأمان'
                        : 'احفظ روابط المواقع وبيانات الدخول وكلمات المرور بسرية تامة'}
                    </p>
                    {!searchTerm && (
                      <motion.button
                        whileHover={{ y: -1.5, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        onClick={() =>
                          ensureEditable(
                            activeTab === 'apps' ? 'إضافة تطبيق' : 'إضافة موقع',
                            () => onAddApp(activeTab === 'apps' ? 'apps' : 'websites')
                          )
                        }
                        className={`px-4 py-2 ${
                          activeTab === 'apps'
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500'
                            : 'bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500'
                        } text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none`}
                      >
                        <Plus className="w-4 h-4" /> {activeTab === 'apps' ? 'إضافة تطبيق جديد' : 'إضافة موقع جديد'}
                      </motion.button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start">
                    <AnimatePresence mode="popLayout">
                    {(activeTab === 'apps' ? apps : websites)
                      .filter((a) => !searchTerm || a.name.toLowerCase().includes(searchTerm.toLowerCase()))
                      .map((item) => {
                        const isUnmasked = unmaskedItems.has(item.id);
                        const linkedEmail = item.emailId ? emails.find((e) => e.id === item.emailId) : null;
                        const linkedPhone = (item.phoneId || item.linkedPhoneId) ? phones.find((p) => p.id === (item.phoneId || item.linkedPhoneId)) : null;
                        const displayPhone = linkedPhone ? (linkedPhone.phoneNumber || linkedPhone.number) : (item.customPhone || item.phone);

                        const isApp = activeTab === 'apps';

                        return (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            style={{ willChange: 'transform, opacity' }}
                            className={`w-full bg-white/95 dark:bg-[#0b1324]/85 backdrop-blur-md rounded-xl p-3 sm:p-3.5 border border-slate-200/80 dark:border-white/10 ${
                              isApp ? 'hover:border-blue-500/40' : 'hover:border-purple-500/40'
                            } transition-colors duration-150 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shadow-xs relative hover:z-30 z-0 overflow-hidden`}
                          >
                            {/* Subtle Ambient Brand Glow */}
                            <div className={`absolute -top-12 -right-12 w-24 h-24 rounded-full ${isApp ? 'bg-blue-500/10' : 'bg-purple-500/10'} pointer-events-none blur-2xl`} />

                            <div className="flex justify-between items-start mb-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="shrink-0 flex items-center justify-center">
                                  {item.customIconUrl ? (
                                    <img src={item.customIconUrl} alt="icon" className="w-5.5 h-5.5 object-contain rounded-md" />
                                  ) : isBrandIcon(item.icon || '') ? (
                                    <BrandIcon id={item.icon || ''} className="w-5 h-5" />
                                  ) : item.icon ? (
                                    <AppleEmoji emoji={item.icon} className="w-5 h-5" />
                                  ) : isApp ? (
                                    <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400" strokeWidth={1.75} />
                                  ) : (
                                    <Globe className="w-5 h-5 text-purple-600 dark:text-purple-400" strokeWidth={1.75} />
                                  )}
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white truncate">{escapeHTML(item.name)}</h4>
                                  </div>
                                  <div className="flex flex-col gap-0.5 mt-0.5">
                                    {linkedEmail && (
                                      <span className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1 font-medium">
                                        <LinkIcon className="w-3 h-3" />{' '}
                                        {isUnmasked ? linkedEmail.address : 'مرتبط ببريد إلكتروني'}
                                      </span>
                                    )}
                                    {displayPhone && (
                                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                                        <Phone className="w-3 h-3" />{' '}
                                        {isUnmasked ? displayPhone : (linkedPhone ? 'مرتبط برقم هاتف' : 'رقم هاتف')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/5 p-2.5 rounded-lg space-y-2 text-xs font-mono dir-ltr">
                              <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 gap-2 min-w-0">
                                <span className="font-sans text-xs shrink-0 select-none">User:</span>
                                <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                                  <span
                                    className="text-slate-900 dark:text-slate-200 font-semibold tracking-wider truncate dir-ltr text-right select-all"
                                    title={isUnmasked ? item.user : undefined}
                                  >
                                    {isUnmasked ? escapeHTML(item.user) : '••••••••'}
                                  </span>
                                  {isUnmasked && (
                                    <CopyButton
                                      textToCopy={item.user}
                                      label="اسم المستخدم"
                                      size="md"
                                      className="shrink-0"
                                      onShowToast={onShowToast}
                                    />
                                  )}
                                </div>
                              </div>
                              <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 gap-2 min-w-0">
                                <span className="font-sans text-xs shrink-0 select-none">Pass:</span>
                                <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                                  <span
                                    className="text-slate-900 dark:text-slate-200 font-semibold tracking-wider truncate dir-ltr text-right select-all"
                                    title={isUnmasked ? item.pass : undefined}
                                  >
                                    {isUnmasked ? escapeHTML(item.pass) : '••••••••'}
                                  </span>
                                  {isUnmasked && (
                                    <CopyButton
                                      textToCopy={item.pass}
                                      label="كلمة المرور"
                                      size="md"
                                      className="shrink-0"
                                      onShowToast={onShowToast}
                                    />
                                  )}
                                </div>
                              </div>
                              {displayPhone && (
                                <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 gap-2 min-w-0">
                                  <span className="font-sans text-xs shrink-0 select-none">Phone:</span>
                                  <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                                    <span
                                      className="text-slate-900 dark:text-slate-200 font-semibold tracking-wider truncate dir-ltr text-right select-all"
                                      title={isUnmasked ? displayPhone : undefined}
                                    >
                                      {isUnmasked ? escapeHTML(displayPhone) : '•••• ••• ••••'}
                                    </span>
                                    {isUnmasked && (
                                      <CopyButton
                                        textToCopy={displayPhone}
                                        label="رقم الهاتف"
                                        size="md"
                                        className="shrink-0"
                                        onShowToast={onShowToast}
                                      />
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="flex justify-end items-center gap-1.5 mt-2.5">
                              <EyeToggleButton
                                show={isUnmasked}
                                onToggle={() => (isUnmasked ? onMask(item.id) : onUnmask(item.id))}
                                variant="button"
                                showTextLabel={true}
                              />
                              <TooltipPopover content={isApp ? 'تعديل بيانات التطبيق' : 'تعديل بيانات الموقع'} placement="top">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1 }}
                                  whileTap={{ scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => ensureEditable('تعديل البيانات', () => onEditApp(item, activeTab as 'apps' | 'websites'))}
                                  className={`flex items-center gap-1 px-2.5 h-8 ${
                                    isApp
                                      ? 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400'
                                      : 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400'
                                  } rounded-lg text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent]`}
                                >
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.8} /> تعديل
                                </motion.button>
                              </TooltipPopover>
                              <TooltipPopover content={isApp ? 'حذف التطبيق من الخزنة' : 'حذف الموقع من الخزنة'} placement="top">
                                <motion.button
                                  type="button"
                                  whileHover={{ y: -1 }}
                                  whileTap={{ scale: 0.96 }}
                                  transition={{ duration: 0.12 }}
                                  onClick={() => ensureEditable('حذف الحساب', () => onDeleteApp(item.id, activeTab as 'apps' | 'websites'))}
                                  className="flex items-center gap-1 px-2.5 h-8 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} /> حذف
                                </motion.button>
                              </TooltipPopover>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}

            {/* RENDER BANK CARDS TAB */}
            {activeTab === 'cards' && (() => {
              const filteredCards = cards.filter((card) => {
                if (!searchTerm) return true;
                const q = searchTerm.toLowerCase();
                return (
                  card.name.toLowerCase().includes(q) ||
                  card.cardHolder.toLowerCase().includes(q) ||
                  card.number.includes(q)
                );
              });

              if (filteredCards.length === 0) {
                return (
                  <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                    <CreditCard className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
                    <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                      {searchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد بطاقات بنكية مسجلة'}
                    </h4>
                    <p className="text-xs text-slate-500 mb-4">
                      {searchTerm
                        ? 'جرب البحث باسم حامل البطاقة أو نوعها'
                        : 'احفظ بطاقات الدفع والائتمان للوصول السريع لبياناتها المشفرة'}
                    </p>
                    {!searchTerm && (
                      <motion.button
                        whileHover={{ y: -1.5, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        onClick={() => ensureEditable('إضافة بطاقة بنكية', onAddCard)}
                        className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
                      >
                        <Plus className="w-4 h-4" /> إضافة بطاقة بنكية جديدة
                      </motion.button>
                    )}
                  </div>
                );
              }

              return (
                <div className="my-1 w-full overflow-visible">
                  {/* Cards List: Realistic Front/Back, 3D Flip, Long-Press or Right-Click Actions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 w-full max-w-4xl lg:max-w-5xl mx-auto overflow-visible items-start">
                    <AnimatePresence mode="popLayout">
                      {filteredCards.map((card) => {
                        const itemUnmasked = unmaskedItems.has(card.id);
                        const itemBrand = detectCardBrand(card.number);

                        const handleContextMenu = (e: React.MouseEvent) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setCardContextMenu({ card, x: e.clientX, y: e.clientY });
                        };

                        const handleTouchStart = (e: React.TouchEvent) => {
                          const touch = e.touches[0];
                          const x = touch.clientX;
                          const y = touch.clientY;
                          cardLongPressTimerRef.current = setTimeout(() => {
                            if (navigator.vibrate) navigator.vibrate(50);
                            setCardContextMenu({ card, x, y });
                          }, 550);
                        };

                        const handleTouchEnd = () => {
                          if (cardLongPressTimerRef.current) {
                            clearTimeout(cardLongPressTimerRef.current);
                            cardLongPressTimerRef.current = null;
                          }
                        };

                        return (
                          <motion.div
                            key={card.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            style={{ willChange: 'transform, opacity' }}
                            className="relative overflow-visible group"
                            onContextMenu={handleContextMenu}
                            onTouchStart={handleTouchStart}
                            onTouchMove={handleTouchEnd}
                            onTouchEnd={handleTouchEnd}
                          >
                            <CreditCardDisplay
                              bankName={escapeHTML(card.name)}
                              cardHolder={card.cardHolder}
                              cardNumber={card.number}
                              expDate={card.exp}
                              cvv={card.cvv}
                              brand={itemBrand}
                              isUnmasked={itemUnmasked}
                              showStatusBadge={true}
                              onShowToast={onShowToast}
                            />
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })()}

            {/* Card Long-Press / Right-Click Actions Modal */}
            <AnimatePresence>
              {cardContextMenu && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
                  onClick={() => setCardContextMenu(null)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-[#0f172a] rounded-2xl p-4 shadow-2xl border border-slate-200 dark:border-white/10 max-w-xs w-full space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
                      <div className="flex items-center gap-2 min-w-0">
                        <CreditCard className="w-4 h-4 text-amber-500 shrink-0" />
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {escapeHTML(cardContextMenu.card.name)}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCardContextMenu(null)}
                        className="w-6 h-6 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      {/* Toggle Mask / Unmask */}
                      <button
                        type="button"
                        onClick={() => {
                          const isUnmasked = unmaskedItems.has(cardContextMenu.card.id);
                          if (isUnmasked) {
                            onMask(cardContextMenu.card.id);
                          } else {
                            onUnmask(cardContextMenu.card.id);
                          }
                          setCardContextMenu(null);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {unmaskedItems.has(cardContextMenu.card.id) ? (
                          <>
                            <EyeOff className="w-4 h-4 text-amber-500" />
                            <span>إخفاء البيانات الحساسة</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-4 h-4 text-amber-500" />
                            <span>عرض وفك تشفير البيانات</span>
                          </>
                        )}
                      </button>

                      {/* Edit Card */}
                      <button
                        type="button"
                        onClick={() => {
                          const c = cardContextMenu.card;
                          setCardContextMenu(null);
                          ensureEditable('تعديل البطاقة', () => onEditCard(c));
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                        <span>تعديل بيانات البطاقة</span>
                      </button>

                      {/* Delete Card */}
                      <button
                        type="button"
                        onClick={() => {
                          const c = cardContextMenu.card;
                          setCardContextMenu(null);
                          ensureEditable('حذف البطاقة', () => onDeleteCard(c.id));
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>حذف البطاقة من الخزنة</span>
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* RENDER SECURE NOTES TAB */}
            {activeTab === 'notes' && (
              <div className="space-y-3.5 my-1 w-full overflow-visible">
                {/* Clean Filter: All vs Pinned (if any pinned note exists) */}
                {notes.some((n) => n.isPinned) && (
                  <div className="flex items-center gap-1.5 pb-0.5">
                    {[
                      { id: 'all', label: 'الكل', icon: <Sparkles className="w-3.5 h-3.5 text-teal-500" />, count: notes.length },
                      {
                        id: 'pinned',
                        label: 'المثبتة',
                        icon: <Pin className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />,
                        count: notes.filter((n) => n.isPinned).length,
                      },
                    ].map((filter) => {
                      const isSelected = noteFilterCategory === filter.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          onClick={() => setNoteFilterCategory(filter.id)}
                          className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 min-h-[36px] active:scale-95 ${
                            isSelected
                              ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white border border-teal-400/40 shadow-xs'
                              : 'bg-white/90 dark:bg-[#0b1324]/80 backdrop-blur-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#111a2e] border border-slate-200/80 dark:border-white/10 shadow-2xs'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            {filter.icon}
                            <span>{filter.label}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                                isSelected
                                  ? 'bg-white/25 text-white'
                                  : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {filter.count}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Filter & Sort Notes */}
                {(() => {
                  const filteredNotes = notes
                    .filter((note) => {
                      if (noteFilterCategory === 'pinned') return note.isPinned;
                      return true;
                    })
                    .filter((note) => {
                      if (!searchTerm) return true;
                      const q = searchTerm.toLowerCase();
                      return (
                        note.title.toLowerCase().includes(q) ||
                        (unmaskedItems.has(note.id) && note.content.toLowerCase().includes(q))
                      );
                    })
                    .sort((a, b) => {
                      // Pinned notes come first
                      if (a.isPinned && !b.isPinned) return -1;
                      if (!a.isPinned && b.isPinned) return 1;
                      return 0;
                    });

                  if (filteredNotes.length === 0) {
                    return (
                      <div className="text-center py-12 bg-white dark:bg-[#0d1424] rounded-2xl shadow-none p-6">
                        <FileText className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 animate-pulse" />
                        <h4 className="font-bold text-slate-800 dark:text-slate-300 text-sm mb-1">
                          {searchTerm
                            ? 'لا توجد نتائج مطابقة للبحث'
                            : noteFilterCategory === 'pinned'
                            ? 'لا توجد ملاحظات مثبتة'
                            : 'لا توجد ملاحظات سرية مسجلة'}
                        </h4>
                        <p className="text-xs text-slate-500 mb-4">
                          {searchTerm
                            ? 'جرب البحث بعنوان أو محتوى مختلف'
                            : noteFilterCategory === 'pinned'
                            ? 'قم بتثبيت ملاحظاتك المهمة للوصول إليها بسرعة'
                            : 'سجل أفكارك، قوائم مهامك، ونصوصك الحساسة المشفرة بأمان'}
                        </p>
                        {!searchTerm && noteFilterCategory !== 'pinned' && (
                          <motion.button
                            whileHover={{ y: -1.5, scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            onClick={() => ensureEditable('إضافة ملاحظة', onAddNote)}
                            className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white cursor-pointer select-none [-webkit-tap-highlight-color:transparent] rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-none"
                          >
                            <Plus className="w-4 h-4" /> إضافة ملاحظة جديدة
                          </motion.button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 my-1 w-full overflow-visible items-start">
                      <AnimatePresence mode="popLayout">
                        {filteredNotes.map((note) => {
                          const isUnmasked = unmaskedItems.has(note.id);
                          const colorData = getNoteColorData(note.color);
                          const isChecklist = note.noteType === 'checklist';
                          const checklistItems = note.checklist || [];
                          const completedCount = checklistItems.filter((i) => i.completed).length;
                          const totalCount = checklistItems.length;
                          const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

                          return (
                            <motion.div
                              key={note.id}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              whileHover={{ y: -1 }}
                              whileTap={{ scale: 0.98 }}
                              transition={{ duration: 0.18, ease: 'easeOut' }}
                              style={{
                                willChange: 'transform, opacity',
                              }}
                              className="w-full bg-white/95 dark:bg-[#0b1324]/85 backdrop-blur-md p-3 sm:p-3.5 rounded-xl relative space-y-2.5 border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 transition-colors duration-150 cursor-pointer select-none [-webkit-tap-highlight-color:transparent] shadow-xs hover:z-30 z-0 overflow-hidden"
                            >
                              {/* Subtle Radial Ambient Tint */}
                              <div
                                className="absolute -top-12 -right-12 w-24 h-24 rounded-full pointer-events-none blur-2xl opacity-30"
                                style={{ backgroundColor: `${colorData.hex}20` }}
                              />

                              {/* Card Top: Title, Badges, Pin Action */}
                              <div className="flex justify-between items-start gap-2 relative z-10">
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                                      {note.isLocked ? (
                                        <Lock className="w-4 h-4 text-rose-500 shrink-0" strokeWidth={1.8} />
                                      ) : (
                                        <FileText
                                          className="w-4 h-4 shrink-0"
                                          strokeWidth={1.8}
                                          style={{ color: colorData.hex }}
                                        />
                                      )}
                                      <span className="truncate">{escapeHTML(note.title)}</span>
                                    </h4>

                                    {/* Pinned Badge */}
                                    {note.isPinned && (
                                      <span className="flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                                        <Pin className="w-2.5 h-2.5 fill-amber-500" />
                                        <span>مثبتة</span>
                                      </span>
                                    )}
                                  </div>

                                  {/* Date */}
                                  {note.updatedAt && (
                                    <div className="flex items-center gap-2 text-xs flex-wrap">
                                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                                        <Clock className="w-3 h-3" />
                                        <span>{note.updatedAt}</span>
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Quick Pin Toggle */}
                                <TooltipPopover
                                  content={note.isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}
                                  placement="top"
                                >
                                  <motion.button
                                    type="button"
                                    whileHover={{ y: -1 }}
                                    whileTap={{ scale: 0.95 }}
                                    transition={{ duration: 0.12 }}
                                    onClick={() => ensureEditable('تثبيت الملاحظة', () => onTogglePinNote?.(note.id))}
                                    className={`w-8 h-8 rounded-lg cursor-pointer select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center shrink-0 transition-colors ${
                                      note.isPinned
                                        ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                                        : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border border-slate-200/60 dark:border-white/5'
                                    }`}
                                  >
                                    <Pin className={`w-3.5 h-3.5 ${note.isPinned ? 'fill-amber-500' : ''}`} strokeWidth={1.8} />
                                  </motion.button>
                                </TooltipPopover>
                              </div>

                              {/* Card Body: Masked vs Unmasked */}
                              {isUnmasked ? (
                                isChecklist && checklistItems.length > 0 ? (
                                  /* Interactive Checklist View */
                                  <div className="space-y-2 bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/5 p-2.5 rounded-lg">
                                    {/* Progress bar */}
                                    <div className="space-y-1">
                                      <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-400">
                                        <span>
                                          المهام المنجزة: {completedCount} من {totalCount}
                                        </span>
                                        <span>{pct}%</span>
                                      </div>
                                      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                        <div
                                          className="h-full rounded-full transition-all duration-300"
                                          style={{ width: `${pct}%`, backgroundColor: colorData.hex }}
                                        />
                                      </div>
                                    </div>

                                    {/* Checklist items list */}
                                    <div className="space-y-1.5 pt-0.5">
                                      {checklistItems.map((item) => (
                                        <motion.button
                                          key={item.id}
                                          type="button"
                                          whileTap={{ scale: 0.985 }}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                                              try {
                                                navigator.vibrate?.(15);
                                              } catch {}
                                            }
                                            ensureEditable('تعديل المهام', () =>
                                              onToggleChecklistItem?.(note.id, item.id)
                                            );
                                          }}
                                          className={`w-full flex items-center gap-2.5 p-2 rounded-xl transition-all duration-150 cursor-pointer select-none text-right border ${
                                            item.completed
                                              ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/50 dark:border-white/5 opacity-80'
                                              : 'bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-white/10 shadow-2xs hover:shadow-xs'
                                          }`}
                                        >
                                          {/* Animated Checkbox Icon */}
                                          <div
                                            className={`w-4.5 h-4.5 rounded-md flex items-center justify-center shrink-0 transition-colors duration-200 border ${
                                              item.completed
                                                ? 'border-transparent shadow-xs'
                                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700/50'
                                            }`}
                                            style={{
                                              backgroundColor: item.completed ? colorData.hex : undefined,
                                            }}
                                          >
                                            <AnimatePresence mode="wait" initial={false}>
                                              {item.completed && (
                                                <motion.div
                                                  key="checked"
                                                  initial={{ scale: 0.5, opacity: 0 }}
                                                  animate={{ scale: 1, opacity: 1 }}
                                                  exit={{ scale: 0.5, opacity: 0 }}
                                                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                                                  className="flex items-center justify-center text-white"
                                                >
                                                  <svg
                                                    className="w-3 h-3 stroke-white stroke-[2.5]"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                  >
                                                    <motion.path
                                                      d="M4.5 12.5L9.5 17.5L19.5 6.5"
                                                      initial={{ pathLength: 0 }}
                                                      animate={{ pathLength: 1 }}
                                                      transition={{
                                                        type: 'spring',
                                                        stiffness: 400,
                                                        damping: 28,
                                                        duration: 0.25,
                                                      }}
                                                    />
                                                  </svg>
                                                </motion.div>
                                              )}
                                            </AnimatePresence>
                                          </div>

                                          {/* Item Text */}
                                          <span
                                            className={`text-xs sm:text-[13px] leading-relaxed flex-1 select-none transition-all duration-150 ${
                                              item.completed
                                                ? 'line-through text-slate-400 dark:text-slate-500 font-normal'
                                                : 'text-slate-800 dark:text-slate-100 font-medium'
                                            }`}
                                          >
                                            {item.text}
                                          </span>
                                        </motion.button>
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  /* Text Note Content */
                                  <div className="bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/5 p-2.5 rounded-lg text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-mono">
                                    {escapeHTML(note.content)}
                                  </div>
                                )
                              ) : (
                                /* Masked State */
                                <div className="bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/50 dark:border-white/5 p-2 rounded-lg text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <Lock className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.8} />
                                    <span className="font-mono tracking-wider truncate text-[11px]">••••••••••••••••••••</span>
                                  </div>
                                  <span
                                    style={{ color: colorData.hex }}
                                    className="text-[10px] font-bold shrink-0 mr-1.5"
                                  >
                                    انقر عرض لفك التشفير
                                  </span>
                                </div>
                              )}

                              {/* Card Footer Actions - Compact */}
                              <div className="flex items-center justify-end mt-2.5 gap-1 w-full">
                                {isUnmasked ? (
                                    <TooltipPopover content="إخفاء وتشفير الملاحظة" placement="top">
                                      <motion.button
                                        type="button"
                                        whileHover={{ y: -1 }}
                                        whileTap={{ scale: 0.96 }}
                                        transition={{ duration: 0.12 }}
                                        onClick={() => onMask(note.id)}
                                        className="px-2.5 h-8 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center transition-colors"
                                      >
                                        إخفاء
                                      </motion.button>
                                    </TooltipPopover>
                                  ) : (
                                    <TooltipPopover content="فك تشفير وعرض الملاحظة" placement="top">
                                      <motion.button
                                        type="button"
                                        whileHover={{ y: -1 }}
                                        whileTap={{ scale: 0.96 }}
                                        transition={{ duration: 0.12 }}
                                        onClick={() => onUnmask(note.id)}
                                        className="px-2.5 h-8 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 text-xs font-bold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center transition-colors"
                                      >
                                        عرض
                                      </motion.button>
                                    </TooltipPopover>
                                  )}

                                  <TooltipPopover content="تعديل الملاحظة والبيانات" placement="top">
                                    <motion.button
                                      type="button"
                                      whileHover={{ y: -1 }}
                                      whileTap={{ scale: 0.96 }}
                                      transition={{ duration: 0.12 }}
                                      onClick={() => ensureEditable('تعديل الملاحظة', () => onEditNote(note))}
                                      className="px-2.5 h-8 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center gap-1 transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.8} />
                                      <span>تعديل</span>
                                    </motion.button>
                                  </TooltipPopover>

                                  <TooltipPopover content="حذف الملاحظة نهائياً" placement="top">
                                    <motion.button
                                      type="button"
                                      whileHover={{ y: -1 }}
                                      whileTap={{ scale: 0.96 }}
                                      transition={{ duration: 0.12 }}
                                      onClick={() => ensureEditable('حذف الملاحظة', () => onDeleteNote(note.id))}
                                      className="px-2.5 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                                    </motion.button>
                                  </TooltipPopover>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  );
                })()}
              </div>
            )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
