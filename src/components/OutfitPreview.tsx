import { useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  RefreshCw,
  Share2,
  Shirt,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  GARMENT_CATEGORIES,
  type Garment,
  type Mood,
  type Occasion,
} from '../types';
import { ShareOutfitModal } from './ShareOutfitModal';
import { AvatarTryOnView } from './AvatarTryOnView';

interface OutfitPreviewProps {
  title: string;
  selectedGarments: Garment[];
  allGarments: Garment[];
  occasion: Occasion;
  mood: Mood;
  stylingNote: string;
  trendHighlight: string;
  colorHarmony: string;
  missingNotice: string;
  weatherLabel: string;
  liked: boolean;
  disliked: boolean;
  saved: boolean;
  regenerating: boolean;
  saving: boolean;
  onSwapItem: (oldGarmentId: string, newGarmentId: string) => void;
  onRegenerate: () => void;
  onLike: () => void;
  onDislike: () => void;
  onSave: () => void;
  onOpenAdd: () => void;
}

export function OutfitPreview({
  title,
  selectedGarments,
  allGarments,
  occasion,
  mood,
  stylingNote,
  trendHighlight,
  colorHarmony,
  missingNotice,
  weatherLabel,
  liked,
  disliked,
  saved,
  regenerating,
  saving,
  onSwapItem,
  onRegenerate,
  onLike,
  onDislike,
  onSave,
  onOpenAdd,
}: OutfitPreviewProps) {
  const [previewMode, setPreviewMode] = useState<'flatlay' | 'tryon'>('flatlay');
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  const swappingGarment = selectedGarments.find((g) => g.id === swappingId) ?? null;
  const currentIds = new Set(selectedGarments.map((g) => g.id));

  const swapCandidates = swappingGarment
    ? [
        ...allGarments.filter(
          (g) => g.category === swappingGarment.category && !currentIds.has(g.id)
        ),
        ...allGarments.filter(
          (g) => g.category !== swappingGarment.category && !currentIds.has(g.id)
        ),
      ]
    : [];

  return (
    <section className="bg-white rounded-3xl border border-[#e7e4dc] overflow-hidden">
      {/* Top editorial bar */}
      <div className="px-6 py-5 border-b border-[#e7e4dc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#5c5955]">
            <span>{occasion}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{mood}</span>
            {weatherLabel && (
              <>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{weatherLabel}</span>
              </>
            )}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#161514]">
            {title}
          </h2>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#f4f3ef] self-start sm:self-auto"
          role="group"
          aria-label="Preview view"
        >
          <button
            type="button"
            onClick={() => setPreviewMode('flatlay')}
            aria-pressed={previewMode === 'flatlay'}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              previewMode === 'flatlay'
                ? 'bg-white text-[#161514] shadow-xs'
                : 'text-[#5c5955] hover:text-[#161514]'
            }`}
          >
            Flat-lay
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('tryon')}
            aria-pressed={previewMode === 'tryon'}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              previewMode === 'tryon'
                ? 'bg-white text-[#161514] shadow-xs'
                : 'text-[#5c5955] hover:text-[#161514]'
            }`}
          >
            Try-on
          </button>
        </div>
      </div>

      {/* Main visual stage */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          {previewMode === 'flatlay' ? (
            <div className="bg-[#f4f3ef] rounded-2xl p-4 sm:p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {selectedGarments.map((item) => {
                  const categoryLabel =
                    GARMENT_CATEGORIES.find((c) => c.id === item.category)?.label ??
                    item.category;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSwappingId(item.id)}
                      className="group bg-white rounded-2xl p-3 text-left flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e44d2e]"
                    >
                      <div className="aspect-square w-full flex items-center justify-center overflow-hidden rounded-xl bg-[#fafaf8]">
                        {!failedImgs[item.id] && item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImgs((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="w-full h-full object-contain p-2"
                          />
                        ) : (
                          <Shirt className="w-8 h-8 text-[#5c5955] opacity-50" />
                        )}
                      </div>
                      <div className="pt-2.5 space-y-0.5">
                        <p className="text-xs font-semibold text-[#161514] truncate">
                          {item.title}
                        </p>
                        <div className="flex items-center justify-between gap-1 text-[11px] text-[#5c5955]">
                          <span className="truncate">{categoryLabel}</span>
                          <span className="inline-flex items-center gap-0.5 text-[#2347d1] font-medium shrink-0">
                            <ArrowLeftRight className="w-3 h-3" />
                            Swap
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#5c5955] mt-3.5 text-center">
                Tap any piece above to swap it with another item from your closet.
              </p>
            </div>
          ) : (
            <AvatarTryOnView
              title={title}
              garments={selectedGarments}
              onOpenSwap={(id) => setSwappingId(id)}
            />
          )}
        </div>

        {/* Right editorial styling notes & actions */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#161514]">Why this works</h3>
            <p className="text-sm text-[#5c5955] leading-relaxed">{stylingNote}</p>
          </div>

          {(colorHarmony || trendHighlight) && (
            <div className="pt-4 border-t border-[#e7e4dc] space-y-3 text-sm">
              {colorHarmony && (
                <div>
                  <span className="block text-xs font-semibold text-[#5c5955]">
                    Color harmony
                  </span>
                  <span className="text-[#161514]">{colorHarmony}</span>
                </div>
              )}
              {trendHighlight && (
                <div>
                  <span className="block text-xs font-semibold text-[#5c5955]">
                    Trend nod
                  </span>
                  <span className="text-[#161514]">{trendHighlight}</span>
                </div>
              )}
            </div>
          )}

          {missingNotice && (
            <div className="pt-4 border-t border-[#e7e4dc] space-y-2">
              <p className="text-xs font-semibold text-[#161514]">
                Closest match from your closet
              </p>
              <p className="text-xs text-[#5c5955] leading-relaxed">{missingNotice}</p>
              <button
                type="button"
                onClick={onOpenAdd}
                className="text-xs font-semibold text-[#e44d2e] hover:underline cursor-pointer"
              >
                Add missing piece to closet
              </button>
            </div>
          )}

          {/* Action bar */}
          <div className="pt-4 border-t border-[#e7e4dc] space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={onSave}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  saved
                    ? 'bg-[#161514] text-white'
                    : 'bg-[#e44d2e] hover:bg-[#cc4124] text-white'
                }`}
              >
                {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {saved ? 'Saved' : 'Save look'}
              </button>

              <button
                type="button"
                disabled={regenerating}
                onClick={onRegenerate}
                className="min-h-[44px] px-4 rounded-xl border border-[#e7e4dc] bg-white hover:bg-[#f4f3ef] text-[#161514] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
                {regenerating ? 'Spinning...' : 'Spin again'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onLike}
                aria-pressed={liked}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  liked
                    ? 'bg-[#2347d1] text-white border-[#2347d1]'
                    : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#2347d1]/50'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                {liked ? 'Liked' : 'Like'}
              </button>

              <button
                type="button"
                onClick={onDislike}
                aria-pressed={disliked}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  disliked
                    ? 'bg-[#161514] text-white border-[#161514]'
                    : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#161514]/50'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                {disliked ? 'Skipped' : 'Dislike'}
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="min-h-[42px] px-3 rounded-xl border border-[#e7e4dc] bg-white hover:bg-[#f4f3ef] text-[#161514] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>
          </div>
        </div>
      </div>

      {shareOpen && (
        <ShareOutfitModal
          title={title}
          occasion={occasion}
          mood={mood}
          weatherLabel={weatherLabel}
          stylingNote={stylingNote}
          garments={selectedGarments}
          onClose={() => setShareOpen(false)}
        />
      )}

      {/* Inline swap modal / sheet */}
      {swappingGarment && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Swap ${swappingGarment.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSwappingId(null);
          }}
        >
          <div className="bg-white w-full sm:max-w-xl max-h-[82vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col">
            <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#e7e4dc] mx-auto mt-3 shrink-0" />
            <div className="px-6 py-4 border-b border-[#e7e4dc] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#161514]">
                  Swap {swappingGarment.title}
                </h3>
                <p className="text-xs text-[#5c5955]">
                  Pick a replacement from your own closet
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSwappingId(null)}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#5c5955] hover:bg-[#f4f3ef] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {swapCandidates.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-[#5c5955]">
                    Every piece in your closet is already in this outfit.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSwappingId(null);
                      onOpenAdd();
                    }}
                    className="min-h-[42px] px-5 rounded-xl bg-[#e44d2e] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add more clothes
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {swapCandidates.map((cand) => {
                    const sameCat = cand.category === swappingGarment.category;
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => {
                          onSwapItem(swappingGarment.id, cand.id);
                          setSwappingId(null);
                        }}
                        className="text-left rounded-2xl border border-[#e7e4dc] hover:border-[#161514] p-2.5 transition-colors cursor-pointer"
                      >
                        <div className="aspect-square rounded-xl bg-[#f4f3ef] flex items-center justify-center overflow-hidden">
                          {cand.imageUrl ? (
                            <img
                              src={cand.imageUrl}
                              alt={cand.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain p-2"
                            />
                          ) : (
                            <Shirt className="w-6 h-6 text-[#5c5955] opacity-50" />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-[#161514] truncate mt-2">
                          {cand.title}
                        </p>
                        <p className="text-[11px] text-[#5c5955] truncate">
                          {sameCat ? 'Same type' : cand.category} · {cand.color}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
