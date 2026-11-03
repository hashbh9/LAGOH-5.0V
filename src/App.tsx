import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AppState,
  MainTab,
  Person,
  Debt,
  VaultNetwork,
  VaultPhone,
  VaultEmail,
  VaultApp,
  VaultCard,
  VaultNote,
  NoteCategory,
  NoteColor,
  NoteChecklistItem,
  VaultTab,
  Currency,
  DebtType,
} from './types';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { Toast, ToastMessage } from './components/Toast';
import { DebtsView } from './components/DebtsView';
import { VaultView } from './components/VaultView';
import { motion, AnimatePresence } from 'framer-motion';

// Modals
import { AddPersonModal } from './components/Modals/AddPersonModal';
import { AddTransactionModal } from './components/Modals/AddTransactionModal';
import { SettleTransactionModal } from './components/Modals/SettleTransactionModal';
import { AddNetworkModal } from './components/Modals/AddNetworkModal';
import { AddPhoneModal } from './components/Modals/AddPhoneModal';
import { AddEmailModal } from './components/Modals/AddEmailModal';
import { AddAppModal } from './components/Modals/AddAppModal';
import { AddCardModal } from './components/Modals/AddCardModal';
import { AddNoteModal } from './components/Modals/AddNoteModal';
import { PinAuthModal } from './components/Modals/PinAuthModal';
import { ResetPinModal } from './components/Modals/ResetPinModal';
import { ChangePinModal } from './components/Modals/ChangePinModal';
import { PasswordGenModal } from './components/Modals/PasswordGenModal';
import { SettingsModal } from './components/Modals/SettingsModal';
import { BackupExportModal } from './components/Modals/BackupExportModal';
import { ClearDataModal } from './components/Modals/ClearDataModal';
import { ConfirmDeleteModal } from './components/Modals/ConfirmDeleteModal';
import { QrModal } from './components/Modals/QrModal';
import { NetworkSettingsModal } from './components/Modals/NetworkSettingsModal';
import { RouterAccessModal } from './components/Modals/RouterAccessModal';
import { downloadWifiQrCard } from './utils/wifiHelpers';
import { LinkedAppsModal } from './components/Modals/LinkedAppsModal';
import { LinkedPhoneAppsModal } from './components/Modals/LinkedPhoneAppsModal';
import { getTimestamp } from './utils/helpers';
import { LocalLockScreen } from './components/LocalLockScreen';
import {
  encryptData,
  decryptData,
  encryptDataWithKey,
  generateRecoveryKey,
  CRYPTO_RECOVERY_STORAGE_KEY,
  encryptDataWithRecoveryKey,
  decryptDataWithRecoveryKey,
  verifyRecoveryKey,
  hashRecoveryKey,
  normalizeRecoveryKey,
} from './lib/crypto';
import { safeStorage } from './utils/safeStorage';
import { RecoveryKeyDisplayModal } from './components/Modals/RecoveryKeyDisplayModal';

const STORAGE_KEY = 'lagoh_app_secure_v2';
const CRYPTO_STORAGE_KEY = 'lagoh_app_crypto_v1';
const CRYPTO_RECOVERY_KEY = CRYPTO_RECOVERY_STORAGE_KEY;

