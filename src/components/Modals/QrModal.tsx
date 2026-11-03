import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Wifi,
  Key,
  Globe,
  Download,
  EyeOff,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'qrcode';
import { VaultNetwork } from '../../types';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { TooltipPopover } from '../Popover';
import { AnimatedCopyIcon } from '../AnimatedCopyIcon';

interface QrModalProps {
  isOpen: boolean;
  network: VaultNetwork | null;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const QrModal: React.FC<QrModalProps> = ({ isOpen, network, onClose, onShowToast }) => {
  const [copiedField, setCopiedField] = useState<'ssid' | 'pass' | 'ip' | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);

  useEffect(() => {
    if (network && isOpen) {
      // Standard Wi-Fi QR format with Hidden flag
      const wifiString = `WIFI:S:${network.ssid};T:WPA;P:${network.password};H:${network.isHidden ? 'true' : 'false'};;`;
      QRCode.toDataURL(wifiString, {
        margin: 2,
        width: 300,
        errorCorrectionLevel: 'M',
        color: { dark: '#020617', light: '#ffffff' },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('Failed to generate offline QR code:', err));
    }
  }, [network, isOpen]);

  if (!network) return null;

  const ipVal = network.ipAddress || (network.enableIp ? '192.168.1.1' : '');

  const handleCopy = (text: string, label: string, field: 'ssid' | 'pass' | 'ip') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    onShowToast(`تم نسخ ${label} (${text})`);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 2000);
  };

  // حفظ الكود كصورة للجهاز
  const handleDownloadQrImage = async () => {
    if (!network || !qrDataUrl) return;
    setIsDownloadingImage(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 0, 760);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 600, 760);

      // Cyan top accent line
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(0, 0, 600, 6);

      // Outer border
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 560, 720);

      // Title
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('بطاقة اتصال Wi-Fi سريعة', 300, 65);

      // Network Name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
      ctx.fillText(network.ssid, 300, 105);

      if (network.isHidden) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
        ctx.fillText('(شبكة مخفية - Hidden Network)', 300, 130);
      }

      // Load and draw QR code
      const qrImg = new Image();
      qrImg.crossOrigin = 'anonymous';
      qrImg.src = qrDataUrl;
      await new Promise((resolve, reject) => {
        qrImg.onload = resolve;
        qrImg.onerror = reject;
      });

      const qrSize = 300;
      const qrX = (600 - qrSize) / 2;
      const qrY = network.isHidden ? 155 : 145;

      // Clean white rounded box
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 20);
      ctx.fill();

      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // Password section
      const passY = qrY + qrSize + 55;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px system-ui, -apple-system, sans-serif';
      ctx.fillText('كلمة مرور الشبكة:', 300, passY);

      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(network.password, 300, passY + 34);

      // Footer note
      ctx.fillStyle = '#64748b';
      ctx.font = '13px system-ui, -apple-system, sans-serif';
      ctx.fillText('امسح الرمز بكاميرا الهاتف للاتصال التلقائي بالشبكة', 300, passY + 75);

      const link = document.createElement('a');
      link.download = `WiFi_${network.ssid.replace(/[^\w\d-_]/g, '_')}_QR.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onShowToast('تم حفظ صورة رمز QR بنجاح في جهازك');
    } catch {
      const link = document.createElement('a');
      link.download = `WiFi_${network.ssid.replace(/[^\w\d-_]/g, '_')}_QR.png`;
      link.href = qrDataUrl;
      link.click();
      onShowToast('تم حفظ صورة رمز QR في جهازك');
    } finally {
      setIsDownloadingImage(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && network && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[160] flex items-center justify-center p-3 sm:p-4 modal-overlay"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-sm modal-glass-card relative my-auto max-h-[92vh] overflow-y-auto hide-scrollbar shadow-2xl"
          >
            {/* Top Header Bar */}
            <FloatingModalHeader
              title="رمز QR للشبكة"
              subtitle="امسح الكود بكاميرا الهاتف للاتصال"
              icon={<QrCode className="w-6 h-6 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق نافذة QR"
            />

            {/* Scrollable Body */}
            <div className="px-5 pb-5 pt-1 space-y-3 text-center">
              {/* QR Image Box */}
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22, ease: 'easeInOut', delay: 0.05 }}
                className="qr-solid-box bg-white p-3 rounded-2xl w-44 h-44 mx-auto flex items-center justify-center shadow-lg border-4 border-slate-200/80 dark:border-slate-800 relative group"
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Wi-Fi QR Code" className="w-full h-full object-contain" />
                ) : (
                  <div className="text-slate-400 text-xs">جاري توليد الكود...</div>
                )}
              </motion.div>

              {/* Perfectly Unified Click-to-Copy Data Fields Grid with Smooth Spring Checkmark Zoom Animation */}
              <div className="grid grid-cols-1 gap-2.5 text-right dir-rtl">
                {/* 1. Network Name (SSID) Field */}
                <TooltipPopover content="انقر لنسخ اسم الشبكة" placement="top">
                  <button
                    type="button"
                    onClick={() => handleCopy(network.ssid, 'اسم الشبكة', 'ssid')}
                    className="w-full h-13 px-3.5 flex items-center justify-between rounded-2xl bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/80 dark:hover:bg-slate-800/90 border border-slate-200/90 dark:border-slate-800/90 transition-all duration-200 active:scale-[0.98] cursor-pointer group shadow-sm select-none"
                  >
                    {/* Left/Start: Icon + Label */}
                    <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                      <Wifi className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0" strokeWidth={1.75} />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        اسم الشبكة
                      </span>
                    </div>

                    {/* Right/End: Value + Animated Copy Status */}
                    <div className="flex items-center gap-2 min-w-0 max-w-[58%] justify-end">
                      <span className="font-mono font-bold text-xs sm:text-[13px] text-cyan-600 dark:text-cyan-300 dir-ltr truncate">
                        {network.ssid}
                      </span>
                      {network.isHidden && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 flex items-center gap-0.5 shrink-0">
                          <EyeOff className="w-2.5 h-2.5" /> مخفية
                        </span>
                      )}
                      <AnimatedCopyIcon
                        isCopied={copiedField === 'ssid'}
                        size={15}
                        className="w-5 h-5 flex items-center justify-center shrink-0"
                        copyIconClassName="text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400"
                        checkIconClassName="text-emerald-500"
                      />
                    </div>
                  </button>
                </TooltipPopover>

                {/* 2. Password Field */}
                <TooltipPopover content="انقر لنسخ كلمة المرور" placement="top">
                  <button
                    type="button"
                    onClick={() => handleCopy(network.password, 'كلمة المرور', 'pass')}
                    className="w-full h-13 px-3.5 flex items-center justify-between rounded-2xl bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/80 dark:hover:bg-slate-800/90 border border-slate-200/90 dark:border-slate-800/90 transition-all duration-200 active:scale-[0.98] cursor-pointer group shadow-sm select-none"
                  >
                    {/* Left/Start: Icon + Label */}
                    <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                      <Key className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={1.75} />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        كلمة السر
                      </span>
                    </div>

                    {/* Right/End: Value + Animated Copy Status */}
                    <div className="flex items-center gap-2 min-w-0 max-w-[58%] justify-end">
                      <span className="font-mono font-bold text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 dir-ltr truncate">
                        {network.password}
                      </span>
                      <AnimatedCopyIcon
                        isCopied={copiedField === 'pass'}
                        size={15}
                        className="w-5 h-5 flex items-center justify-center shrink-0"
                        copyIconClassName="text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400"
                        checkIconClassName="text-emerald-500"
                      />
                    </div>
                  </button>
                </TooltipPopover>

                {/* 3. IP Address Field */}
                <TooltipPopover content="انقر لنسخ عنوان IP" placement="top">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(ipVal || '192.168.1.1', 'عنوان IP للراوتر', 'ip')
                    }
                    className="w-full h-13 px-3.5 flex items-center justify-between rounded-2xl bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/80 dark:hover:bg-slate-800/90 border border-slate-200/90 dark:border-slate-800/90 transition-all duration-200 active:scale-[0.98] cursor-pointer group shadow-sm select-none"
                  >
                    {/* Left/Start: Icon + Label */}
                    <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                      <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Globe className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        عنوان IP
                      </span>
                    </div>

                    {/* Right/End: Value + Animated Copy Status */}
                    <div className="flex items-center gap-2 min-w-0 max-w-[58%] justify-end">
                      <span className="font-mono font-bold text-xs sm:text-[13px] text-indigo-600 dark:text-indigo-300 dir-ltr truncate">
                        {ipVal || '192.168.1.1'}
                      </span>
                      <AnimatedCopyIcon
                        isCopied={copiedField === 'ip'}
                        size={14}
                        className="w-6 h-6 rounded-lg bg-slate-200/50 dark:bg-slate-800/60 flex items-center justify-center shrink-0 group-hover:bg-indigo-500/10 transition-colors"
                        copyIconClassName="text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                        checkIconClassName="text-emerald-500"
                      />
                    </div>
                  </button>
                </TooltipPopover>
              </div>

              {/* Single Clean Action: Download QR Image */}
              <div className="pt-1">
                <motion.button
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={handleDownloadQrImage}
                  disabled={isDownloadingImage || !qrDataUrl}
                  className="w-full h-12 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:brightness-110 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 cursor-pointer select-none transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>حفظ رمز QR كصورة في الجهاز</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
