import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Minus,
  Plus,
  RotateCcw,
  Shirt,
  Trash2,
  UserRound,
} from 'lucide-react';
import { GARMENT_CATEGORIES, type Garment, type GarmentCategory } from '../types';

interface PieceTransform {
  x: number; // percentage offset from center
  y: number; // percentage top position (0–100)
  scale: number; // 0.6 – 1.5
}

interface AvatarTryOnViewProps {
  title: string;
  garments: Garment[];
  onOpenSwap?: (garmentId: string) => void;
}

const STORAGE_KEY = 'stylespin_local_avatar_photo_v1';

const DEFAULT_SLOT: Record<GarmentCategory, PieceTransform> = {
  accessories: { x: 26, y: 14, scale: 0.72 },
  tops: { x: 0, y: 20, scale: 1.0 },
  ethnic: { x: 0, y: 22, scale: 1.05 },
  dresses: { x: 0, y: 22, scale: 1.15 },
  outerwear: { x: 10, y: 20, scale: 1.02 },
  bottoms: { x: 0, y: 50, scale: 1.02 },
  shoes: { x: 0, y: 78, scale: 0.78 },
};

const BACKDROP_SWATCHES = [
  { id: 'studio', label: 'Warm studio', bg: '#f4f3ef' },
  { id: 'linen', label: 'Soft linen', bg: '#efeae1' },
  { id: 'mist', label: 'Cool mist', bg: '#edf0f4' },
  { id: 'blush', label: 'Pale clay', bg: '#f5ece9' },
];