const getInitialTheme = (): 'dark' | 'light' => {
  try {
    const saved = safeStorage.getItem('Lagoh_Theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return 'dark';
};

const initialDefaultState: AppState = {
  pin: null,
  securityQuestion: null,
  securityAnswer: null,
  isProtectionEnabled: true,
  theme: getInitialTheme(),
  remindersEnabled: true,
  isReadOnlyMode: false,
  people: [],
  vault: {
    networks: [],
    phones: [],
    emails: [],
    apps: [],
    websites: [],
    cards: [],
    notes: [],
  },
  customDomains: [],
};

export default function App() {
  const [state, setState] = useState<AppState>(initialDefaultState);
  const [isInitializing, setIsInitializing] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [canCancelSetup, setCanCancelSetup] = useState(false);
  
  const cryptoRef = useRef<{ aesKey: CryptoKey | null; salt: Uint8Array | null }>({
    aesKey: null,
    salt: null,
  });

  useEffect(() => {
    const initApp = async () => {
      try {
        const encryptedDataStr = safeStorage.getItem(CRYPTO_STORAGE_KEY);
        if (encryptedDataStr) {
          setNeedsSetup(false);
          try {
            const encrypted = JSON.parse(encryptedDataStr);
            const { data, aesKey, salt } = await decryptData(encrypted, '0000');
            if (data.isProtectionEnabled === false) {
               cryptoRef.current = { aesKey, salt };
               setState({
                 ...initialDefaultState,
                 ...data,
                 vault: { ...initialDefaultState.vault, ...(data.vault || {}) }
               });
               setIsUnlocked(true);
               return;
            }
          } catch(e) {}
          setIsUnlocked(false);
        } else {
          const plaintextStr = safeStorage.getItem(STORAGE_KEY);
          if (plaintextStr) {
            try {
              const parsed = JSON.parse(plaintextStr);
              setState({
                ...initialDefaultState,
                ...parsed,
                vault: {
                  ...initialDefaultState.vault,
                  ...(parsed.vault || {}),
                },
              });
            } catch(e) {}
          }
          setNeedsSetup(true);
          setIsUnlocked(false);
        }
      } catch (err) {
        console.error('Error during initApp:', err);
        setNeedsSetup(true);
        setIsUnlocked(false);
      } finally {
        setIsInitializing(false);
      }
    };
    initApp();
  }, []);
  const [activeTab, setActiveTab] = useState<MainTab>('debts');
  const [tabDirection, setTabDirection] = useState<number>(0);

  const handleTabChange = useCallback((newTab: MainTab) => {
    if (newTab === activeTab) return;
    // debts is index 0, vault is index 1
    // In RTL: moving to vault (0 -> 1) is moving left (direction = 1)
    // moving to debts (1 -> 0) is moving right (direction = -1)
    setTabDirection(newTab === 'vault' ? 1 : -1);
    setActiveTab(newTab);
    setActivePersonId(null);
  }, [activeTab]);

  const [activeVaultCategory, setActiveVaultCategory] = useState<VaultTab | null>(null);
  const [activePersonId, setActivePersonId] = useState<string | null>(null);
  const [unmaskedItems, setUnmaskedItems] = useState<Set<string>>(new Set());
  const [isUnmaskSessionActive, setIsUnmaskSessionActive] = useState(false);
  const unmaskTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetUnmaskSessionTimer = useCallback(() => {
    if (unmaskTimerRef.current) {
      clearTimeout(unmaskTimerRef.current);
    }
    // Auto re-lock session after 5 minutes of inactivity
    unmaskTimerRef.current = setTimeout(() => {
      setIsUnmaskSessionActive(false);
      setUnmaskedItems(new Set());
    }, 5 * 60 * 1000);
  }, []);

  // When screen locks or app re-mounts, clear session and timer
  useEffect(() => {
    if (!isUnlocked) {
      setIsUnmaskSessionActive(false);
      setUnmaskedItems(new Set());
      if (unmaskTimerRef.current) {
        clearTimeout(unmaskTimerRef.current);
      }
    }
  }, [isUnlocked]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Modal States
  const [isAddPersonOpen, setIsAddPersonOpen] = useState(false);
  const [personToEdit, setPersonToEdit] = useState<Person | null>(null);

  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [debtToEdit, setDebtToEdit] = useState<Debt | null>(null);

  const [isSettleTransactionOpen, setIsSettleTransactionOpen] = useState(false);
  const [settleDebt, setSettleDebt] = useState<Debt | null>(null);
  const [settleIdToEdit, setSettleIdToEdit] = useState<string | null>(null);

  const [isAddNetworkOpen, setIsAddNetworkOpen] = useState(false);
  const [networkToEdit, setNetworkToEdit] = useState<VaultNetwork | null>(null);

  const [isAddPhoneOpen, setIsAddPhoneOpen] = useState(false);
  const [phoneToEdit, setPhoneToEdit] = useState<VaultPhone | null>(null);

  const [isAddEmailOpen, setIsAddEmailOpen] = useState(false);
  const [emailToEdit, setEmailToEdit] = useState<VaultEmail | null>(null);

  const [isAddAppOpen, setIsAddAppOpen] = useState(false);
  const [appType, setAppType] = useState<'apps' | 'websites'>('apps');
  const [appToEdit, setAppToEdit] = useState<VaultApp | null>(null);

  const [isAddCardOpen, setIsAddCardOpen] = useState(false);
  const [cardToEdit, setCardToEdit] = useState<VaultCard | null>(null);

  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<VaultNote | null>(null);

  const [isPinAuthOpen, setIsPinAuthOpen] = useState(false);
  const [pinAuthMessage, setPinAuthMessage] = useState('');
  const [expectedPinAuth, setExpectedPinAuth] = useState('');
  const [pendingAction, setPendingAction] = useState<{
    action: string;
    targetId?: string;
    extra?: any;
  } | null>(null);

  const [isResetPinOpen, setIsResetPinOpen] = useState(false);
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [isPassGenOpen, setIsPassGenOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isClearDataModalOpen, setIsClearDataModalOpen] = useState(false);
  const [isRecoveryKeyModalOpen, setIsRecoveryKeyModalOpen] = useState(false);
  const [isExportBackupModalOpen, setIsExportBackupModalOpen] = useState(false);

  const [isQrOpen, setIsQrOpen] = useState(false);
  const [qrNetwork, setQrNetwork] = useState<VaultNetwork | null>(null);
  const [networkSettingsNet, setNetworkSettingsNet] = useState<VaultNetwork | null>(null);
  const [routerModalNet, setRouterModalNet] = useState<VaultNetwork | null>(null);

  const [isLinkedAppsOpen, setIsLinkedAppsOpen] = useState(false);
  const [linkedEmailInfo, setLinkedEmailInfo] = useState<{ id: string; address: string } | null>(null);

  const [isLinkedPhoneAppsOpen, setIsLinkedPhoneAppsOpen] = useState(false);
  const [linkedPhoneInfo, setLinkedPhoneInfo] = useState<{ id: string; phoneNumber: string; label?: string } | null>(null);

  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    itemName?: string;
    message?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    onConfirm: () => {},
  });

  const promptDeleteConfirmation = (
    title: string,
    itemName: string | undefined,
    message: string,
    onConfirm: () => void
  ) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لحذف البيانات', 'warning');
      return;
    }
    setDeleteConfirmState({
      isOpen: true,
      title,
      itemName,
      message,
      onConfirm,
    });
  };

  // Save to localStorage on state changes
  useEffect(() => {
    if (!isUnlocked || isInitializing) return;
    const saveEncrypted = async () => {
      if (cryptoRef.current.aesKey && cryptoRef.current.salt) {
        try {
          const encrypted = await encryptDataWithKey(state, cryptoRef.current.aesKey, cryptoRef.current.salt);
          safeStorage.setItem(CRYPTO_STORAGE_KEY, JSON.stringify(encrypted));
          safeStorage.removeItem(STORAGE_KEY);

          if (state.recoveryKey) {
            const recoveryEncrypted = await encryptDataWithRecoveryKey(state, state.recoveryKey);
            safeStorage.setItem(CRYPTO_RECOVERY_KEY, JSON.stringify(recoveryEncrypted));
            safeStorage.setItem('lagoh_recovery_hash', await hashRecoveryKey(state.recoveryKey));
            safeStorage.setItem('lagoh_recovery_clean', normalizeRecoveryKey(state.recoveryKey));
          }
        } catch (e) {
          console.error('Failed to encrypt state', e);
        }
      }
    };
    saveEncrypted();
  }, [state, isUnlocked, isInitializing]);

  // Apply theme class to document
  useEffect(() => {
    const html = document.documentElement;
    if (state.theme === 'dark') {
      html.classList.add('dark');
      html.classList.remove('light');
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
    }
    try {
      safeStorage.setItem('Lagoh_Theme', state.theme);
    } catch {}
  }, [state.theme]);

  const toastCounterRef = useRef(0);

  const handleCloseToast = useCallback(() => {
    setToast(null);
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'error' | 'warning' = 'success') => {
    toastCounterRef.current += 1;
    setToast({ id: Date.now() + toastCounterRef.current, text, type });
  }, []);

  // --- Cross-Platform Navigation & Hardware Back Controller ---
  const lastBackPressTimeRef = useRef(0);

  const handleHardwareBack = useCallback((): boolean => {
    // 1. Highest Priority Security Dialogs (Topmost overlays)
    if (isPinAuthOpen) {
      setIsPinAuthOpen(false);
      setPendingAction(null);
      return true;
    }
    if (isChangePinOpen) {
      setIsChangePinOpen(false);
      return true;
    }
    if (isResetPinOpen) {
      setIsResetPinOpen(false);
      return true;
    }

    // 2. Confirmation Dialogs
    if (deleteConfirmState.isOpen) {
      setDeleteConfirmState((prev) => ({ ...prev, isOpen: false }));
      return true;
    }

    // 3. Sub-modals inside Settings & Tools
    if (isClearDataModalOpen) {
      setIsClearDataModalOpen(false);
      return true;
    }
    if (isExportBackupModalOpen) {
      setIsExportBackupModalOpen(false);
      return true;
    }
    if (isRecoveryKeyModalOpen) {
      setIsRecoveryKeyModalOpen(false);
      return true;
    }
    if (isPassGenOpen) {
      setIsPassGenOpen(false);
      return true;
    }
    if (isQrOpen) {
      setIsQrOpen(false);
      return true;
    }
    if (routerModalNet !== null) {
      setRouterModalNet(null);
      return true;
    }
    if (networkSettingsNet !== null) {
      setNetworkSettingsNet(null);
      return true;
    }
    if (isLinkedPhoneAppsOpen) {
      setIsLinkedPhoneAppsOpen(false);
      return true;
    }
    if (isLinkedAppsOpen) {
      setIsLinkedAppsOpen(false);
      return true;
    }

    // 4. Form & Edit Modals
    if (isAddNoteOpen) {
      setIsAddNoteOpen(false);
      setNoteToEdit(null);
      return true;
    }
    if (isAddCardOpen) {
      setIsAddCardOpen(false);
      setCardToEdit(null);
      return true;
    }
    if (isAddAppOpen) {
      setIsAddAppOpen(false);
      setAppToEdit(null);
      return true;
    }
    if (isAddEmailOpen) {
      setIsAddEmailOpen(false);
      setEmailToEdit(null);
      return true;
    }
    if (isAddPhoneOpen) {
      setIsAddPhoneOpen(false);
      setPhoneToEdit(null);
      return true;
    }
    if (isAddNetworkOpen) {
      setIsAddNetworkOpen(false);
      setNetworkToEdit(null);
      return true;
    }
    if (isSettleTransactionOpen) {
      setIsSettleTransactionOpen(false);
      return true;
    }
    if (isAddTransactionOpen) {
      setIsAddTransactionOpen(false);
      setDebtToEdit(null);
      return true;
    }
    if (isAddPersonOpen) {
      setIsAddPersonOpen(false);
      return true;
    }

    // 5. Parent Container Modals (Settings)
    if (isSettingsOpen) {
      setIsSettingsOpen(false);
      return true;
    }

    // 6. Sub-views: Person Details in debts or specific Category in vault
    if (activeTab === 'debts' && activePersonId !== null) {
      setActivePersonId(null);
      return true;
    }
    if (activeTab === 'vault' && activeVaultCategory !== null) {
      setActiveVaultCategory(null);
      return true;
    }

    // 7. Secondary main tab -> return to primary default tab ('debts')
    if (activeTab !== 'debts') {
      handleTabChange('debts');
      return true;
    }

    // 8. Root default screen: double-tap back within 2 seconds to exit app
    const now = Date.now();
    if (now - lastBackPressTimeRef.current < 2000) {
      const nav = navigator as any;
      if (nav.app && typeof nav.app.exitApp === 'function') {
        nav.app.exitApp();
      } else if (nav.device && typeof nav.device.exitApp === 'function') {
        nav.device.exitApp();
      }
      return true;
    } else {
      lastBackPressTimeRef.current = now;
      showToast('اضغط مرة أخرى للخروج من التطبيق', 'info');
      return true;
    }
  }, [
    isPinAuthOpen,
    isChangePinOpen,
    isResetPinOpen,
    deleteConfirmState.isOpen,
    isClearDataModalOpen,
    isExportBackupModalOpen,
    isRecoveryKeyModalOpen,
    isPassGenOpen,
    isQrOpen,
    routerModalNet,
    networkSettingsNet,
    isLinkedPhoneAppsOpen,
    isLinkedAppsOpen,
    isAddNoteOpen,
    isAddCardOpen,
    isAddAppOpen,
    isAddEmailOpen,
    isAddPhoneOpen,
    isAddNetworkOpen,
    isSettleTransactionOpen,
    isAddTransactionOpen,
    isAddPersonOpen,
    isSettingsOpen,
    activeTab,
    activePersonId,
    activeVaultCategory,
    showToast,
  ]);

  // Cordova Hardware Back Button Event Listener
  useEffect(() => {
    const onBackButton = (e: Event) => {
      e.preventDefault();
      handleHardwareBack();
    };

    document.addEventListener('backbutton', onBackButton, false);
    return () => {
      document.removeEventListener('backbutton', onBackButton, false);
    };
  }, [handleHardwareBack]);

  // Browser / WebView PopState Back Gesture Listener
  useEffect(() => {
    const onPopState = () => {
      if ((window as any).__ignoreNextPopState) {
        (window as any).__ignoreNextPopState = false;
        return;
      }
      handleHardwareBack();
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [handleHardwareBack]);

  // Desktop Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // 1. Escape key works everywhere
      if (e.key === 'Escape') {
        if (isTyping) {
          (target as HTMLElement).blur();
        }
        handleHardwareBack();
        return;
      }

      // If typing inside form inputs, only allow search re-focus shortcut
      if (isTyping) {
        if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === 'f' || e.key === 'F')) {
          e.preventDefault();
          const searchInput = document.querySelector<HTMLInputElement>(
            'input[type="text"][placeholder*="بحث"], input[type="search"]'
          );
          searchInput?.focus();
          searchInput?.select();
        }
        return;
      }

      // 2. Search shortcut: '/' or 'Ctrl+K' or 'Ctrl+F'
      if (
        e.key === '/' ||
        ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === 'f' || e.key === 'F'))
      ) {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[type="text"][placeholder*="بحث"], input[type="search"]'
        );
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
          showToast('تم تفعيل حقل البحث', 'info');
        }
        return;
      }

      // 3. Add shortcut: 'Ctrl+N' or '+' or '=' (without modifier keys)
      if (
        ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N')) ||
        e.key === '+' ||
        (e.key === '=' && !e.ctrlKey && !e.metaKey && !e.altKey)
      ) {
        e.preventDefault();
        if (state.isReadOnlyMode) {
          showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالبصمة أو الرمز لإجراء تعديلات', 'warning');
          return;
        }

        if (activeTab === 'debts') {
          if (activePersonId) {
            setDebtToEdit(null);
            setIsAddTransactionOpen(true);
          } else {
            setPersonToEdit(null);
            setIsAddPersonOpen(true);
          }
        } else if (activeTab === 'vault') {
          if (activeVaultCategory === 'networks') {
            setNetworkToEdit(null);
            setIsAddNetworkOpen(true);
          } else if (activeVaultCategory === 'phones') {
            setPhoneToEdit(null);
            setIsAddPhoneOpen(true);
          } else if (activeVaultCategory === 'emails') {
            setEmailToEdit(null);
            setIsAddEmailOpen(true);
          } else if (activeVaultCategory === 'apps') {
            setAppType('apps');
            setAppToEdit(null);
            setIsAddAppOpen(true);
          } else if (activeVaultCategory === 'websites') {
            setAppType('websites');
            setAppToEdit(null);
            setIsAddAppOpen(true);
          } else if (activeVaultCategory === 'cards') {
            setCardToEdit(null);
            setIsAddCardOpen(true);
          } else if (activeVaultCategory === 'notes') {
            setNoteToEdit(null);
            setIsAddNoteOpen(true);
          } else {
            showToast('اختر قسماً أولاً في الخزنة لإضافة عنصر جديد إليه', 'info');
          }
        }
        return;
      }

      // 4. Tab switching shortcuts:
      // '1' or 'Alt+1' or 'Ctrl+1' -> 'debts'
      // '2' or 'Alt+2' or 'Ctrl+2' -> 'vault'
      if (e.key === '1' || ((e.altKey || e.ctrlKey) && e.key === '1')) {
        e.preventDefault();
        handleTabChange('debts');
        return;
      }

      if (e.key === '2' || ((e.altKey || e.ctrlKey) && e.key === '2')) {
        e.preventDefault();
        handleTabChange('vault');
        return;
      }

      // Alt + Arrow Left / Arrow Right
      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        if (e.key === 'ArrowLeft' && activeTab === 'debts') {
          handleTabChange('vault');
        } else if (e.key === 'ArrowRight' && activeTab === 'vault') {
          handleTabChange('debts');
        }
        return;
      }

      // 5. Password generator shortcut: 'Alt+G' or 'Ctrl+G'
      if ((e.altKey || e.ctrlKey) && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        setIsPassGenOpen(true);
        return;
      }

      // 6. Settings shortcut: 'Alt+S' or 'Ctrl+,'
      if ((e.ctrlKey && e.key === ',') || (e.altKey && (e.key === 's' || e.key === 'S'))) {
        e.preventDefault();
        setIsSettingsOpen(true);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    handleHardwareBack,
    state.isReadOnlyMode,
    activeTab,
    activePersonId,
    activeVaultCategory,
    showToast,
  ]);

  // Touch Swipe Tab Navigation (with directional vertical lock)
  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    isLockedVertical: boolean;
  } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;

    // Only allow swipe tab switching on root screens without open modals
    const isModalOpen =
      deleteConfirmState.isOpen ||
      routerModalNet !== null ||
      networkSettingsNet !== null ||
      isLinkedPhoneAppsOpen ||
      isLinkedAppsOpen ||
      isQrOpen ||
      isClearDataModalOpen ||
      isExportBackupModalOpen ||
      isRecoveryKeyModalOpen ||
      isSettingsOpen ||
      isPassGenOpen ||
      isChangePinOpen ||
      isResetPinOpen ||
      isPinAuthOpen ||
      isAddNoteOpen ||
      isAddCardOpen ||
      isAddAppOpen ||
      isAddEmailOpen ||
      isAddPhoneOpen ||
      isAddNetworkOpen ||
      isSettleTransactionOpen ||
      isAddTransactionOpen ||
      isAddPersonOpen;

    if (isModalOpen || activePersonId !== null || activeVaultCategory !== null) {
      touchStartRef.current = null;
      return;
    }

    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, [data-no-swipe], .no-swipe')) {
      touchStartRef.current = null;
      return;
    }

    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
      isLockedVertical: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const deltaX = currentX - touchStartRef.current.x;
    const deltaY = currentY - touchStartRef.current.y;

    // Directional Lock: If vertical scroll intent is detected, lock gesture to vertical scroll
    if (
      !touchStartRef.current.isLockedVertical &&
      Math.abs(deltaY) > 10 &&
      Math.abs(deltaY) > Math.abs(deltaX)
    ) {
      touchStartRef.current.isLockedVertical = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || touchStartRef.current.isLockedVertical) {
      touchStartRef.current = null;
      return;
    }
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const deltaX = endX - touchStartRef.current.x;
    const deltaY = endY - touchStartRef.current.y;
    const elapsed = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    // Check if the gesture is predominantly horizontal with sufficient velocity or distance
    if (
      Math.abs(deltaX) > 60 &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.4 &&
      (elapsed < 450 || Math.abs(deltaX) > 90)
    ) {
      // In RTL Arabic layout:
      // Swiping Left (finger moves left, deltaX < 0): move from 'debts' -> 'vault'
      // Swiping Right (finger moves right, deltaX > 0): move from 'vault' -> 'debts'
      if (deltaX < 0 && activeTab === 'debts') {
        handleTabChange('vault');
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(10);
          } catch {}
        }
      } else if (deltaX > 0 && activeTab === 'vault') {
        handleTabChange('debts');
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(10);
          } catch {}
        }
      }
    }
  };

  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const changeEncryptionPin = async (newState: AppState, newPin: string, customRecoveryKey?: string) => {
    try {
      const recKey = customRecoveryKey || newState.recoveryKey || generateRecoveryKey();
      const updatedState: AppState = { ...newState, recoveryKey: recKey };
      const encrypted = await encryptData(updatedState, newPin);
      safeStorage.setItem(CRYPTO_STORAGE_KEY, JSON.stringify(encrypted));
      safeStorage.setItem('Lagoh_PIN_LEN', newPin.length.toString());

      if (recKey) {
        const recoveryEncrypted = await encryptDataWithRecoveryKey(updatedState, recKey);
        safeStorage.setItem(CRYPTO_RECOVERY_KEY, JSON.stringify(recoveryEncrypted));
        safeStorage.setItem('lagoh_recovery_hash', await hashRecoveryKey(recKey));
        safeStorage.setItem('lagoh_recovery_clean', normalizeRecoveryKey(recKey));
      }

      const { aesKey, salt } = await decryptData(encrypted, newPin);
      cryptoRef.current = { aesKey, salt };
      setState(updatedState);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  // Execute sensitive action logic directly
  const executeActionDirectly = (action: string, targetId?: string, extra?: any) => {
    if (action === 'toggleProtection') {
      if (state.isProtectionEnabled !== false) {
        const newState = { ...state, isProtectionEnabled: false, pin: null };
        changeEncryptionPin(newState, '0000').then((success) => {
          if (success) {
            setIsUnlocked(true);
            showToast('تم إيقاف حماية التطبيق بالرمز السري');
          } else {
            showToast('حدث خطأ أثناء إيقاف الحماية', 'error');
          }
        });
      } else {
        if (!state.pin) {
          setIsSettingsOpen(false);
          setCanCancelSetup(true);
          setNeedsSetup(true);
          setIsUnlocked(false);
        } else {
          const newState = { ...state, isProtectionEnabled: true };
          changeEncryptionPin(newState, state.pin).then((success) => {
            if (success) {
              setIsUnlocked(true);
              showToast('تم تفعيل حماية التطبيق بالرمز السري');
            }
          });
        }
      }
    } else if (action === 'openChangePin') {
      setIsSettingsOpen(false);
      setCanCancelSetup(true);
      setNeedsSetup(true);
      setIsUnlocked(false);
    } else if (action === 'exportData') {
      executeExportData();
    } else if (action === 'clearData') {
      executeClearData();
    } else if (action === 'editPerson' && extra) {
      setPersonToEdit(extra);
      setIsAddPersonOpen(true);
    } else if (action === 'editTransaction' && extra) {
      setDebtToEdit(extra);
      setIsAddTransactionOpen(true);
    } else if (action === 'editSettlement' && extra) {
      const activeP = state.people.find((p) => p.id === activePersonId);
      const d = activeP?.debts.find((x) => x.id === extra.debtId);
      if (d) {
        setSettleDebt(d);
        setSettleIdToEdit(extra.settleId);
        setIsSettleTransactionOpen(true);
      }
    } else if (action === 'editNetwork' && extra) {
      setNetworkToEdit(extra);
      setIsAddNetworkOpen(true);
    } else if (action === 'editPhone' && extra) {
      setPhoneToEdit(extra);
      setIsAddPhoneOpen(true);
    } else if (action === 'editEmail' && extra) {
      setEmailToEdit(extra);
      setIsAddEmailOpen(true);
    } else if (action === 'editApp' && extra) {
      setAppType(extra.type);
      setAppToEdit(extra.item);
      setIsAddAppOpen(true);
    } else if (action === 'editCard' && extra) {
      setCardToEdit(extra);
      setIsAddCardOpen(true);
    } else if (action === 'editNote' && extra) {
      setNoteToEdit(extra);
      setIsAddNoteOpen(true);
    } else if (action === 'openLinkedApps' && extra) {
      setLinkedEmailInfo({ id: extra.id, address: extra.address });
      setIsLinkedAppsOpen(true);
    } else if (action === 'openLinkedPhoneApps' && extra) {
      setLinkedPhoneInfo({ id: extra.id, phoneNumber: extra.phoneNumber, label: extra.label });
      setIsLinkedPhoneAppsOpen(true);
    } else if (action === 'openQr' && extra) {
      setQrNetwork(extra);
      setIsQrOpen(true);
    } else if (action === 'openNetworkSettings' && extra) {
      setNetworkSettingsNet(extra);
    } else if (action === 'openRouterModal' && extra) {
      setRouterModalNet(extra);
    } else if (action === 'deletePerson' && targetId) {
      setState((prev) => ({
        ...prev,
        people: prev.people.filter((p) => p.id !== targetId),
      }));
      setActivePersonId(null);
      showToast('تم حذف الشخص بنجاح');
    } else if (action === 'deleteTransaction' && targetId && activePersonId) {
      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === activePersonId
            ? { ...p, debts: p.debts.filter((d) => d.id !== targetId) }
            : p
        ),
      }));
      showToast('تم حذف المعاملة بنجاح');
    } else if (action === 'deleteSettlement' && targetId && activePersonId && extra) {
      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === activePersonId
            ? {
                ...p,
                debts: p.debts.map((d) =>
                  d.id === extra
                    ? { ...d, settlements: d.settlements.filter((s) => s.id !== targetId) }
                    : d
                ),
              }
            : p
        ),
      }));
      showToast('تم حذف دفعة التسديد');
    } else if (action === 'deleteNetwork' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          networks: prev.vault.networks.filter((n) => n.id !== targetId),
        },
      }));
      showToast('تم حذف الشبكة بنجاح');
    } else if (action === 'deletePhone' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          phones: (prev.vault.phones || []).filter((p) => p.id !== targetId),
          apps: prev.vault.apps.map((a) => (a.phoneId === targetId || a.linkedPhoneId === targetId ? { ...a, phoneId: null, linkedPhoneId: null } : a)),
          websites: prev.vault.websites.map((w) => (w.phoneId === targetId || w.linkedPhoneId === targetId ? { ...w, phoneId: null, linkedPhoneId: null } : w)),
        },
      }));
      showToast('تم حذف رقم الهاتف بنجاح');
    } else if (action === 'deleteEmail' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          emails: prev.vault.emails.filter((e) => e.id !== targetId),
          apps: prev.vault.apps.map((a) => (a.emailId === targetId ? { ...a, emailId: null } : a)),
          websites: prev.vault.websites.map((w) => (w.emailId === targetId ? { ...w, emailId: null } : w)),
        },
      }));
      showToast('تم حذف البريد الإلكتروني');
    } else if (action === 'deleteApp' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          apps: prev.vault.apps.filter((a) => a.id !== targetId),
        },
      }));
      showToast('تم الحذف بنجاح');
    } else if (action === 'deleteWebsite' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          websites: prev.vault.websites.filter((w) => w.id !== targetId),
        },
      }));
      showToast('تم الحذف بنجاح');
    } else if (action === 'deleteCard' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          cards: prev.vault.cards.filter((c) => c.id !== targetId),
        },
      }));
      showToast('تم حذف البطاقة البنكية');
    } else if (action === 'deleteNote' && targetId) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          notes: prev.vault.notes.filter((n) => n.id !== targetId),
        },
      }));
      showToast('تم حذف الملاحظة');
    } else if (action === 'disableReadOnlyMode') {
      setState((prev) => ({ ...prev, isReadOnlyMode: false }));
      showToast('تم تعطيل وضع القراءة فقط بنجاح — أصبحت التعديلات والإضافات متاحة الآن');
    } else if (action === 'unmaskItem' && targetId) {
      setUnmaskedItems((prev) => new Set(prev).add(targetId));
      setIsUnmaskSessionActive(true);
      resetUnmaskSessionTimer();
    }
  };

  // Require PIN verification for security actions
  const requirePin = (
    action: string,
    message: string,
    targetId?: string,
    extra?: any,
    overridePin?: string
  ) => {
    // If protection is disabled and there is no custom note override PIN (except when toggling protection or disabling read-only mode):
    if (state.isProtectionEnabled === false && !overridePin && action !== 'toggleProtection' && action !== 'disableReadOnlyMode') {
      executeActionDirectly(action, targetId, extra);
      return;
    }
    setPendingAction({ action, targetId, extra });
    setPinAuthMessage(message);
    setExpectedPinAuth(overridePin || state.pin || '0000');
    setIsPinAuthOpen(true);
  };

  const handleToggleReadOnlyMode = () => {
    if (state.isReadOnlyMode) {
      requirePin('disableReadOnlyMode', 'أدخل الرمز السري أو استخدم البصمة لتعطيل وضع القراءة فقط');
    } else {
      if (!state.pin || state.isProtectionEnabled === false) {
        showToast('يرجى تعيين رمز سري وتفعيل حماية التطبيق أولاً لتشغيل وضع القراءة فقط', 'warning');
        setIsSettingsOpen(false);
        setCanCancelSetup(true);
        setNeedsSetup(true);
        setIsUnlocked(false);
        return;
      }
      setState((prev) => ({ ...prev, isReadOnlyMode: true }));
      showToast('تم تفعيل وضع القراءة فقط، تم قفل جميع التعديلات والإضافات بنجاح');
    }
  };

  const handlePinAuthSuccess = () => {
    setIsPinAuthOpen(false);
    if (!pendingAction) return;

    const { action, targetId, extra } = pendingAction;
    setPendingAction(null);
    executeActionDirectly(action, targetId, extra);
  };

  // Unmask / Mask item helpers
  const handleUnmask = (id: string) => {
    // If already unmasked, mask it
    if (unmaskedItems.has(id)) {
      handleMask(id);
      return;
    }

    // Check if item is a locked note with custom pin
    const note = state.vault.notes.find((n) => n.id === id);
    const noteCustomPin = note && note.isLocked && note.customPin ? note.customPin : null;

    if (state.isProtectionEnabled === false && !noteCustomPin) {
      setUnmaskedItems((prev) => new Set(prev).add(id));
      setIsUnmaskSessionActive(true);
      resetUnmaskSessionTimer();
      return;
    }

    if (isUnmaskSessionActive && !noteCustomPin) {
      setUnmaskedItems((prev) => new Set(prev).add(id));
      resetUnmaskSessionTimer();
      return;
    }

    if (noteCustomPin) {
      requirePin('unmaskItem', 'أدخل الرمز السري المخصص لهذه الملاحظة', id, null, noteCustomPin);
    } else {
      requirePin('unmaskItem', 'أدخل رمز الـ PIN لإظهار البيانات المشفرة مرة واحدة', id);
    }
  };

  const handleMask = (id: string) => {
    setUnmaskedItems((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (isUnmaskSessionActive) {
      resetUnmaskSessionTimer();
    }
  };

  // Person Actions
  const handleSavePerson = (name: string, contact: string, id?: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (id) {
      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) => (p.id === id ? { ...p, name, contact } : p)),
      }));
      showToast('تم تعديل بيانات الشخص');
    } else {
      const newPerson: Person = {
        id: 'p_' + Date.now(),
        name,
        contact,
        debts: [],
      };
      setState((prev) => ({
        ...prev,
        people: [newPerson, ...prev.people],
      }));
      showToast('تمت إضافة الشخص بنجاح');
    }
    setIsAddPersonOpen(false);
    setPersonToEdit(null);
  };

  // Transaction Actions
  const handleSaveTransaction = (
    amount: number,
    currency: Currency,
    type: DebtType,
    note: string,
    id?: string
  ) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (!activePersonId) return;

    if (id) {
      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === activePersonId
            ? {
                ...p,
                debts: p.debts.map((d) =>
                  d.id === id ? { ...d, amount, currency, type, note } : d
                ),
              }
            : p
        ),
      }));
      showToast('تم تعديل المعاملة');
    } else {
      const newDebt: Debt = {
        id: 't_' + Date.now(),
        amount,
        currency,
        type,
        note,
        date: getTimestamp(),
        settlements: [],
      };

      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === activePersonId ? { ...p, debts: [newDebt, ...p.debts] } : p
        ),
      }));
      showToast('تمت إضافة المعاملة بنجاح');
    }

    setIsAddTransactionOpen(false);
    setDebtToEdit(null);
  };

  // Settlement Actions
  const handleSaveSettlement = (amount: number, debtId: string, settleId?: string | null) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لتسجيل أو تعديل تسديد', 'warning');
      return;
    }
    if (!activePersonId) return;

    if (settleId) {
      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === activePersonId
            ? {
                ...p,
                debts: p.debts.map((d) =>
                  d.id === debtId
                    ? {
                        ...d,
                        settlements: d.settlements.map((s) =>
                          s.id === settleId ? { ...s, amount } : s
                        ),
                      }
                    : d
                ),
              }
            : p
        ),
      }));
      showToast('تم تعديل دفعة السداد');
    } else {
      const newSettle = {
        id: 's_' + Date.now(),
        amount,
        date: getTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        people: prev.people.map((p) =>
          p.id === activePersonId
            ? {
                ...p,
                debts: p.debts.map((d) =>
                  d.id === debtId
                    ? { ...d, settlements: [...d.settlements, newSettle] }
                    : d
                ),
              }
            : p
        ),
      }));
      showToast('تم تسجيل التسديد بنجاح');
    }

    setIsSettleTransactionOpen(false);
    setSettleDebt(null);
    setSettleIdToEdit(null);
  };

  // Smart Settle Action (السداد الذكي التلقائي)
  const handleSmartSettle = (
    personId: string,
    amount: number,
    currency: Currency,
    type: DebtType
  ) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تسديد ذكي', 'warning');
      return;
    }

    let remainingToSettle = amount;
    let settledCount = 0;

    setState((prev) => ({
      ...prev,
      people: prev.people.map((p) => {
        if (p.id !== personId) return p;

        // Clone debts and find eligible debts matching currency and type
        const debtsWithRemaining = p.debts.map((d, index) => {
          const currentSettled = (d.settlements || []).reduce((sum, s) => sum + s.amount, 0);
          const remaining = Math.max(0, d.amount - currentSettled);
          const timestamp = d.date ? new Date(d.date).getTime() : index;
          return { debt: d, remaining, isEligible: d.currency === currency && d.type === type && remaining > 0, timestamp, index };
        });

        // Sort eligible debts oldest to newest
        const eligibleIndices = debtsWithRemaining
          .filter((item) => item.isEligible)
          .sort((a, b) => a.timestamp - b.timestamp)
          .map((item) => item.index);

        const newDebts = [...p.debts];

        for (const idx of eligibleIndices) {
          if (remainingToSettle <= 0) break;
          const currentDebt = newDebts[idx];
          const currentSettled = (currentDebt.settlements || []).reduce((sum, s) => sum + s.amount, 0);
          const unpaid = Math.max(0, currentDebt.amount - currentSettled);
          if (unpaid <= 0) continue;

          const pay = Math.min(remainingToSettle, unpaid);
          const newSettlement = {
            id: 's_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            amount: pay,
            date: getTimestamp(),
          };

          newDebts[idx] = {
            ...currentDebt,
            settlements: [...(currentDebt.settlements || []), newSettlement],
          };

          remainingToSettle -= pay;
          settledCount++;
        }

        return { ...p, debts: newDebts };
      }),
    }));

    showToast(`تم توزيع السداد بنجاح على ${settledCount} ${settledCount === 1 ? 'معاملة' : 'معاملات'}`, 'success');
  };

  // Clear Fully Settled Debts (مسح المعاملات المسددة بالكامل)
  const handleClearSettled = (personId: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لمسح المعاملات', 'warning');
      return;
    }

    let clearedCount = 0;
    setState((prev) => ({
      ...prev,
      people: prev.people.map((p) => {
        if (p.id !== personId) return p;
        const remainingDebts = p.debts.filter((d) => {
          const settledSum = (d.settlements || []).reduce((sum, s) => sum + s.amount, 0);
          const isFullyPaid = settledSum >= d.amount;
          if (isFullyPaid) clearedCount++;
          return !isFullyPaid;
        });
        return { ...p, debts: remainingDebts };
      }),
    }));

    showToast(`تم تنظيف ${clearedCount} معاملة مسددة بالكامل`, 'success');
  };

  // Network Actions (قسم الشبكات)
  const handleSaveNetwork = (netData: Omit<VaultNetwork, 'id'>, id?: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (id) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          networks: prev.vault.networks.map((n) => (n.id === id ? { ...n, ...netData } : n)),
        },
      }));
      showToast('تم تحديث بيانات الشبكة');
    } else {
      const newNet: VaultNetwork = {
        id: 'net_' + Date.now(),
        ...netData,
        date: getTimestamp(),
      };
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          networks: [newNet, ...prev.vault.networks],
        },
      }));
      showToast('تمت إضافة الشبكة وإعدادات الـ IP بنجاح');
    }
    setIsAddNetworkOpen(false);
    setNetworkToEdit(null);
  };

  // Phone Actions
  const handleSavePhone = (phoneNumber: string, label?: string, pass?: string, notes?: string, id?: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (id) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          phones: (prev.vault.phones || []).map((p) =>
            p.id === id ? { ...p, phoneNumber, number: phoneNumber, label, pass, notes, updatedAt: new Date().toISOString() } : p
          ),
        },
      }));
      showToast('تم تعديل رقم الهاتف بنجاح');
    } else {
      const newPhone: VaultPhone = {
        id: 'ph_' + Date.now(),
        phoneNumber,
        number: phoneNumber,
        label,
        pass,
        notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          phones: [newPhone, ...(prev.vault.phones || [])],
        },
      }));
      showToast('تمت إضافة رقم الهاتف بنجاح');
    }
    setIsAddPhoneOpen(false);
    setPhoneToEdit(null);
  };

  // Email Actions
  const handleSaveEmail = (address: string, pass: string, id?: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (id) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          emails: prev.vault.emails.map((e) => (e.id === id ? { ...e, address, pass } : e)),
        },
      }));
      showToast('تم تعديل البريد الإلكتروني');
    } else {
      const newEmail: VaultEmail = {
        id: 'em_' + Date.now(),
        address,
        pass,
      };
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          emails: [newEmail, ...prev.vault.emails],
        },
      }));
      showToast('تمت إضافة البريد الإلكتروني');
    }
    setIsAddEmailOpen(false);
    setEmailToEdit(null);
  };

  // App/Website Actions
  const handleSaveApp = (
    name: string,
    user: string,
    pass: string,
    emailId?: string | null,
    icon = 'ph-app-window',
    targetType: 'apps' | 'websites' = 'apps',
    id?: string,
    category?: string,
    customIconUrl?: string,
    phoneId?: string | null,
    customPhone?: string | null
  ) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (id) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          [targetType]: prev.vault[targetType].map((item: any) =>
            item.id === id
              ? {
                  ...item,
                  name,
                  user,
                  pass,
                  emailId,
                  icon,
                  category,
                  customIconUrl,
                  phoneId: phoneId || null,
                  linkedPhoneId: phoneId || null,
                  customPhone: customPhone || null,
                  phone: customPhone || null,
                }
              : item
          ),
        },
      }));
      showToast('تم التحديث بنجاح');
    } else {
      const newItem = {
        id: (targetType === 'apps' ? 'app_' : 'web_') + Date.now(),
        name,
        user,
        pass,
        emailId,
        icon,
        category,
        customIconUrl,
        phoneId: phoneId || null,
        linkedPhoneId: phoneId || null,
        customPhone: customPhone || null,
        phone: customPhone || null,
      };
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          [targetType]: [newItem, ...prev.vault[targetType]],
        },
      }));
      showToast('تم التشفير والحفظ');
    }
    setIsAddAppOpen(false);
    setAppToEdit(null);
  };

  // Card Actions
  const handleSaveCard = (
    name: string,
    cardHolder: string,
    number: string,
    exp: string,
    cvv: string,
    id?: string
  ) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    if (id) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          cards: prev.vault.cards.map((c) =>
            c.id === id ? { ...c, name, cardHolder, number, exp, cvv } : c
          ),
        },
      }));
      showToast('تمت التحديث بنجاح');
    } else {
      const newCard: VaultCard = {
        id: 'card_' + Date.now(),
        name,
        cardHolder,
        number,
        exp,
        cvv,
      };
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          cards: [newCard, ...prev.vault.cards],
        },
      }));
      showToast('تم تشفير البطاقة بنجاح');
    }
    setIsAddCardOpen(false);
    setCardToEdit(null);
  };

  // Note Actions
  const handleSaveNote = (
    title: string,
    content: string,
    isLocked: boolean,
    customPin?: string,
    id?: string,
    extra?: {
      category?: NoteCategory;
      color?: NoteColor;
      isPinned?: boolean;
      noteType?: 'text' | 'checklist';
      checklist?: NoteChecklistItem[];
    }
  ) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    const updatedAt = new Date().toLocaleDateString('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (id) {
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          notes: prev.vault.notes.map((n) =>
            n.id === id
              ? {
                  ...n,
                  title,
                  content,
                  isLocked,
                  customPin,
                  category: extra?.category || n.category || 'general',
                  color: extra?.color || n.color || 'teal',
                  isPinned: extra?.isPinned !== undefined ? extra.isPinned : n.isPinned,
                  noteType: extra?.noteType || n.noteType || 'text',
                  checklist: extra?.checklist || n.checklist,
                  updatedAt,
                }
              : n
          ),
        },
      }));
      showToast('تم التعديل بنجاح');
    } else {
      const newNote: VaultNote = {
        id: 'note_' + Date.now(),
        title,
        content,
        isLocked,
        customPin,
        category: extra?.category || 'general',
        color: extra?.color || 'teal',
        isPinned: extra?.isPinned || false,
        noteType: extra?.noteType || 'text',
        checklist: extra?.checklist || [],
        updatedAt,
      };
      setState((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          notes: [newNote, ...prev.vault.notes],
        },
      }));
      showToast('تم حفظ الملاحظة بنجاح');
    }
    setIsAddNoteOpen(false);
    setNoteToEdit(null);
  };

  const handleTogglePinNote = (noteId: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      vault: {
        ...prev.vault,
        notes: prev.vault.notes.map((n) =>
          n.id === noteId ? { ...n, isPinned: !n.isPinned } : n
        ),
      },
    }));
    showToast('تم تحديث حالة التثبيت');
  };

  const handleToggleChecklistItem = (noteId: string, itemId: string) => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لإجراء تعديلات', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      vault: {
        ...prev.vault,
        notes: prev.vault.notes.map((n) => {
          if (n.id !== noteId || !n.checklist) return n;
          const updatedChecklist = n.checklist.map((item) =>
            item.id === itemId ? { ...item, completed: !item.completed } : item
          );
          return { ...n, checklist: updatedChecklist };
        }),
      },
    }));
  };

  // Export Data Action: Open full export modal with Copy, Native Share, and File Save options
  const executeExportData = () => {
    setIsExportBackupModalOpen(true);
  };

  // Process and restore imported JSON text (shared by File picker and Paste text input)
  const processImportedJsonText = async (text: string): Promise<boolean> => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز السري لاستيراد بيانات جديدة', 'warning');
      return false;
    }
    try {
      if (!text || typeof text !== 'string') {
        showToast('البيانات فارغة أو تعذر قراءتها', 'error');
        return false;
      }

      const imported = JSON.parse(text);

      // Strict Structural Validation
      if (
        !imported ||
        typeof imported !== 'object' ||
        Array.isArray(imported) ||
        (!imported.vault && !imported.people)
      ) {
        showToast('بيانات النسخة الاحتياطية غير صالحة أو لا تحتوي على البنية الصحيحة', 'error');
        return false;
      }

      // Build fully validated merged state
      const updatedState: AppState = {
        ...initialDefaultState,
        ...imported,
        // Preserve current security settings if omitted in backup
        pin: imported.pin !== undefined ? imported.pin : state.pin,
        recoveryKey: imported.recoveryKey || state.recoveryKey,
        isProtectionEnabled: imported.isProtectionEnabled !== undefined ? imported.isProtectionEnabled : state.isProtectionEnabled,
        people: Array.isArray(imported.people) ? imported.people : state.people,
        vault: {
          phones: Array.isArray(imported.vault?.phones) ? imported.vault.phones : (state.vault.phones || []),
          emails: Array.isArray(imported.vault?.emails) ? imported.vault.emails : (state.vault.emails || []),
          apps: Array.isArray(imported.vault?.apps) ? imported.vault.apps : (state.vault.apps || []),
          websites: Array.isArray(imported.vault?.websites) ? imported.vault.websites : (state.vault.websites || []),
          cards: Array.isArray(imported.vault?.cards) ? imported.vault.cards : (state.vault.cards || []),
          notes: Array.isArray(imported.vault?.notes) ? imported.vault.notes : (state.vault.notes || []),
          networks: Array.isArray(imported.vault?.networks) ? imported.vault.networks : (state.vault.networks || []),
        },
        customDomains: Array.isArray(imported.customDomains) ? imported.customDomains : (state.customDomains || []),
      };

      // Immediately encrypt and persist to localStorage
      if (cryptoRef.current.aesKey && cryptoRef.current.salt) {
        try {
          const encrypted = await encryptDataWithKey(updatedState, cryptoRef.current.aesKey, cryptoRef.current.salt);
          safeStorage.setItem(CRYPTO_STORAGE_KEY, JSON.stringify(encrypted));
          safeStorage.removeItem(STORAGE_KEY);

          if (updatedState.recoveryKey) {
            const recoveryEncrypted = await encryptDataWithRecoveryKey(updatedState, updatedState.recoveryKey);
            safeStorage.setItem(CRYPTO_RECOVERY_KEY, JSON.stringify(recoveryEncrypted));
          }
        } catch (encErr) {
          console.error('Failed to immediately persist imported encrypted state:', encErr);
        }
      }

      setState(updatedState);
      showToast('تمت استعادة البيانات وتشفيرها بنجاح', 'success');
      return true;
    } catch (err) {
      console.error('Import parse error:', err);
      showToast('فشل قراءة الملف أو الكود، يرجى التأكد من اختيار كود JSON صحيح', 'error');
      return false;
    }
  };

  // Import Data Action (Robust Validation + Immediate Encrypted Persistence)
  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      await processImportedJsonText(text);
      e.target.value = '';
    };

    reader.onerror = () => {
      showToast('حدث خطأ أثناء قراءة الملف من جهازك', 'error');
      e.target.value = '';
    };

    reader.readAsText(file);
  };

  const handleImportText = async (text: string) => {
    await processImportedJsonText(text);
  };

  // Clear Data Action (wipes all records, resets PIN and security setup, returns to initial setup screen)
  const executeClearData = () => {
    if (state.isReadOnlyMode) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع بالرمز لمسح البيانات', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      pin: null,
      securityQuestion: null,
      securityAnswer: null,
      isProtectionEnabled: true,
      people: [],
      vault: {
        phones: [],
        emails: [],
        apps: [],
        websites: [],
        cards: [],
        notes: [],
        networks: [],
      },
      customDomains: [],
    }));
    try {
      safeStorage.removeItem('lagoh_failed_attempts');
      safeStorage.removeItem('lagoh_lockout_until');
      safeStorage.removeItem(CRYPTO_STORAGE_KEY);
      safeStorage.removeItem(STORAGE_KEY);
      safeStorage.removeItem('Lagoh_Bio_PIN');
      safeStorage.removeItem('Lagoh_Cred_ID');
    } catch (e) {
      console.error(e);
    }
    cryptoRef.current = { aesKey: null, salt: null };
    setNeedsSetup(true);
    setActivePersonId(null);
    setUnmaskedItems(new Set());
    setIsUnmaskSessionActive(false);
    setIsUnlocked(false);
    setIsSettingsOpen(false);
    setIsClearDataModalOpen(false);
    showToast('تم مسح جميع البيانات، وجاري فتح شاشة الترحيب لإعداد الرمز السري', 'info');
  };

  // Panic Wipe Action: Immediate emergency reset when both PIN and recovery key are lost
  const executePanicWipe = () => {
    setState({
      ...initialDefaultState,
      pin: null,
      recoveryKey: null,
      securityQuestion: null,
      securityAnswer: null,
      isProtectionEnabled: true,
      people: [],
      vault: {
        phones: [],
        emails: [],
        apps: [],
        websites: [],
        cards: [],
        notes: [],
        networks: [],
      },
      customDomains: [],
    });
    try {
      safeStorage.removeItem('lagoh_failed_attempts');
      safeStorage.removeItem('lagoh_lockout_until');
      safeStorage.removeItem(CRYPTO_STORAGE_KEY);
      safeStorage.removeItem(CRYPTO_RECOVERY_KEY);
      safeStorage.removeItem(STORAGE_KEY);
      safeStorage.removeItem('Lagoh_PIN_LEN');
      safeStorage.removeItem('Lagoh_Bio_PIN');
      safeStorage.removeItem('Lagoh_Cred_ID');
    } catch (e) {
      console.error(e);
    }
    cryptoRef.current = { aesKey: null, salt: null };
    setNeedsSetup(true);
    setActivePersonId(null);
    setUnmaskedItems(new Set());
    setIsUnmaskSessionActive(false);
    setIsUnlocked(false);
    setIsSettingsOpen(false);
    setIsClearDataModalOpen(false);
    showToast('تم التصفير الآمن ومسح البيانات محلياً بنجاح. يمكنك الآن البدء من جديد', 'success');
  };

  const activePerson = activePersonId ? state.people.find((p) => p.id === activePersonId) : null;
  const isPersonDetailsView = activeTab === 'debts' && Boolean(activePersonId);

  // Guard 1: Minimal Loading Screen while initializing encryption state
  if (isInitializing) {
    return (
      <div className="fixed inset-0 w-screen h-[100dvh] z-[9999] bg-slate-50 dark:bg-[#020617] flex items-center justify-center select-none overflow-hidden touch-none overscroll-none">
        <div className="relative z-10 flex items-center justify-center">
          <div className="w-9 h-9 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
        </div>
      </div>
    );
  }

  // Guard 2: Fullscreen Solid LockScreen Gate (Prevents any DOM rendering of protected content)
  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 w-screen h-[100dvh] z-[9999] bg-slate-50 dark:bg-[#020617] overflow-hidden select-none touch-none overscroll-none">
        <LocalLockScreen
          isConfigured={!needsSetup}
          pinLength={state.pin ? state.pin.length : undefined}
          onCancel={canCancelSetup ? () => {
            setCanCancelSetup(false);
            setNeedsSetup(false);
            setIsUnlocked(true);
          } : undefined}
          onUnlock={async (pin) => {
            try {
              const encryptedStr = safeStorage.getItem(CRYPTO_STORAGE_KEY);
              if (!encryptedStr) return false;
              const encrypted = JSON.parse(encryptedStr);
              const { data, aesKey, salt } = await decryptData(encrypted, pin);
              cryptoRef.current = { aesKey, salt };
              safeStorage.setItem('Lagoh_PIN_LEN', pin.length.toString());
              setState({
                ...initialDefaultState,
                ...data,
                vault: {
                  ...initialDefaultState.vault,
                  ...(data.vault || {}),
                }
              });
              setIsUnlocked(true);
              return true;
            } catch (e) {
              return false;
            }
          }}
          onVerifyRecoveryKey={async (recoveryKey) => {
            const check = await verifyRecoveryKey(recoveryKey);
            return check.valid;
          }}
          onRecoveryUnlock={async (recoveryKey, newPin) => {
            try {
              const check = await verifyRecoveryKey(recoveryKey);
              if (!check.valid) {
                showToast('مفتاح الاسترداد غير صالح، تعذر فك تشفير البيانات', 'error');
                return false;
              }

              let recoveredData = check.data;
              if (!recoveredData) {
                const recoveryBlob = safeStorage.getItem(CRYPTO_RECOVERY_KEY);
                if (recoveryBlob) {
                  const parsed = JSON.parse(recoveryBlob);
                  const res = await decryptDataWithRecoveryKey(parsed, recoveryKey);
                  recoveredData = res.data;
                }
              }

              if (!recoveredData) {
                recoveredData = state;
              }

              const updatedState: AppState = {
                ...initialDefaultState,
                ...recoveredData,
                pin: newPin,
                recoveryKey: recoveryKey,
                isProtectionEnabled: true,
                vault: {
                  ...initialDefaultState.vault,
                  ...(recoveredData.vault || {}),
                },
              };

              const success = await changeEncryptionPin(updatedState, newPin, recoveryKey);
              if (success) {
                setIsUnlocked(true);
                setNeedsSetup(false);
                showToast('تمت استعادة الخزنة وتعيين الرمز السري الجديد بنجاح', 'success');
                return true;
              }
              return false;
            } catch (e) {
              console.error(e);
              showToast('مفتاح الاسترداد غير صالح، يرجى التحقق من صحته', 'error');
              return false;
            }
          }}
          onPanicWipe={executePanicWipe}
          onSetup={async (pin, skipped, recoveryKey) => {
            const recKey = recoveryKey || (skipped ? null : generateRecoveryKey());
            const newState: AppState = {
              ...state,
              pin: skipped ? null : pin,
              recoveryKey: recKey,
              isProtectionEnabled: !skipped
            };
            const encrypted = await encryptData(newState, pin);
            safeStorage.setItem(CRYPTO_STORAGE_KEY, JSON.stringify(encrypted));
            safeStorage.removeItem(STORAGE_KEY);
            if (!skipped) {
              safeStorage.setItem('Lagoh_PIN_LEN', pin.length.toString());
              if (recKey) {
                const recoveryEncrypted = await encryptDataWithRecoveryKey(newState, recKey);
                safeStorage.setItem(CRYPTO_RECOVERY_KEY, JSON.stringify(recoveryEncrypted));
                safeStorage.setItem('lagoh_recovery_hash', await hashRecoveryKey(recKey));
                safeStorage.setItem('lagoh_recovery_clean', normalizeRecoveryKey(recKey));
              }
            }
            const { aesKey, salt } = await decryptData(encrypted, pin);
            cryptoRef.current = { aesKey, salt };
            setState(newState);
            setCanCancelSetup(false);
            setNeedsSetup(false);
            setIsUnlocked(true);
            showToast(skipped ? 'تم المتابعة بدون رمز سري' : 'تم حفظ وتفعيل رمز الحماية بنجاح');
          }}
          onShowToast={showToast}
        />

        <Toast toast={toast} onClose={handleCloseToast} />
      </div>
    );
  }

  const handleAddVaultCategoryItem = (category: VaultTab) => {
    if (state.isReadOnlyMode === true) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع لإضافة عناصر', 'warning');
      return;
    }
    if (category === 'networks') {
      setNetworkToEdit(null);
      setIsAddNetworkOpen(true);
    } else if (category === 'phones') {
      setPhoneToEdit(null);
      setIsAddPhoneOpen(true);
    } else if (category === 'emails') {
      setEmailToEdit(null);
      setIsAddEmailOpen(true);
    } else if (category === 'apps') {
      setAppType('apps');
      setAppToEdit(null);
      setIsAddAppOpen(true);
    } else if (category === 'websites') {
      setAppType('websites');
      setAppToEdit(null);
      setIsAddAppOpen(true);
    } else if (category === 'cards') {
      setCardToEdit(null);
      setIsAddCardOpen(true);
    } else if (category === 'notes') {
      setNoteToEdit(null);
      setIsAddNoteOpen(true);
    }
  };

  const handleGlobalNavAdd = () => {
    if (state.isReadOnlyMode === true) {
      showToast('وضع القراءة فقط مفعل — قم بتعطيل الوضع لإضافة عناصر', 'warning');
      return;
    }
    if (activeTab === 'debts') {
      setPersonToEdit(null);
      setIsAddPersonOpen(true);
    } else if (activeTab === 'vault') {
      if (activeVaultCategory) {
        handleAddVaultCategoryItem(activeVaultCategory);
      }
    }
  };

  // Main Authenticated Application (Rendered only when isUnlocked === true)
  return (
    <div className="w-full h-[100dvh] flex flex-col relative overflow-hidden bg-slate-50 dark:bg-[#020617] select-none">
      {/* Main Content Area */}
      <main className="flex-1 min-h-0 h-full flex flex-col relative touch-pan-y w-full">
        {/* Top Header - Frameless & Transparent across all views including Person Details */}
        <Header
          activeTab={activeTab}
          activeVaultCategory={activeVaultCategory}
          activePersonName={activePerson ? activePerson.name : null}
          activePersonContact={activePerson ? activePerson.contact : null}
          onReturnToDebtsList={() => setActivePersonId(null)}
          theme={state.theme}
          isReadOnlyMode={state.isReadOnlyMode === true}
          onDisableReadOnly={handleToggleReadOnlyMode}
          onToggleTheme={handleToggleTheme}
          onOpenPassGen={() => setIsPassGenOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onReturnToVaultHub={() => setActiveVaultCategory(null)}
        />

        <div
          className="flex-1 min-h-0 w-full relative flex flex-col overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <AnimatePresence initial={false} custom={tabDirection} mode="popLayout">
            {activeTab === 'debts' ? (
              <motion.div
                key="tab-debts"
                custom={tabDirection}
                variants={{
                  enter: (dir: number) => ({
                    x: dir >= 0 ? '-100%' : '100%',
                    opacity: 0,
                  }),
                  center: {
                    x: '0%',
                    opacity: 1,
                  },
                  exit: (dir: number) => ({
                    x: dir >= 0 ? '100%' : '-100%',
                    opacity: 0,
                  }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: 'spring', stiffness: 380, damping: 32, mass: 0.8 },
                  opacity: { duration: 0.22, ease: [0.25, 1, 0.5, 1] },
                }}
                style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
                className="w-full h-full flex flex-col min-h-0 relative select-none"
              >
                <DebtsView
                  people={state.people}
                  activePersonId={activePersonId}
                  isReadOnly={state.isReadOnlyMode === true}
                  onSelectPerson={(id) => setActivePersonId(id)}
                  onAddPerson={() => {
                    setPersonToEdit(null);
                    setIsAddPersonOpen(true);
                  }}
                  onEditPerson={(p) => {
                    requirePin('editPerson', 'أدخل الرمز للتعديل', p.id, p);
                  }}
                  onDeletePerson={(id) => {
                    const person = state.people.find((p) => p.id === id);
                    promptDeleteConfirmation(
                      'تأكيد حذف الشخص والديون',
                      person?.name,
                      'سيتم حذف هذا الشخص وجميع سجلات المعاملات والتسديدات الخاصة به بشكل نهائي.',
                      () => requirePin('deletePerson', 'أدخل الرمز لتأكيد حذف الشخص والديون', id)
                    );
                  }}
                  onAddTransaction={() => {
                    setDebtToEdit(null);
                    setIsAddTransactionOpen(true);
                  }}
                  onEditTransaction={(debt) => {
                    requirePin('editTransaction', 'أدخل الرمز لتعديل المعاملة', debt.id, debt);
                  }}
                  onDeleteTransaction={(debtId) => {
                    const person = state.people.find((p) => p.id === activePersonId);
                    const debt = person?.debts.find((d) => d.id === debtId);
                    const debtTitle = debt ? `${debt.amount} ${debt.currency || ''} - ${debt.note || (debt.type === 'i_owe' ? 'دين علي' : 'دين لي')}` : undefined;
                    promptDeleteConfirmation(
                      'تأكيد حذف معاملة الدين',
                      debtTitle,
                      'هل أنت تأكيد من رغبتك في حذف هذه المعاملة المالية؟',
                      () => requirePin('deleteTransaction', 'أدخل الرمز لتأكيد حذف المعاملة', debtId)
                    );
                  }}
                  onOpenSettleModal={(debt) => {
                    setSettleDebt(debt);
                    setSettleIdToEdit(null);
                    setIsSettleTransactionOpen(true);
                  }}
                  onEditSettlement={(settleId, debtId) => {
                    requirePin('editSettlement', 'أدخل الرمز لتعديل التسديد', settleId, { settleId, debtId });
                  }}
                  onDeleteSettlement={(settleId, debtId) => {
                    const person = state.people.find((p) => p.id === activePersonId);
                    const debt = person?.debts.find((d) => d.id === debtId);
                    const settlement = debt?.settlements.find((s) => s.id === settleId);
                    const settleTitle = settlement ? `دفعة تسديد: ${settlement.amount} ${debt?.currency || ''}` : undefined;
                    promptDeleteConfirmation(
                      'تأكيد حذف عملية التسديد',
                      settleTitle,
                      'سيتم حذف عملية التسديد هذه وإعادة احتساب المبلغ المتبقي.',
                      () => requirePin('deleteSettlement', 'أدخل الرمز لتأكيد حذف التسديد', settleId, debtId)
                    );
                  }}
                  onSmartSettle={handleSmartSettle}
                  onClearSettled={handleClearSettled}
                  onShowToast={showToast}
                />
              </motion.div>
            ) : (
              <motion.div
                key="tab-vault"
                custom={tabDirection}
                variants={{
                  enter: (dir: number) => ({
                    x: dir >= 0 ? '-100%' : '100%',
                    opacity: 0,
                  }),
                  center: {
                    x: '0%',
                    opacity: 1,
                  },
                  exit: (dir: number) => ({
                    x: dir >= 0 ? '100%' : '-100%',
                    opacity: 0,
                  }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: 'spring', stiffness: 380, damping: 32, mass: 0.8 },
                  opacity: { duration: 0.22, ease: [0.25, 1, 0.5, 1] },
                }}
                style={{ willChange: 'transform, opacity', transform: 'translate3d(0, 0, 0)' }}
                className="w-full h-full flex flex-col min-h-0 relative select-none"
              >
                <VaultView
                  networks={state.vault.networks}
                  phones={state.vault.phones || []}
                  emails={state.vault.emails}
                  apps={state.vault.apps}
                  websites={state.vault.websites}
                  cards={state.vault.cards}
                  notes={state.vault.notes}
                  unmaskedItems={unmaskedItems}
                  activeCategory={activeVaultCategory}
                  isReadOnly={state.isReadOnlyMode === true}
                  onSelectCategory={setActiveVaultCategory}
                  onUnmask={handleUnmask}
                  onMask={handleMask}
                  onAddNetwork={() => {
                    setNetworkToEdit(null);
                    setIsAddNetworkOpen(true);
                  }}
                  onEditNetwork={(net) => {
                    requirePin('editNetwork', 'أدخل الرمز لتعديل الشبكة', net.id, net);
                  }}
                  onDeleteNetwork={(id) => {
                    const net = state.vault.networks.find((n) => n.id === id);
                    promptDeleteConfirmation(
                      'تأكيد حذف شبكة الواي فاي',
                      net?.ssid,
                      'هل أنت تأكيد من رغبتك في حذف كلمة السر والمعلومات الخاصة بهذه الشبكة؟',
                      () => requirePin('deleteNetwork', 'أدخل الرمز لتأكيد حذف الشبكة', id)
                    );
                  }}
                  onOpenQr={(net) => {
                    if (state.pin && state.isProtectionEnabled !== false) {
                      requirePin('openQr', 'أدخل الرمز السري لعرض كود QR', net.id, net);
                    } else {
                      setQrNetwork(net);
                      setIsQrOpen(true);
                    }
                  }}
                  onOpenNetworkSettings={(net) => {
                    if (state.pin && state.isProtectionEnabled !== false) {
                      requirePin('openNetworkSettings', 'أدخل الرمز السري لفتح إعدادات الشبكة', net.id, net);
                    } else {
                      setNetworkSettingsNet(net);
                    }
                  }}
                  onOpenRouterModal={(net) => {
                    if (state.pin && state.isProtectionEnabled !== false) {
                      requirePin('openRouterModal', 'أدخل الرمز السري للدخول لصفحة الراوتر', net.id, net);
                    } else {
                      setRouterModalNet(net);
                    }
                  }}
                  onAddPhone={() => {
                    setPhoneToEdit(null);
                    setIsAddPhoneOpen(true);
                  }}
                  onEditPhone={(phone) => {
                    requirePin('editPhone', 'أدخل الرمز لتعديل رقم الهاتف', phone.id, phone);
                  }}
                  onDeletePhone={(id) => {
                    const phone = (state.vault.phones || []).find((p) => p.id === id);
                    promptDeleteConfirmation(
                      'تأكيد حذف رقم الهاتف',
                      phone ? (phone.phoneNumber || phone.number) : 'رقم الهاتف',
                      'سيتم حذف هذا الرقم وإلغاء ربطه بجميع التطبيقات والمواقع.',
                      () => requirePin('deletePhone', 'أدخل الرمز لتأكيد الحذف', id)
                    );
                  }}
                  onOpenLinkedPhoneApps={(phoneId, phoneNumber, phoneLabel) => {
                    requirePin(
                      'openLinkedPhoneApps',
                      'أدخل رمز الـ PIN لعرض التطبيقات المرتبطة',
                      phoneId,
                      { id: phoneId, phoneNumber, label: phoneLabel }
                    );
                  }}
                  onAddEmail={() => {
                    setEmailToEdit(null);
                    setIsAddEmailOpen(true);
                  }}
                  onEditEmail={(email) => {
                    requirePin('editEmail', 'أدخل الرمز لتعديل البريد الإلكتروني', email.id, email);
                  }}
                  onDeleteEmail={(id) => {
                    const email = state.vault.emails.find((e) => e.id === id);
                    promptDeleteConfirmation(
                      'تأكيد حذف البريد الإلكتروني',
                      email?.address,
                      'سيتم حذف هذا البريد الإلكتروني وإلغاء ربطه بجميع التطبيقات والمواقع.',
                      () => requirePin('deleteEmail', 'أدخل الرمز لتأكيد الحذف', id)
                    );
                  }}
                  onAddApp={(type) => {
                    setAppType(type);
                    setAppToEdit(null);
                    setIsAddAppOpen(true);
                  }}
                  onEditApp={(item, type) => {
                    requirePin('editApp', 'أدخل الرمز لتعديل البيانات', item.id, { item, type });
                  }}
                  onDeleteApp={(id, type) => {
                    const collection = type === 'apps' ? state.vault.apps : state.vault.websites;
                    const item = collection.find((i) => i.id === id);
                    const label = type === 'apps' ? 'التطبيق' : 'الموقع';
                    promptDeleteConfirmation(
                      `تأكيد حذف حساب ${label}`,
                      item?.name,
                      `هل أنت تأكيد من رغبتك في حذف بيانات الدخول وكلمة السر المخصصة لـ ${item?.name || label}؟`,
                      () => requirePin(type === 'apps' ? 'deleteApp' : 'deleteWebsite', 'أدخل الرمز للحذف', id)
                    );
                  }}
                  onAddCard={() => {
                    setCardToEdit(null);
                    setIsAddCardOpen(true);
                  }}
                  onEditCard={(card) => {
                    requirePin('editCard', 'أدخل الرمز لتعديل البطاقة', card.id, card);
                  }}
                  onDeleteCard={(id) => {
                    const card = state.vault.cards.find((c) => c.id === id);
                    promptDeleteConfirmation(
                      'تأكيد حذف البطاقة البنكية',
                      card?.name,
                      'سيتم حذف معلومات البطاقة البنكية هذه نهائياً من الخزنة.',
                      () => requirePin('deleteCard', 'أدخل الرمز لحذف البطاقة', id)
                    );
                  }}
                  onAddNote={() => {
                    setNoteToEdit(null);
                    setIsAddNoteOpen(true);
                  }}
                  onEditNote={(note) => {
                    const customPin = note.isLocked && note.customPin ? note.customPin : undefined;
                    requirePin('editNote', 'أدخل الرمز لتعديل الملاحظة', note.id, note, customPin);
                  }}
                  onDeleteNote={(id) => {
                    const note = state.vault.notes.find((n) => n.id === id);
                    const customPin = note?.isLocked && note?.customPin ? note.customPin : undefined;
                    promptDeleteConfirmation(
                      'تأكيد حذف الملاحظة',
                      note?.title,
                      'هل أنت تأكيد من رغبتك في حذف هذه الملاحظة المشفرة؟',
                      () => requirePin('deleteNote', 'أدخل الرمز لحذف الملاحظة', id, null, customPin)
                    );
                  }}
                  onOpenLinkedApps={(emailId, emailAddress) => {
                    requirePin(
                      'openLinkedApps',
                      'أدخل رمز الـ PIN لعرض التطبيقات المرتبطة',
                      emailId,
                      { id: emailId, address: emailAddress }
                    );
                  }}
                  onTogglePinNote={handleTogglePinNote}
                  onToggleChecklistItem={handleToggleChecklistItem}
                  onShowToast={showToast}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Navigation - Unmounted in Person Details for full-screen immersive view */}
      {!isPersonDetailsView && (
        <Navigation
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onAddClick={handleGlobalNavAdd}
          isReadOnly={state.isReadOnlyMode === true}
          activeVaultCategory={activeVaultCategory}
          onAddVaultCategory={handleAddVaultCategoryItem}
          onShowToast={showToast}
        />
      )}

      {/* MODALS */}
      <AddPersonModal
        isOpen={isAddPersonOpen}
        personToEdit={personToEdit}
        onClose={() => {
          setIsAddPersonOpen(false);
          setPersonToEdit(null);
        }}
        onSave={handleSavePerson}
      />

      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        debtToEdit={debtToEdit}
        onClose={() => {
          setIsAddTransactionOpen(false);
          setDebtToEdit(null);
        }}
        onSave={handleSaveTransaction}
      />

      <SettleTransactionModal
        isOpen={isSettleTransactionOpen}
        debt={settleDebt}
        settlementIdToEdit={settleIdToEdit}
        onClose={() => {
          setIsSettleTransactionOpen(false);
          setSettleDebt(null);
          setSettleIdToEdit(null);
        }}
        onSave={handleSaveSettlement}
      />

      <AddNetworkModal
        isOpen={isAddNetworkOpen}
        networkToEdit={networkToEdit}
        onClose={() => {
          setIsAddNetworkOpen(false);
          setNetworkToEdit(null);
        }}
        onSave={handleSaveNetwork}
      />

      <AddPhoneModal
        isOpen={isAddPhoneOpen}
        phoneToEdit={phoneToEdit}
        onClose={() => {
          setIsAddPhoneOpen(false);
          setPhoneToEdit(null);
        }}
        onSave={handleSavePhone}
      />

      <AddEmailModal
        isOpen={isAddEmailOpen}
        emailToEdit={emailToEdit}
        customDomains={state.customDomains}
        onClose={() => {
          setIsAddEmailOpen(false);
          setEmailToEdit(null);
        }}
        onSave={handleSaveEmail}
      />

      <AddAppModal
        isOpen={isAddAppOpen}
        type={appType}
        appToEdit={appToEdit}
        emails={state.vault.emails}
        phones={state.vault.phones || []}
        onClose={() => {
          setIsAddAppOpen(false);
          setAppToEdit(null);
        }}
        onSave={handleSaveApp}
      />

      <AddCardModal
        isOpen={isAddCardOpen}
        cardToEdit={cardToEdit}
        onClose={() => {
          setIsAddCardOpen(false);
          setCardToEdit(null);
        }}
        onSave={handleSaveCard}
      />

      <AddNoteModal
        isOpen={isAddNoteOpen}
        noteToEdit={noteToEdit}
        onClose={() => {
          setIsAddNoteOpen(false);
          setNoteToEdit(null);
        }}
        onSave={handleSaveNote}
      />

      <PinAuthModal
        isOpen={isPinAuthOpen}
        message={pinAuthMessage}
        expectedPin={expectedPinAuth}
        onClose={() => {
          setIsPinAuthOpen(false);
          setPendingAction(null);
        }}
        onSuccess={handlePinAuthSuccess}
        onShowToast={showToast}
      />

      <ResetPinModal
        isOpen={isResetPinOpen}
        securityQuestion={state.securityQuestion}
        securityAnswer={state.securityAnswer}
        onClose={() => setIsResetPinOpen(false)}
        onSuccess={(newPin) => {
          setState((prev) => ({ ...prev, pin: newPin }));
          setIsResetPinOpen(false);
          showToast('تم تغيير رمز الـ PIN بنجاح');
        }}
        onShowToast={showToast}
      />

      <ChangePinModal
        isOpen={isChangePinOpen}
        securityQuestion={state.securityQuestion}
        securityAnswer={state.securityAnswer}
        currentPin={state.pin}
        onClose={() => setIsChangePinOpen(false)}
        onSuccess={(newPin) => {
          setIsChangePinOpen(false);
          const newState = { ...state, pin: newPin, isProtectionEnabled: true };
          changeEncryptionPin(newState, newPin).then((success) => {
            if (success) {
              showToast(state.isProtectionEnabled === false ? 'تم تفعيل الحماية بنجاح' : 'تم تحديث الرمز السري بنجاح');
            } else {
              showToast('حدث خطأ أثناء حفظ الرمز', 'error');
            }
          });
        }}
        onShowToast={showToast}
      />

      <PasswordGenModal
        isOpen={isPassGenOpen}
        onClose={() => setIsPassGenOpen(false)}
        onShowToast={showToast}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        remindersEnabled={state.remindersEnabled}
        isProtectionEnabled={state.isProtectionEnabled !== false}
        isReadOnlyMode={state.isReadOnlyMode === true}
        hasPin={!!state.pin}
        onClose={() => setIsSettingsOpen(false)}
        onToggleReminders={() => {
          setState((prev) => ({
            ...prev,
            remindersEnabled: !prev.remindersEnabled,
          }));
          showToast(!state.remindersEnabled ? 'تم تفعيل التذكيرات' : 'تم إيقاف التذكيرات');
        }}
        onToggleProtection={() => {
          if (state.isProtectionEnabled !== false) {
            requirePin('toggleProtection', 'أدخل الرمز السري لتأكيد إيقاف حماية التطبيق');
          } else {
            if (!state.pin) {
              setIsSettingsOpen(false);
              setCanCancelSetup(true);
              setNeedsSetup(true);
              setIsUnlocked(false);
            } else {
              requirePin('toggleProtection', 'أدخل الرمز السري لتأكيد تفعيل حماية التطبيق');
            }
          }
        }}
        onToggleReadOnlyMode={handleToggleReadOnlyMode}
        onOpenChangePin={() => {
          if (!state.pin) {
            setIsSettingsOpen(false);
            setCanCancelSetup(true);
            setNeedsSetup(true);
            setIsUnlocked(false);
          } else {
            requirePin('openChangePin', 'أدخل الرمز السري الحالي أو البصمة لتغيير الرمز');
          }
        }}
        onViewRecoveryKey={() => {
          if (!state.recoveryKey) {
            const newKey = generateRecoveryKey();
            const updated = { ...state, recoveryKey: newKey };
            setState(updated);
            changeEncryptionPin(updated, state.pin || '0000', newKey);
          }
          setIsRecoveryKeyModalOpen(true);
        }}
        onExport={() => {
          requirePin('exportData', 'أدخل الرمز لتأكيد تصدير النسخة الاحتياطية');
        }}
        onImport={handleImportData}
        onImportText={handleImportText}
        onClearData={() => {
          setIsSettingsOpen(false);
          setIsClearDataModalOpen(true);
        }}
      />

      <BackupExportModal
        isOpen={isExportBackupModalOpen}
        state={state}
        onClose={() => setIsExportBackupModalOpen(false)}
        onShowToast={showToast}
      />

      <RecoveryKeyDisplayModal
        isOpen={isRecoveryKeyModalOpen}
        recoveryKey={state.recoveryKey || ''}
        isInitialSetup={false}
        onClose={() => setIsRecoveryKeyModalOpen(false)}
        onShowToast={showToast}
      />

      <ClearDataModal
        isOpen={isClearDataModalOpen}
        onClose={() => setIsClearDataModalOpen(false)}
        onConfirm={() => {
          setIsClearDataModalOpen(false);
          requirePin('clearData', 'أدخل الرمز السري لتأكيد المسح النهائي للبيانات');
        }}
      />

      <ConfirmDeleteModal
        isOpen={deleteConfirmState.isOpen}
        title={deleteConfirmState.title}
        itemName={deleteConfirmState.itemName}
        message={deleteConfirmState.message}
        onClose={() => setDeleteConfirmState((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={deleteConfirmState.onConfirm}
      />

      <QrModal
        isOpen={isQrOpen}
        network={qrNetwork}
        onClose={() => {
          setIsQrOpen(false);
          setQrNetwork(null);
        }}
        onShowToast={showToast}
      />

      <LinkedAppsModal
        isOpen={isLinkedAppsOpen}
        emailAddress={linkedEmailInfo?.address || ''}
        apps={state.vault.apps.filter((a) => a.emailId === linkedEmailInfo?.id)}
        websites={state.vault.websites.filter((w) => w.emailId === linkedEmailInfo?.id)}
        onClose={() => {
          setIsLinkedAppsOpen(false);
          setLinkedEmailInfo(null);
        }}
        onShowToast={showToast}
      />

      <LinkedPhoneAppsModal
        isOpen={isLinkedPhoneAppsOpen}
        phoneNumber={linkedPhoneInfo?.phoneNumber || ''}
        phoneLabel={linkedPhoneInfo?.label}
        apps={(state.vault.apps || []).filter(
          (a) => a.phoneId === linkedPhoneInfo?.id || a.linkedPhoneId === linkedPhoneInfo?.id
        )}
        websites={(state.vault.websites || []).filter(
          (w) => w.phoneId === linkedPhoneInfo?.id || w.linkedPhoneId === linkedPhoneInfo?.id
        )}
        onClose={() => {
          setIsLinkedPhoneAppsOpen(false);
          setLinkedPhoneInfo(null);
        }}
        onShowToast={showToast}
      />

      <NetworkSettingsModal
        isOpen={networkSettingsNet !== null}
        network={networkSettingsNet}
        onClose={() => setNetworkSettingsNet(null)}
        onEdit={(net) => {
          setNetworkSettingsNet(null);
          requirePin('editNetwork', 'أدخل الرمز لتعديل الشبكة', net.id, net);
        }}
        onDelete={(id) => {
          setNetworkSettingsNet(null);
          const net = state.vault.networks.find((n) => n.id === id);
          promptDeleteConfirmation(
            'تأكيد حذف شبكة الواي فاي',
            net?.ssid,
            'هل أنت متأكد من رغبتك في حذف كلمة السر والمعلومات الخاصة بهذه الشبكة؟',
            () => requirePin('deleteNetwork', 'أدخل الرمز لتأكيد حذف الشبكة', id)
          );
        }}
        onOpenRouterModal={(net) => {
          setNetworkSettingsNet(null);
          setRouterModalNet(net);
        }}
        onSaveQrImage={async (net) => {
          showToast('جاري إنشاء صورة رمز الـ QR وحفظها...');
          const success = await downloadWifiQrCard(net);
          if (success) {
            showToast('تم حفظ صورة رمز QR بنجاح في جهازك');
          } else {
            setQrNetwork(net);
            setIsQrOpen(true);
          }
        }}
        onShowToast={showToast}
      />

      <RouterAccessModal
        isOpen={routerModalNet !== null}
        network={routerModalNet}
        onClose={() => setRouterModalNet(null)}
        onShowToast={showToast}
      />

      {/* Global Toast - Topmost Layer */}
      <Toast toast={toast} onClose={handleCloseToast} />
    </div>
  );
}
