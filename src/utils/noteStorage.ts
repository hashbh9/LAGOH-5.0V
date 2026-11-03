import { safeStorage } from './safeStorage';

export interface NoteCategoryItem {
  id: string;
  label: string;
  isDefault?: boolean;
}

export interface NoteColorItem {
  id: string;
  label: string;
  hex: string;
  isDefault?: boolean;
}

export const DEFAULT_NOTE_CATEGORIES: NoteCategoryItem[] = [
  { id: 'general', label: 'عام', isDefault: true },
  { id: 'finance', label: 'مالي', isDefault: true },
  { id: 'work', label: 'عمل', isDefault: true },
  { id: 'licenses', label: 'تراخيص وسيرفر', isDefault: true },
  { id: 'personal', label: 'شخصي وسري', isDefault: true },
  { id: 'documents', label: 'وثائق وهوية', isDefault: true },
];

export const DEFAULT_NOTE_COLORS: NoteColorItem[] = [
  { id: 'teal', label: 'زمردي', hex: '#0d9488', isDefault: true },
  { id: 'cyan', label: 'سماوي', hex: '#06b6d4', isDefault: true },
  { id: 'indigo', label: 'نيلي', hex: '#6366f1', isDefault: true },
  { id: 'purple', label: 'بنفسجي', hex: '#a855f7', isDefault: true },
  { id: 'amber', label: 'ذهبي', hex: '#f59e0b', isDefault: true },
  { id: 'rose', label: 'ياقوتي', hex: '#f43f5e', isDefault: true },
  { id: 'emerald', label: 'عشبي', hex: '#10b981', isDefault: true },
  { id: 'slate', label: 'كربوني', hex: '#64748b', isDefault: true },
];

const COLORS_KEY = 'lagoh_custom_note_colors';

export const getStoredNoteColors = (): NoteColorItem[] => {
  try {
    const raw = safeStorage.getItem(COLORS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_NOTE_COLORS;
};

export const saveStoredNoteColors = (colors: NoteColorItem[]): void => {
  try {
    safeStorage.setItem(COLORS_KEY, JSON.stringify(colors));
    window.dispatchEvent(new Event('vault-colors-updated'));
  } catch (e) {
    // ignore
  }
};
