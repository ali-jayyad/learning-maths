import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { CustomStickerItem, ThemeId, THEMES } from '../game/catalog';
import {
  loadImageFile,
  preloadSelfieSegmenter,
  renderStyledStickerDataUrl,
  SegmentedPersonData,
  segmentPersonFromSource,
  SelfieStickerStyle,
} from '../utils/selfieCutout';

interface SelfieStickerModalProps {
  kidName: string;
  theme: ThemeId;
  onClose: () => void;
  onSaveSticker: (sticker: CustomStickerItem) => void;
}

const STYLE_OPTIONS: Array<{
  id: SelfieStickerStyle;
  label: string;
  hint: string;
}> = [
  { id: 'storybook', label: 'Storybook', hint: 'Matches app stickers' },
  { id: 'classic', label: 'Bright Photo', hint: 'Clean crisp cutout' },
  { id: 'sparkle', label: 'Sparkle Pop', hint: 'Glowing star border' },
];

export function SelfieStickerModal({
  kidName,
  theme,
  onClose,
  onSaveSticker,
}: SelfieStickerModalProps) {
  const activeTheme = THEMES[theme];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [segmented, setSegmented] = useState<SegmentedPersonData | null>(null);
  const [style, setStyle] = useState<SelfieStickerStyle>('storybook');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [stickerName, setStickerName] = useState(`${kidName}!`.slice(0, 18));

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    void preloadSelfieSegmenter();
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (!segmented) {
      setPreviewUrl(null);
      return;
    }
    try {
      const url = renderStyledStickerDataUrl(segmented, style, 320);
      setPreviewUrl(url);
    } catch {
      setErrorMsg('Could not style sticker preview. Please try another photo.');
    }
  }, [segmented, style]);

  const startCamera = async () => {
    if (cameraStarting) return;
    setErrorMsg(null);
    setSegmented(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setErrorMsg(
        'Camera is not available on this browser. Tap "Pick a Photo" instead!'
      );
      return;
    }

    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 40);
    } catch {
      setErrorMsg(
        'Could not open camera permission. You can also tap "Pick a Photo"!'
      );
      stopCamera();
    } finally {
      setCameraStarting(false);
    }
  };

  const processSource = async (
    source: HTMLImageElement | HTMLVideoElement,
    mirror: boolean
  ) => {
    setProcessing(true);
    setErrorMsg(null);
    try {
      const data = await segmentPersonFromSource(source, mirror);
      stopCamera();
      setSegmented(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'NO_PERSON_DETECTED') {
        setErrorMsg(
          'Could not find a person clearly! Step into bright light or choose a photo showing a face/person.'
        );
      } else {
        setErrorMsg(
          'Could not cut out the sticker from that photo. Please try another shot!'
        );
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;
    void processSource(video, true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    stopCamera();
    try {
      const img = await loadImageFile(file);
      await processSource(img, false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not open that image file.'
      );
    }
  };

  const handleSave = () => {
    if (!previewUrl) return;
    const sticker: CustomStickerItem = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: stickerName.trim() || `${kidName}!`.slice(0, 18),
      dataUrl: previewUrl,
      createdAt: Date.now(),
    };
    stopCamera();
    onSaveSticker(sticker);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E1E12]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Selfie Sticker Maker"
      data-testid="selfie-sticker-modal"
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[32px] bg-[#FFFDF8] border-4 border-white shadow-2xl p-5 sm:p-6">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close Selfie Sticker Maker"
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#F5EFE6] text-[#5C442E] flex items-center justify-center hover:bg-[#EAE0D0] cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={2.8} />
        </button>

        <div className="pr-10 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] font-display font-bold text-xs mb-2">
            <Wand2 className="w-3.5 h-3.5" />
            <span>Magic Background Cutout</span>
          </div>
          <h2 className="font-display font-bold text-2xl text-[#3A2514]">
            Make Your Own Selfie Sticker!
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#6B5038] mt-0.5">
            Snap a selfie or pick a photo—we find just you, remove the background, and turn it into a sticker!
          </p>
        </div>

        {/* Photo Source Choices */}
        {!segmented && !cameraActive && !processing && (
          <div className="rounded-3xl bg-[#FAF6EE] border-2 border-dashed border-[#D8BE99] p-6 text-center">
            <div
              className="w-20 h-20 rounded-full mx-auto mb-3 flex items-center justify-center border-4 border-white shadow-md"
              style={{ backgroundColor: activeTheme.softBg }}
            >
              <Camera
                className="w-10 h-10"
                style={{ color: activeTheme.accentHex }}
                strokeWidth={2.3}
              />
            </div>
            <p className="font-display font-bold text-lg text-[#3A2514] mb-1">
              Ready for your sticker smile?
            </p>
            <p className="text-xs font-bold text-[#7A5B3E] mb-5">
              Works offline right on your device—photos never leave your screen.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraStarting}
                style={{
                  backgroundColor: activeTheme.accentHex,
                  boxShadow: `0 5px 0 ${activeTheme.accentDarkHex}`,
                }}
                className="toy-btn flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-display font-bold text-base cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-5 h-5" />
                <span>{cameraStarting ? 'Opening Camera…' : 'Open Camera'}</span>
              </button>

              <label
                className="toy-btn flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-[#3A2514] border-2 border-[#D8BE99] shadow-[0_4px_0_#D8BE99] font-display font-bold text-base cursor-pointer"
              >
                <ImagePlus className="w-5 h-5 text-[#F97316]" />
                <span>Pick a Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                  data-testid="selfie-upload-input"
                />
              </label>
            </div>
          </div>
        )}

        {/* Live Camera View */}
        {cameraActive && !segmented && (
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-full max-w-[340px] aspect-square rounded-3xl overflow-hidden border-4 border-white shadow-lg bg-[#1F2937]">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover -scale-x-100"
              />
              <div
                className="pointer-events-none absolute inset-4 rounded-full border-3 border-dashed border-white/75"
                aria-hidden="true"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCaptureFrame}
                disabled={processing}
                style={{
                  backgroundColor: activeTheme.accentHex,
                  boxShadow: `0 5px 0 ${activeTheme.accentDarkHex}`,
                }}
                className="toy-btn flex items-center gap-2 px-6 py-3 rounded-2xl text-white font-display font-bold text-base cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                <span>Snap Selfie!</span>
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-3 rounded-2xl bg-[#F5EFE6] text-[#5C442E] font-display font-bold text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Processing Spinner */}
        {processing && (
          <div className="rounded-3xl bg-[#FAF6EE] border-2 border-[#E9DFC9] p-8 flex flex-col items-center text-center">
            <Loader2
              className="w-12 h-12 animate-spin mb-3"
              style={{ color: activeTheme.accentHex }}
            />
            <p className="font-display font-bold text-lg text-[#3A2514]">
              Cutting out just you…
            </p>
            <p className="text-xs font-bold text-[#6B5038] mt-1">
              Removing background &amp; adding crisp white sticker edge
            </p>
          </div>
        )}

        {/* Cutout Sticker Preview & Style Picker */}
        {segmented && previewUrl && !processing && (
          <div className="space-y-4">
            {/* Transparent checkerboard backdrop proving no background */}
            <div
              className="rounded-3xl border-2 border-[#E9DFC9] p-5 flex flex-col items-center justify-center"
              style={{
                backgroundColor: '#FAF6EE',
                backgroundImage:
                  'linear-gradient(45deg, #EFE7D8 25%, transparent 25%), linear-gradient(-45deg, #EFE7D8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #EFE7D8 75%), linear-gradient(-45deg, transparent 75%, #EFE7D8 75%)',
                backgroundSize: '24px 24px',
                backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0px',
              }}
            >
              <img
                src={previewUrl}
                alt="Your custom sticker preview with background removed"
                data-testid="selfie-sticker-preview"
                className="w-44 h-44 sm:w-52 sm:h-52 object-contain drop-shadow-md anim-pop-in"
              />
              <span className="mt-2 px-3 py-0.5 rounded-full bg-white/95 text-[11px] font-display font-bold text-[#15803D] shadow-xs">
                Background removed · Ready to stick!
              </span>
            </div>

            {/* Style Selector */}
            <div>
              <div className="text-xs font-bold text-[#6B5038] mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Sticker Style:</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {STYLE_OPTIONS.map((opt) => {
                  const selected = style === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStyle(opt.id)}
                      className={`rounded-2xl p-2.5 border-2 text-center cursor-pointer transition-all ${
                        selected
                          ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#78350F]'
                          : 'bg-[#FAF6EE] border-[#E9DFC9] text-[#5C442E]'
                      }`}
                    >
                      <div className="font-display font-bold text-sm">
                        {opt.label}
                      </div>
                      <div className="text-[11px] font-bold opacity-80">
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sticker Label */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="selfie-sticker-name"
                className="text-xs font-bold text-[#6B5038] shrink-0"
              >
                Sticker Label:
              </label>
              <input
                id="selfie-sticker-name"
                type="text"
                maxLength={18}
                value={stickerName}
                onChange={(e) => setStickerName(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-white border-2 border-[#D8BE99] font-display font-bold text-sm text-[#3A2514]"
                placeholder="My Selfie!"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSegmented(null);
                    setErrorMsg(null);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#F5EFE6] text-[#5C442E] font-display font-bold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Try Another</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSave}
                data-testid="save-selfie-sticker-btn"
                style={{
                  backgroundColor: '#16A34A',
                  boxShadow: '0 4px 0 #15803D',
                }}
                className="toy-btn flex items-center gap-2 px-5 py-2.5 rounded-2xl text-white font-display font-bold text-base cursor-pointer"
              >
                <Check className="w-5 h-5" strokeWidth={2.8} />
                <span>Add to Sticker Book!</span>
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-2xl bg-[#FFF1F2] border-2 border-[#FDA4AF] px-4 py-3 text-xs sm:text-sm font-bold text-[#9F1239]"
          >
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  );
}
