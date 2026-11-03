export type Currency = 'YER' | 'SAR' | 'USD';
export type DebtType = 'to_me' | 'i_owe';

export interface Settlement {
  id: string;
  amount: number;
  date: string;
}

export interface Debt {
  id: string;
  amount: number;
  currency: Currency;
  type: DebtType;
  note: string;
  date: string;
  settlements: Settlement[];
}

export interface Person {
  id: string;
  name: string;
  contact?: string;
  debts: Debt[];
}

export interface VaultEmail {
  id: string;
  address: string;
  pass: string;
}

export interface PhoneNumber {
  id: string;
  phoneNumber: string;
  number?: string;
  label?: string;
  pass?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type VaultPhone = PhoneNumber;

export interface VaultApp {
  id: string;
  name: string;
  icon: string;
  category?: string;
  customIconUrl?: string;
  isCustomIcon?: string;
  emailId?: string | null;
  phoneId?: string | null;
  linkedPhoneId?: string | null;
  customPhone?: string | null;
  phone?: string | null;
  user: string;
  pass: string;
}

export interface VaultWebsite {
  id: string;
  name: string;
  icon: string;
  category?: string;
  customIconUrl?: string;
  isCustomIcon?: string;
  emailId?: string | null;
  phoneId?: string | null;
  linkedPhoneId?: string | null;
  customPhone?: string | null;
  phone?: string | null;
  user: string;
  pass: string;
}

export interface VaultCard {
  id: string;
  name: string;
  cardHolder: string;
  number: string;
  exp: string;
  cvv: string;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export type NoteCategory = string;
export type NoteColor = string;

export interface VaultNote {
  id: string;
  title: string;
  content: string;
  isLocked: boolean;
  customPin?: string;
  category?: NoteCategory;
  color?: NoteColor;
  isPinned?: boolean;
  noteType?: 'text' | 'checklist';
  checklist?: NoteChecklistItem[];
  updatedAt?: string;
}

export type NetworkCategory = 'home' | 'work' | 'router' | 'fiber' | 'guest' | 'other';
export type WifiSecurityType = 'WPA2' | 'WPA3' | 'WPA_WPA2' | 'WEP' | 'nopass';

export interface VaultNetwork {
  id: string;
  ssid: string; // اسم الشبكة (إجباري)
  password: string; // كلمة السر (إجباري إلا في الشبكات المفتوحة)
  securityType?: WifiSecurityType; // نوع الحماية (WPA2, WPA3, WPA_WPA2, WEP, nopass)
  category?: NetworkCategory; // تصنيف الشبكة (اختياري / ملغي)
  notes?: string; // ملاحظات فرعية (اختياري / ملغي)
  isHidden?: boolean; // شبكة مخفية (لا تبث اسمها)
  enableIp: boolean; // تفعيل إعدادات الـ IP والراوتر
  ipAddress?: string; // IP الشبكة / الراوتر
  hasIpUsername?: boolean; // هل الراوتر يتطلب اسم مستخدم (افتراضي true)
  ipUsername?: string; // اسم المستخدم للـ IP
  ipPassword?: string; // كلمة السر للـ IP
  date?: string;
}

export interface AppState {
  pin: string | null;
  recoveryKey?: string | null;
  securityQuestion: string | null;
  securityAnswer: string | null;
  isProtectionEnabled?: boolean;
  isReadOnlyMode?: boolean;
  theme: 'dark' | 'light';
  remindersEnabled: boolean;
  people: Person[];
  vault: {
    phones: VaultPhone[];
    emails: VaultEmail[];
    apps: VaultApp[];
    websites: VaultWebsite[];
    cards: VaultCard[];
    notes: VaultNote[];
    networks: VaultNetwork[];
  };
  customDomains: string[];
}

export type MainTab = 'debts' | 'vault';
export type VaultTab = 'networks' | 'phones' | 'emails' | 'apps' | 'websites' | 'cards' | 'notes';
