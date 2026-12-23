import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import type { Garment } from '../types';

interface ShareOutfitModalProps {
  title: string;
  occasion: string;
  mood: string;
  weatherLabel: string;
  stylingNote: string;
  garments: Garment[];
  onClose: () => void;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export function ShareOutfitModal({
  title,
  occasion,
  mood,
  weatherLabel,
  stylingNote,
  garments,
  onClose,
}: ShareOutfitModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const renderCard = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 900;
      const H = 1125;
      canvas.width = W;
      canvas.height = H;

      // Clean warm editorial canvas
      ctx.fillStyle = '#fafaf8';
      ctx.fillRect(0, 0, W, H);

      // Subtle hairline frame
      ctx.strokeStyle = '#e7e4dc';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, W - 72, H - 72);

      // Brand wordmark
      ctx.fillStyle = '#e44d2e';
      ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('StyleSpin', 76, 98);

      // Meta line
      ctx.fillStyle = '#5c5955';
      ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
      const meta = [occasion, mood, weatherLabel].filter(Boolean).join('  ·  ');
      ctx.fillText(meta, 76, 136);

      // Title
      ctx.fillStyle = '#161514';
      ctx.font = '700 48px Georgia, serif';
      const titleLines = wrapText(ctx, title, W - 152, 2);
      titleLines.forEach((line, i) => {
        ctx.fillText(line, 76, 198 + i * 56);
      });

      const gridTop = 220 + titleLines.length * 52;
      const gridH = 560;
      const gridW = W - 152;
      const items = garments.slice(0, 4);
      const cols = items.length === 1 ? 1 : 2;
      const rows = items.length <= 2 ? 1 : 2;
      const gap = 20;
      const cellW = (gridW - gap * (cols - 1)) / cols;
      const cellH = (gridH - gap * (rows - 1)) / rows;

      for (let idx = 0; idx < items.length; idx++) {
        const g = items[idx];
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = 76 + col * (cellW + gap);
        const y = gridTop + row * (cellH + gap);

        // Card mat
        ctx.fillStyle = '#f4f3ef';
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 24);
        ctx.fill();

        const loaded = g.imageUrl ? await loadImg(g.imageUrl) : null;
        if (!active) return;

        if (loaded) {
          const pad = 22;
          const availW = cellW - pad * 2;
          const availH = cellH - 58 - pad;
          const scale = Math.min(availW / loaded.width, availH / loaded.height);
          const dw = loaded.width * scale;
          const dh = loaded.height * scale;
          ctx.drawImage(loaded, x + (cellW - dw) / 2, y + pad + (availH - dh) / 2, dw, dh);
        }

        ctx.fillStyle = '#161514';
        ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
        const shortName = g.title.length > 26 ? `${g.title.slice(0, 24)}…` : g.title;
        ctx.fillText(shortName, x + 20, y + cellH - 22);
      }

      // Styling note
      const noteTop = gridTop + gridH + 46;
      ctx.fillStyle = '#161514';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Why it works', 76, noteTop);

      ctx.fillStyle = '#5c5955';
      ctx.font = '400 22px "Plus Jakarta Sans", system-ui, sans-serif';
      const noteLines = wrapText(
        ctx,
        stylingNote || 'Curated straight from my own closet.',
        W - 152,
        3
      );
      noteLines.forEach((line, i) => {
        ctx.fillText(line, 76, noteTop + 34 + i * 32);
      });

      setRendering(false);
    };
    void renderCard();
    return () => {
      active = false;
    };
  }, [title, occasion, mood, weatherLabel, stylingNote, garments]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stylespin-look'}.png`;
    a.click();
    setShareNote('Look card downloaded as PNG.');
  };

  const shareText = `${title} (${[occasion, mood, weatherLabel].filter(Boolean).join(' · ')})\nPieces: ${garments.map((g) => g.title).join(', ')}\n${stylingNote}`;

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    try {
      if (canvas && navigator.share) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png')
        );
        if (blob) {
          const file = new File([blob], 'stylespin-look.png', { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ title, text: shareText, files: [file] });
            setShareNote('Shared your look card.');
            return;
          }
        }
        await navigator.share({ title, text: shareText });
        setShareNote('Shared your look details.');
        return;
      }
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setShareNote('Copied outfit summary to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareNote('Share cancelled—you can also download the PNG card.');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setShareNote('Copied outfit summary.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareNote('Copy unavailable in this browser.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Share look card"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#e7e4dc] mx-auto mt-3 shrink-0" />

        <div className="px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold text-[#161514]">Share look</h2>
            <p className="text-xs text-[#5c5955]">
              Editorial 4:5 portrait card ready to download or send
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#5c5955] hover:bg-[#f4f3ef] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 flex flex-col items-center gap-4">
          <div className="w-full max-w-[340px] rounded-2xl overflow-hidden border border-[#e7e4dc] bg-[#fafaf8]">
            <canvas
              ref={canvasRef}
              className={`w-full h-auto block ${rendering ? 'opacity-40' : 'opacity-100'}`}
            />
          </div>
          {shareNote && (
            <p className="text-xs font-medium text-[#161514]" role="status">
              {shareNote}
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#e7e4dc] flex flex-wrap items-center gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            disabled={rendering}
            onClick={handleDownload}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download PNG
          </button>

          <button
            type="button"
            disabled={rendering}
            onClick={() => void handleNativeShare()}
            className="min-h-[44px] px-4 rounded-xl bg-[#161514] hover:bg-[#2a2926] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#e7e4dc] bg-white hover:bg-[#f4f3ef] text-xs font-semibold text-[#161514] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy text'}
          </button>
        </div>
      </div>
    </div>
  );
}