export function AvatarTryOnView({
  title,
  garments,
  onOpenSwap,
}: AvatarTryOnViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [backdrop, setBackdrop] = useState(BACKDROP_SWATCHES[0].bg);
  const [blendCutout, setBlendCutout] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(garments[0]?.id ?? null);
  const [transforms, setTransforms] = useState<Record<string, PieceTransform>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setAvatarUrl(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (selectedId && garments.some((g) => g.id === selectedId)) return;
    setSelectedId(garments[0]?.id ?? null);
  }, [garments, selectedId]);

  const getTransform = (g: Garment): PieceTransform =>
    transforms[g.id] ?? DEFAULT_SLOT[g.category] ?? { x: 0, y: 30, scale: 1 };

  const updateSelectedTransform = (patch: Partial<PieceTransform>) => {
    if (!selectedId) return;
    const g = garments.find((item) => item.id === selectedId);
    if (!g) return;
    const current = getTransform(g);
    setTransforms((prev) => ({
      ...prev,
      [selectedId]: {
        x: Math.max(-38, Math.min(38, patch.x ?? current.x)),
        y: Math.max(4, Math.min(82, patch.y ?? current.y)),
        scale: Math.max(0.55, Math.min(1.5, Number((patch.scale ?? current.scale).toFixed(2)))),
      },
    }));
  };

  const handleUploadPhoto = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (!consentChecked && !avatarUrl) {
      setStatusMsg('Please check the local-only consent box first.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        try {
          window.localStorage.setItem(STORAGE_KEY, compressed);
        } catch {
          setStatusMsg('Photo loaded for this session (browser storage full).');
        }
        setAvatarUrl(compressed);
        setStatusMsg('Photo saved privately in this browser only.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleRemoveAvatar = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setAvatarUrl(null);
    setStatusMsg('Removed local avatar photo.');
  };

  const handleResetPositions = () => {
    setTransforms({});
    setStatusMsg('Reset garment positions.');
  };

  const handleDownloadSnapshot = async () => {
    const W = 720;
    const H = 960;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, W, H);

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = src;
      });

    if (avatarUrl) {
      const bg = await loadImg(avatarUrl);
      if (bg) {
        const scale = Math.min(W / bg.width, H / bg.height);
        const dw = bg.width * scale;
        const dh = bg.height * scale;
        ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
    } else {
      // Minimal studio figure silhouette
      ctx.fillStyle = '#ddd9cf';
      ctx.beginPath();
      ctx.arc(W / 2, 130, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(W / 2 - 96, 200, 192, 340, 68);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(W / 2 - 80, 520, 66, 330, 28);
      ctx.roundRect(W / 2 + 14, 520, 66, 330, 28);
      ctx.fill();
    }

    for (const g of garments) {
      const t = getTransform(g);
      const img = g.imageUrl ? await loadImg(g.imageUrl) : null;
      if (!img) continue;
      const box = 240 * t.scale;
      const scale = Math.min(box / img.width, box / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const cx = W / 2 + (t.x / 100) * W;
      const topY = (t.y / 100) * H;
      ctx.save();
      if (blendCutout) ctx.globalCompositeOperation = 'multiply';
      else {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.roundRect(cx - dw / 2 - 8, topY - 8, dw + 16, dh + 16, 18);
        ctx.fill();
      }
      ctx.drawImage(img, cx - dw / 2, topY, dw, dh);
      ctx.restore();
    }

    ctx.fillStyle = '#161514';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`StyleSpin · ${title}`, 28, H - 28);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stylespin'}-tryon.png`;
    a.click();
    setStatusMsg('Saved try-on snapshot PNG.');
  };

  const selectedGarment = useMemo(
    () => garments.find((g) => g.id === selectedId) ?? null,
    [garments, selectedId]
  );
  const selectedTransform = selectedGarment ? getTransform(selectedGarment) : null;

  return (
    <div className="space-y-4">
      {/* Studio try-on canvas */}
      <div
        className="relative w-full aspect-[3/4] max-w-[420px] mx-auto rounded-3xl overflow-hidden border border-[#e7e4dc]"
        style={{ backgroundColor: backdrop }}
      >
        {/* Base: local photo OR inclusive neutral studio silhouette */}
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Your private local try-on photo"
            className="absolute inset-0 w-full h-full object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 360 480"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-label="Neutral studio figure silhouette"
          >
            <circle cx="180" cy="68" r="28" fill="#d9d5ca" />
            <path
              d="M128 112 C128 100 148 96 180 96 C212 96 232 100 232 112 L242 252 C242 262 232 268 222 268 L138 268 C128 268 118 262 118 252 Z"
              fill="#d9d5ca"
            />
            <rect x="138" y="264" width="36" height="162" rx="16" fill="#d9d5ca" />
            <rect x="186" y="264" width="36" height="162" rx="16" fill="#d9d5ca" />
            <rect x="132" y="420" width="44" height="14" rx="7" fill="#cbc6ba" />
            <rect x="184" y="420" width="44" height="14" rx="7" fill="#cbc6ba" />
          </svg>
        )}

        {/* Layered garments from user's own closet */}
        {garments.map((g) => {
          const t = getTransform(g);
          const isSelected = g.id === selectedId;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedId(g.id)}
              aria-label={`Select ${g.title} to reposition`}
              style={{
                left: `calc(50% + ${t.x}%)`,
                top: `${t.y}%`,
                width: `${Math.round(38 * t.scale)}%`,
                transform: 'translateX(-50%)',
              }}
              className={`absolute aspect-square cursor-pointer transition-transform focus-visible:outline-none ${
                blendCutout
                  ? 'mix-blend-multiply'
                  : 'bg-white/90 rounded-2xl p-1.5 shadow-sm'
              } ${
                isSelected ? 'ring-2 ring-[#e44d2e] ring-offset-2 rounded-2xl z-20' : 'z-10'
              }`}
            >
              {g.imageUrl ? (
                <img
                  src={g.imageUrl}
                  alt={g.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain pointer-events-none"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#5c5955]">
                  <Shirt className="w-6 h-6" />
                </div>
              )}
            </button>
          );
        })}

        <span className="absolute bottom-3 left-3 text-[11px] font-medium text-[#161514]/70 bg-white/80 backdrop-blur-xs px-2.5 py-1 rounded-lg">
          Free local layered preview
        </span>
      </div>

      {/* Controls */}
      <div className="bg-[#f4f3ef] rounded-2xl p-4 space-y-4">
        {/* Piece selector & nudge */}
        {selectedGarment && selectedTransform && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#161514] truncate">
                  {selectedGarment.title}
                </p>
                <p className="text-[11px] text-[#5c5955]">
                  {GARMENT_CATEGORIES.find((c) => c.id === selectedGarment.category)?.label}{' '}
                  · Adjust placement over your figure
                </p>
              </div>
              {onOpenSwap && (
                <button
                  type="button"
                  onClick={() => onOpenSwap(selectedGarment.id)}
                  className="min-h-[34px] px-3 rounded-lg bg-white text-xs font-semibold text-[#2347d1] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Swap
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Move up"
                onClick={() => updateSelectedTransform({ y: selectedTransform.y - 4 })}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#161514] flex items-center justify-center cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move down"
                onClick={() => updateSelectedTransform({ y: selectedTransform.y + 4 })}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#161514] flex items-center justify-center cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Make smaller"
                onClick={() =>
                  updateSelectedTransform({ scale: selectedTransform.scale - 0.1 })
                }
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#161514] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Make larger"
                onClick={() =>
                  updateSelectedTransform({ scale: selectedTransform.scale + 0.1 })
                }
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#161514] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setBlendCutout((b) => !b)}
                className="min-h-[38px] px-3 rounded-xl bg-white text-xs font-medium text-[#161514] cursor-pointer whitespace-nowrap"
              >
                {blendCutout ? 'Blend mode: On' : 'Blend mode: Card'}
              </button>
              <button
                type="button"
                aria-label="Reset placement"
                onClick={handleResetPositions}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#5c5955] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Backdrop swatches (when using silhouette) */}
        {!avatarUrl && (
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#e7e4dc]">
            <span className="text-xs font-medium text-[#5c5955]">Studio backdrop</span>
            <div className="flex items-center gap-2">
              {BACKDROP_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.label}
                  aria-label={sw.label}
                  onClick={() => setBackdrop(sw.bg)}
                  style={{ backgroundColor: sw.bg }}
                  className={`w-7 h-7 rounded-full cursor-pointer border-2 ${
                    backdrop === sw.bg ? 'border-[#161514]' : 'border-[#d8d4ca]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Local-only avatar photo controls */}
        <div className="pt-3 border-t border-[#e7e4dc] space-y-2.5">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUploadPhoto(e.target.files?.[0])}
          />

          {!avatarUrl && (
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#e44d2e] shrink-0"
              />
              <span className="text-xs text-[#5c5955] leading-relaxed">
                Keep my optional full-body photo strictly on this device (never uploaded
                or sent to any AI server).
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[40px] px-4 rounded-xl bg-[#161514] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {avatarUrl ? <Camera className="w-3.5 h-3.5" /> : <UserRound className="w-3.5 h-3.5" />}
              {avatarUrl ? 'Replace local photo' : 'Use optional photo'}
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadSnapshot()}
              className="min-h-[40px] px-4 rounded-xl bg-white border border-[#e7e4dc] text-[#161514] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Save snapshot
            </button>

            {avatarUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#b91c1c] hover:bg-[#fef2f2] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove photo
              </button>
            )}
          </div>

          {statusMsg && (
            <p className="text-xs text-[#161514]" role="status">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
