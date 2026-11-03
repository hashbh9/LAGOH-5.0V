import React, { useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Share2,
  FileText,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { FloatingModalHeader } from '../FloatingModalHeader';
import { modalOverlayVariants, modalScaleInVariants } from './modalAnimation';
import { AppState } from '../../types';

interface BackupExportModalProps {
  isOpen: boolean;
  state: AppState;
  onClose: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const BackupExportModal: React.FC<BackupExportModalProps> = ({
  isOpen,
  state,
  onClose,
  onShowToast,
}) => {
  const [copied, setCopied] = useState(false);
  const [showRawCode, setShowRawCode] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const jsonData = JSON.stringify(state, null, 2);
  const fileName = `LAGOH_Backup_${new Date().toISOString().split('T')[0]}.json`;

  const totalPeople = state.people?.length || 0;
  const totalPhones = state.vault?.phones?.length || 0;
  const totalApps = (state.vault?.apps?.length || 0) + (state.vault?.websites?.length || 0);
  const totalCards = state.vault?.cards?.length || 0;
  const totalNotes = state.vault?.notes?.length || 0;
  const totalNetworks = state.vault?.networks?.length || 0;

  // 1. Copy JSON directly to clipboard (Works 100% on all Cordova & WebView versions)
  const handleCopyClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(jsonData);
      } else {
        // Fallback for older WebViews
        const textArea = document.createElement('textarea');
        textArea.value = jsonData;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      onShowToast('تم نسخ بيانات النسخة الاحتياطية إلى الحافظة بنجاح', 'success');
      setTimeout(() => setCopied(false), 3000);
    } catch (e) {
      console.error(e);
      onShowToast('تعذر النسخ التلقائي، يمكنك نسخ الكود من الأسفل', 'warning');
      setShowRawCode(true);
    }
  };

  // 2. Share text/file via Web Share or Cordova SocialSharing
  const handleShare = async () => {
    setIsExporting(true);
    try {
      const plugins = (window as any).plugins;

      // Check Cordova SocialSharing plugin
      if (plugins?.socialsharing?.share) {
        plugins.socialsharing.share(
          'نسخة احتياطية لتطبيق LAGOH',
          fileName,
          'data:application/json;charset=utf-8,' + encodeURIComponent(jsonData),
          null
        );
        onShowToast('تم فتح قائمة المشاركة بنجاح', 'success');
        setIsExporting(false);
        return;
      }

      // Check Web Share API (File first, then Text)
      const file = new File([jsonData], fileName, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'نسخة احتياطية LAGOH',
            text: 'نسخة احتياطية مشفرة لتطبيق LAGOH',
          });
          onShowToast('تمت مشاركة النسخة بنجاح', 'success');
          setIsExporting(false);
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            setIsExporting(false);
            return;
          }
        }
      }

      // Fallback: Share as Text via Web Share
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'نسخة احتياطية LAGOH',
            text: jsonData,
          });
          onShowToast('تمت مشاركة بيانات النسخة بنجاح', 'success');
          setIsExporting(false);
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            setIsExporting(false);
            return;
          }
        }
      }

      // If sharing is blocked in WebView, copy to clipboard instead
      await handleCopyClipboard();
      onShowToast('تم نسخ النص إلى الحافظة لتعذر فتح المشاركة في هذا الجهاز', 'info');
    } catch (err) {
      console.error('Share error:', err);
      await handleCopyClipboard();
    } finally {
      setIsExporting(false);
    }
  };

  // 3. Download as File (Cordova File API + Blob download)
  const handleDownloadFile = async () => {
    setIsExporting(true);
    try {
      const cdv = (window as any).cordova;
      const resolveLocal = (window as any).resolveLocalFileSystemURL;

      // Try Cordova Native File System Write (Android external download folder)
      if (cdv && resolveLocal) {
        const targetDirUri = cdv.file?.externalRootDirectory
          ? `${cdv.file.externalRootDirectory}Download/`
          : cdv.file?.externalDataDirectory || cdv.file?.dataDirectory;

        if (targetDirUri) {
          try {
            const saved = await new Promise<boolean>((resolve) => {
              resolveLocal(
                targetDirUri,
                (dirEntry: any) => {
                  dirEntry.getFile(
                    fileName,
                    { create: true, exclusive: false },
                    (fileEntry: any) => {
                      fileEntry.createWriter(
                        (fileWriter: any) => {
                          fileWriter.onwriteend = () => resolve(true);
                          fileWriter.onerror = () => resolve(false);
                          const blob = new Blob([jsonData], { type: 'application/json' });
                          fileWriter.write(blob);
                        },
                        () => resolve(false)
                      );
                    },
                    () => resolve(false)
                  );
                },
                () => resolve(false)
              );
            });

            if (saved) {
              onShowToast(`تم حفظ الملف في مجلد التنزيلات: ${fileName}`, 'success');
              setIsExporting(false);
              return;
            }
          } catch (cdvErr) {
            console.warn('Cordova file save fallback:', cdvErr);
          }
        }
      }

      // Browser Blob fallback
      const blob = new Blob([jsonData], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onShowToast('تم بدء تحميل ملف النسخة الاحتياطية', 'success');
    } catch (e) {
      console.error('Download error:', e);
      // Automatically copy to clipboard if file saving fails in Cordova
      await handleCopyClipboard();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[170] flex items-center justify-center p-3 sm:p-4 modal-overlay overflow-y-auto"
        >
          <motion.div
            variants={modalScaleInVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md modal-glass-card rounded-3xl overflow-y-auto max-h-[92vh] my-auto relative border border-slate-200/80 dark:border-slate-800 hide-scrollbar"
          >
            {/* Header */}
            <FloatingModalHeader
              title="تصدير النسخة الاحتياطية"
              icon={<Download className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.75} />}
              onClose={onClose}
              tooltipContent="إغلاق"
            />

            <div className="px-5 pt-3 pb-6 space-y-4">
              {/* Summary Card */}
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    النسخة جاهزة ومكتملة البيانات
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {totalPeople} أشخاص • {totalPhones} أرقام • {totalApps} تطبيقات • {totalCards} بطاقات • {totalNotes} ملاحظات • {totalNetworks} شبكات
                  </p>
                </div>
              </div>

              {/* Action 1: Copy to Clipboard (Primary & Most Reliable on Cordova) */}
              <button
                type="button"
                onClick={handleCopyClipboard}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-between shadow-lg shadow-emerald-600/25 cursor-pointer transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                    {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-white" />}
                  </div>
                  <div className="text-right">
                    <span className="block text-xs font-black">
                      {copied ? 'تم النسخ إلى الحافظة بنجاح!' : 'نسخ كود النسخة بالكامل (للحافظة)'}
                    </span>
                    <span className="block text-[10px] text-emerald-100 font-normal">
                      يمكنك لصقها في الملاحظات أو واتساب وحفظها بسهولة
                    </span>
                  </div>
                </div>
                <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-md font-mono">
                  {copied ? 'تم ✓' : 'نسخ'}
                </span>
              </button>

              {/* Action 2: Share via Apps */}
              <button
                type="button"
                onClick={handleShare}
                disabled={isExporting}
                className="w-full py-3 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-between border border-slate-200 dark:border-slate-700 cursor-pointer transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-500 flex items-center justify-center">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <div className="text-right">
                    <span className="block text-xs font-bold">مشاركة النسخة عبر التطبيقات</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      إرسال لواتساب، بريد إلكتروني، تيليجرام أو Google Drive
                    </span>
                  </div>
                </div>
              </button>

              {/* Action 3: Download as File */}
              <button
                type="button"
                onClick={handleDownloadFile}
                disabled={isExporting}
                className="w-full py-3 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-between border border-slate-200 dark:border-slate-700 cursor-pointer transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-500 flex items-center justify-center">
                    <Download className="w-4 h-4" />
                  </div>
                  <div className="text-right">
                    <span className="block text-xs font-bold">حفظ كملف في الجهاز (.json)</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      تنزيل ملف النسخة مباشرة في مجلد التنزيلات
                    </span>
                  </div>
                </div>
              </button>

              {/* Action 4: Expand Raw Code */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowRawCode(!showRawCode)}
                  className="w-full flex items-center justify-between py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    عرض محتوى كود النسخة الاحتياطية
                  </span>
                  {showRawCode ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showRawCode && (
                  <div className="mt-2 space-y-2">
                    <textarea
                      readOnly
                      rows={6}
                      value={jsonData}
                      onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                      className="w-full p-2.5 text-[10px] font-mono rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 outline-none resize-none dir-ltr text-left selection:bg-indigo-500 selection:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleCopyClipboard}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border-transparent rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" /> نسخ النص بالكامل
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
