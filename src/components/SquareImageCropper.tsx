import React, { useState, useRef, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCw, Check, X, Move, RefreshCw, Maximize2, Minimize2 } from 'lucide-react';
import { TooltipPopover } from './Popover';

interface SquareImageCropperProps {
  imageSrc: string;
  onApply: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

export const SquareImageCropper: React.FC<SquareImageCropperProps> = ({
  imageSrc,
  onApply,
  onCancel,
}) => {
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, startPanX: 0, startPanY: 0 });

  // Load image securely into HTMLImageElement
  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      setImageElement(img);
      setIsLoading(false);
    };

    img.onerror = () => {
      setHasError(true);
      setIsLoading(false);
    };

    img.src = imageSrc;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [imageSrc]);

  // Live Canvas Render: Preview canvas IS the output canvas (100% WYSIWYG)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageElement) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const CANVAS_SIZE = 256;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Subtle dark background so transparent PNGs/SVGs have high contrast
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Calculate base fit ratio
    const imgW = imageElement.naturalWidth || imageElement.width || 100;
    const imgH = imageElement.naturalHeight || imageElement.height || 100;

    const baseScale =
      fitMode === 'cover'
        ? Math.max(CANVAS_SIZE / imgW, CANVAS_SIZE / imgH)
        : Math.min(CANVAS_SIZE / imgW, CANVAS_SIZE / imgH);

    const drawW = imgW * baseScale * zoom;
    const drawH = imgH * baseScale * zoom;

    // Viewport display size is 192px (w-48), canvas internal is 256px
    const dragScale = CANVAS_SIZE / 192;

    ctx.save();
    // Translate to center + pan offset
    ctx.translate(CANVAS_SIZE / 2 + panX * dragScale, CANVAS_SIZE / 2 + panY * dragScale);
    // Rotate
    ctx.rotate((rotation * Math.PI) / 180);
    // Smooth image rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Draw centered
    ctx.drawImage(imageElement, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [imageElement, zoom, panX, panY, rotation, fitMode]);

  // Drag interaction handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startPanX: panX,
      startPanY: panY,
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPanX(dragStartRef.current.startPanX + dx);
    setPanY(dragStartRef.current.startPanY + dy);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleReset = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      onApply(imageSrc);
      return;
    }
    try {
      const croppedData = canvas.toDataURL('image/png');
      onApply(croppedData);
    } catch {
      onApply(imageSrc);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-3.5 rounded-2xl border border-blue-500/30 dark:border-blue-500/40 shadow-xl space-y-3">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-500 dark:text-blue-400 flex items-center justify-center">
            <Move className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">تعديل وقص الأيقونة للمقاس المربع 1:1</span>
        </div>
        <TooltipPopover content="إعادة ضبط الموضع والتكبير" placement="top">
          <button
            type="button"
            onClick={handleReset}
            className="text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            aria-label="إعادة ضبط الموضع والتكبير"
          >
            <RefreshCw className="w-3 h-3" />
            <span>إعادة ضبط</span>
          </button>
        </TooltipPopover>
      </div>

      {/* 1:1 Square Viewport (Real-time Canvas) */}
      <div className="relative flex flex-col items-center">
        <div className="w-48 h-48 aspect-square relative rounded-2xl overflow-hidden border-2 border-blue-500 bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
          {isLoading ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span>جاري تحميل الصورة...</span>
            </div>
          ) : hasError ? (
            <div className="text-xs text-rose-500 dark:text-rose-400 text-center p-2">
              <span>تعذر قراءة الصورة، يرجى اختيار صورة أخرى</span>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              width={256}
              height={256}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full object-contain cursor-grab active:cursor-grabbing select-none touch-none"
            />
          )}

          {/* 3x3 Grid Guidelines */}
          <div className="absolute inset-0 pointer-events-none border border-white/20 rounded-2xl grid grid-cols-3 grid-rows-3">
            <div className="border-r border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div className="border-r border-b border-white/15" />
            <div />
          </div>

          <div className="absolute top-2 left-2 bg-blue-600/80 text-[9px] font-mono px-1.5 py-0.5 rounded-md text-white font-bold pointer-events-none">
            1:1 مربع
          </div>
        </div>

        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-1">
          <Move className="w-3 h-3 text-blue-500 dark:text-blue-400" />
          <span>اسحب الصورة لتحريكها وتوسيط الشعار بدقة</span>
        </p>
      </div>

      {/* Controls: Zoom, Fit Mode, and Rotation */}
      <div className="space-y-2 bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
        {/* Zoom Slider */}
        <div className="flex items-center gap-2">
          <ZoomOut className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="w-full accent-blue-500 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
          />
          <ZoomIn className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 w-8 text-left shrink-0">
            {zoom.toFixed(1)}x
          </span>
        </div>

        {/* Fit mode & Rotate Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setFitMode((prev) => (prev === 'contain' ? 'cover' : 'contain'))}
            className="flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-transparent py-1.5 px-2 rounded-lg text-xs transition-colors cursor-pointer"
          >
            {fitMode === 'contain' ? (
              <>
                <Maximize2 className="w-3 h-3 text-blue-500 dark:text-blue-400" />
                <span>ملء المربع</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                <span>احتواء الشعار</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRotate}
            className="flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-transparent py-1.5 px-2 rounded-lg text-xs transition-colors cursor-pointer"
          >
            <RotateCw className="w-3 h-3 text-blue-500 dark:text-blue-400" />
            <span>تدوير ({rotation}°)</span>
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isLoading || hasError}
          className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border border-blue-400 transition-all"
        >
          <Check className="w-4 h-4" />
          <span>اعتماد المقاس المربع</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-transparent rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
          <span>إلغاء</span>
        </button>
      </div>
    </div>
  );
};
