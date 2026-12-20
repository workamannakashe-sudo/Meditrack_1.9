import {useCallback, useEffect, useRef, useState, type ChangeEvent} from 'react';
import {Camera, RefreshCw, Sparkles, Upload, X} from 'lucide-react';

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  mode: 'lab' | 'prescription';
  demoMode: boolean;
  onCaptureFile: (file: File) => void;
  onUseDemoSample: () => void;
}

export function CameraCaptureModal({
  open,
  onClose,
  title,
  mode,
  demoMode,
  onCaptureFile,
  onUseDemoSample,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (facing: 'environment' | 'user') => {
      stopStream();
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera preview is not available in this browser. Upload a photo or PDF below.',
        );
        return;
      }

      setStarting(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: {ideal: facing},
            width: {ideal: 1280},
            height: {ideal: 960},
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        setCameraError(
          'Could not access the camera. Check browser permission or upload a photo/PDF below.',
        );
      } finally {
        setStarting(false);
      }
    },
    [stopStream],
  );

  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }
    void startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [open, facingMode, startCamera, stopStream]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopStream();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, stopStream]);

  if (!open) return null;

  const handleClose = () => {
    stopStream();
    onClose();
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const filename =
          mode === 'lab'
            ? `lab-scan-${Date.now()}.jpg`
            : `prescription-scan-${Date.now()}.jpg`;
        const file = new File([blob], filename, {type: 'image/jpeg'});
        stopStream();
        onClose();
        onCaptureFile(file);
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopStream();
    onClose();
    onCaptureFile(file);
  };

  const acceptTypes =
    mode === 'lab' ? 'image/*,application/pdf,.pdf' : 'image/*';

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--mt-border)] bg-[var(--mt-surface)] shadow-2xl pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--mt-border)] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-[var(--mt-fg)]">{title}</h2>
            <p className="text-xs text-[var(--mt-fg-muted)]">
              {mode === 'lab'
                ? 'Align the lab report date and values inside the frame.'
                : 'Align a prescription, medicine strip, box, or bottle label inside the frame.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close camera"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--mt-border)] text-[var(--mt-fg)] hover:bg-[var(--mt-surface-muted)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--mt-border)] bg-slate-950 aspect-[4/3] flex items-center justify-center">
            {cameraError ? (
              <div className="p-6 text-center space-y-2">
                <Camera className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
                <p className="text-sm text-slate-200 leading-relaxed">{cameraError}</p>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="h-full w-full object-cover"
                />
                {/* Corner alignment guides */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-5 sm:inset-7"
                >
                  <div className="absolute left-0 top-0 h-6 w-6 rounded-tl-lg border-l-3 border-t-3 border-[#47E0C4]" />
                  <div className="absolute right-0 top-0 h-6 w-6 rounded-tr-lg border-r-3 border-t-3 border-[#47E0C4]" />
                  <div className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-lg border-b-3 border-l-3 border-[#47E0C4]" />
                  <div className="absolute bottom-0 right-0 h-6 w-6 rounded-br-lg border-b-3 border-r-3 border-[#47E0C4]" />
                </div>
                {starting && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-xs font-medium text-white">
                    Opening camera…
                  </div>
                )}
              </>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept={acceptTypes}
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {!cameraError ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 text-sm font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
                >
                  <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Flip</span>
                </button>

                <button
                  type="button"
                  disabled={starting}
                  onClick={handleCapture}
                  className="inline-flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#04686C] px-6 text-sm font-bold text-white shadow-sm hover:bg-[#034F52] disabled:opacity-60"
                >
                  <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Capture Photo</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="inline-flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#04686C] px-6 text-sm font-bold text-white shadow-sm hover:bg-[#034F52]"
              >
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Open Phone Camera</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-4 text-sm font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{mode === 'lab' ? 'Choose Photo / PDF' : 'Choose Photo'}</span>
            </button>
          </div>

          {demoMode && (
            <div className="rounded-xl border border-[#0D8E86]/30 bg-[#E5F3F3]/60 dark:bg-[#102F35]/60 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <p className="text-xs text-[var(--mt-fg)]">
                <strong>Demo Mode:</strong> Try instant offline sample extraction without using the camera.
              </p>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                  onUseDemoSample();
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0D8E86] px-4 text-xs font-bold text-white hover:bg-[#04686C]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Use Sample Scan</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
