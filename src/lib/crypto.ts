import { safeStorage } from '../utils/safeStorage';

// Web Crypto API utility for local offline encryption

const PBKDF2_ITERATIONS = 100000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function getPasswordKey(password: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
}

export async function deriveKey(passwordKey: CryptoKey, salt: Uint8Array): Promise<CryptoKey> {
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface EncryptedData {
  ciphertext: string;
  salt: string;
  iv: string;
}

export async function encryptDataWithKey(data: any, aesKey: CryptoKey, salt: Uint8Array): Promise<EncryptedData> {
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  
  const enc = new TextEncoder();
  const encodedData = enc.encode(JSON.stringify(data));
  
  const encryptedContent = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    aesKey,
    encodedData
  );
  
  return {
    ciphertext: bufferToBase64(encryptedContent),
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
  };
}

export async function encryptData(data: any, pin: string): Promise<EncryptedData> {
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const passwordKey = await getPasswordKey(pin);
  const aesKey = await deriveKey(passwordKey, salt);
  return encryptDataWithKey(data, aesKey, salt);
}

export async function decryptDataWithKey(encrypted: EncryptedData, aesKey: CryptoKey): Promise<any> {
  const iv = new Uint8Array(base64ToBuffer(encrypted.iv));
  const ciphertext = base64ToBuffer(encrypted.ciphertext);
  
  const decryptedContent = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    aesKey,
    ciphertext
  );
  
  const dec = new TextDecoder();
  const jsonStr = dec.decode(decryptedContent);
  return JSON.parse(jsonStr);
}

export async function decryptData(encrypted: EncryptedData, pin: string): Promise<{ data: any; aesKey: CryptoKey; salt: Uint8Array }> {
  try {
    const salt = new Uint8Array(base64ToBuffer(encrypted.salt));
    const passwordKey = await getPasswordKey(pin);
    const aesKey = await deriveKey(passwordKey, salt);
    
    const data = await decryptDataWithKey(encrypted, aesKey);
    return { data, aesKey, salt };
  } catch (error) {
    throw new Error('Invalid PIN or corrupted data');
  }
}

/**
 * Generate a cryptographically secure 16-character emergency recovery key
 * formatted as XXXX-XXXX-XXXX-XXXX, omitting ambiguous characters (0, O, 1, I).
 */
export function generateRecoveryKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // بدون حروف مشتبهة مثل 0, O, 1, I
  const array = new Uint8Array(16);
  window.crypto.getRandomValues(array);
  const key = Array.from(array, (byte) => chars[byte % chars.length]).join('');
  return key.match(/.{1,4}/g)?.join('-') || key; // صيغة: XXXX-XXXX-XXXX-XXXX
}

/**
 * Normalize recovery key by stripping dashes/spaces and converting to uppercase
 */
export function normalizeRecoveryKey(key: string): string {
  return key.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

export const CRYPTO_RECOVERY_STORAGE_KEY = 'lagoh_app_recovery_v1';

export async function encryptDataWithRecoveryKey(data: any, recoveryKey: string): Promise<EncryptedData> {
  const cleanKey = normalizeRecoveryKey(recoveryKey);
  return encryptData(data, cleanKey);
}

export async function decryptDataWithRecoveryKey(
  encrypted: EncryptedData,
  recoveryKey: string
): Promise<{ data: any; aesKey: CryptoKey; salt: Uint8Array }> {
  const cleanKey = normalizeRecoveryKey(recoveryKey);
  return decryptData(encrypted, cleanKey);
}

export const CRYPTO_RECOVERY_HASH_KEY = 'lagoh_recovery_hash_v1';
export const CRYPTO_RECOVERY_VERIFY_KEY = 'lagoh_recovery_verify_v1';

export async function hashRecoveryKey(key: string): Promise<string> {
  const clean = normalizeRecoveryKey(key);
  const enc = new TextEncoder();
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', enc.encode(clean));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyRecoveryKey(
  recoveryKey: string
): Promise<{ valid: boolean; data?: any }> {
  try {
    const cleanKey = normalizeRecoveryKey(recoveryKey);
    if (cleanKey.length !== 16) {
      return { valid: false };
    }

    // Check 1: Decrypt recovery payload blob
    const recoveryBlob = safeStorage.getItem(CRYPTO_RECOVERY_STORAGE_KEY) || safeStorage.getItem('lagoh_recovery_blob');
    if (recoveryBlob) {
      try {
        const parsed = JSON.parse(recoveryBlob);
        const res = await decryptDataWithRecoveryKey(parsed, cleanKey);
        if (res && res.data) {
          return { valid: true, data: res.data };
        }
      } catch {
        // Wrong recovery key
      }
    }

    // Check 2: Try verification token if present
    const verifyBlob = safeStorage.getItem(CRYPTO_RECOVERY_VERIFY_KEY);
    if (verifyBlob) {
      try {
        const parsed = JSON.parse(verifyBlob);
        const res = await decryptDataWithRecoveryKey(parsed, cleanKey);
        if (res && res.data) {
          return { valid: true };
        }
      } catch {}
    }

    // Check 3: Check against stored SHA-256 hash
    const storedHash = safeStorage.getItem(CRYPTO_RECOVERY_HASH_KEY) || safeStorage.getItem('lagoh_recovery_hash');
    if (storedHash) {
      const calculatedHash = await hashRecoveryKey(cleanKey);
      if (calculatedHash === storedHash) {
        return { valid: true };
      }
    }

    // Check 4: Check if plaintext key matches
    const storedPlain = safeStorage.getItem('lagoh_recovery_clean');
    if (storedPlain && storedPlain === cleanKey) {
      return { valid: true };
    }

    return { valid: false };
  } catch {
    return { valid: false };
  }
}


