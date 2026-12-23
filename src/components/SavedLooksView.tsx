import { useMemo, useState } from 'react';
import {
  Bookmark,
  Plus,
  Share2,
  Shirt,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type { Garment, Outfit } from '../types';
import { ShareOutfitModal } from './ShareOutfitModal';

interface SavedLooksViewProps {
  outfits: Outfit[];
  garments: Garment[];
  onGoCreate: () => void;
  onUpdateOutfit: (
    id: string,
    updates: Partial<Pick<Outfit, 'saved' | 'liked' | 'disliked'>>
  ) => Promise<void>;
  onDeleteOutfit: (id: string) => Promise<void>;
}

type FilterMode = 'saved' | 'liked' | 'all';

export function SavedLooksView({
  outfits,
  garments,
  onGoCreate,
  onUpdateOutfit,
  onDeleteOutfit,
}: SavedLooksViewProps) {
  const [filter, setFilter] = useState<FilterMode>('saved');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [sharingOutfit, setSharingOutfit] = useState<Outfit | null>(null);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  const garmentById = useMemo(() => {
    return new Map(garments.map((g) => [g.id, g]));
  }, [garments]);

  const savedCount = outfits.filter((o) => o.saved).length;
  const likedCount = outfits.filter((o) => o.liked).length;
  const dislikedCount = outfits.filter((o) => o.disliked).length;
  const totalSwaps = outfits.reduce((sum, o) => sum + (o.swappedCount || 0), 0);

  const visibleOutfits = useMemo(() => {
    if (filter === 'saved') return outfits.filter((o) => o.saved);
    if (filter === 'liked') return outfits.filter((o) => o.liked);
    return outfits;
  }, [outfits, filter]);

  const resolveGarments = (ids: string[]) =>
    ids.map((id) => garmentById.get(id)).filter((g): g is Garment => Boolean(g));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161514]">
            Saved looks
          </h1>
          <p className="text-sm text-[#5c5955] mt-1 tabular-nums">
            <span>{savedCount} saved</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{likedCount} liked</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{dislikedCount} skipped</span>
            {totalSwaps > 0 && (
              <>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{totalSwaps} swaps learned</span>
              </>
            )}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#f4f3ef] self-start sm:self-auto"
          role="group"
          aria-label="Filter looks"
        >
          {(
            [
              { id: 'saved', label: `Saved (${savedCount})` },
              { id: 'liked', label: `Liked (${likedCount})` },
              { id: 'all', label: `All (${outfits.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={filter === tab.id}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                filter === tab.id
                  ? 'bg-white text-[#161514] shadow-xs'
                  : 'text-[#5c5955] hover:text-[#161514]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visibleOutfits.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#e7e4dc] px-6 py-14 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#f4f3ef] text-[#161514] flex items-center justify-center mx-auto">
            <Bookmark className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="font-display text-2xl font-bold text-[#161514]">
              {filter === 'saved'
                ? 'No saved looks yet'
                : filter === 'liked'
                  ? 'No liked looks yet'
                  : 'No rated looks yet'}
            </h2>
            <p className="text-sm text-[#5c5955] leading-relaxed">
              Spin an outfit on the Create screen and save your favorites to build your
              personal lookbook and share editorial cards.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoCreate}
            className="min-h-[46px] px-6 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create an outfit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleOutfits.map((outfit) => {
            const items = resolveGarments(outfit.garmentIds);
            return (
              <article
                key={outfit.id}
                className="bg-white rounded-3xl border border-[#e7e4dc] overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5 space-y-4">
                  {/* Mini flat-lay collage */}
                  <div className="bg-[#f4f3ef] rounded-2xl p-3 grid grid-cols-2 gap-2.5">
                    {items.length > 0 ? (
                      items.slice(0, 4).map((g) => (
                        <div
                          key={g.id}
                          className="aspect-square rounded-xl bg-white overflow-hidden flex items-center justify-center p-2"
                        >
                          {!failedImgs[g.id] && g.imageUrl ? (
                            <img
                              src={g.imageUrl}
                              alt={g.title}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImgs((prev) => ({ ...prev, [g.id]: true }))
                              }
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Shirt className="w-6 h-6 text-[#5c5955] opacity-40" />
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="col-span-2 py-8 text-center text-xs text-[#5c5955]">
                        Garments were removed from closet
                      </div>
                    )}
                  </div>

                  {/* Metadata & note */}
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#5c5955]">
                      <span>{outfit.occasion}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{outfit.mood}</span>
                      {outfit.weatherLabel && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{outfit.weatherLabel}</span>
                        </>
                      )}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#161514]">
                      {outfit.title}
                    </h2>
                    {outfit.stylingNote && (
                      <p className="text-xs text-[#5c5955] leading-relaxed line-clamp-3">
                        {outfit.stylingNote}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card actions */}
                <div className="px-5 py-3.5 border-t border-[#e7e4dc] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={outfit.saved ? 'Remove bookmark' : 'Save look'}
                      aria-pressed={outfit.saved}
                      onClick={() =>
                        void onUpdateOutfit(outfit.id, { saved: !outfit.saved })
                      }
                      className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        outfit.saved
                          ? 'bg-[#e44d2e] text-white'
                          : 'text-[#5c5955] hover:bg-[#f4f3ef]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      aria-label="Like look"
                      aria-pressed={outfit.liked}
                      onClick={() =>
                        void onUpdateOutfit(outfit.id, {
                          liked: !outfit.liked,
                          disliked: false,
                        })
                      }
                      className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        outfit.liked
                          ? 'bg-[#2347d1] text-white'
                          : 'text-[#5c5955] hover:bg-[#f4f3ef]'
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      aria-label="Dislike look"
                      aria-pressed={outfit.disliked}
                      onClick={() =>
                        void onUpdateOutfit(outfit.id, {
                          disliked: !outfit.disliked,
                          liked: false,
                        })
                      }
                      className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        outfit.disliked
                          ? 'bg-[#161514] text-white'
                          : 'text-[#5c5955] hover:bg-[#f4f3ef]'
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      aria-label="Share look card"
                      onClick={() => setSharingOutfit(outfit)}
                      className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-[#5c5955] hover:bg-[#f4f3ef] transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  {confirmDeleteId === outfit.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void onDeleteOutfit(outfit.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#b91c1c] text-white text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-2 text-xs text-[#5c5955] cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label="Delete outfit"
                      onClick={() => setConfirmDeleteId(outfit.id)}
                      className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-[#b91c1c] hover:bg-[#fef2f2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {sharingOutfit && (
        <ShareOutfitModal
          title={sharingOutfit.title}
          occasion={sharingOutfit.occasion}
          mood={sharingOutfit.mood}
          weatherLabel={sharingOutfit.weatherLabel}
          stylingNote={sharingOutfit.stylingNote}
          garments={resolveGarments(sharingOutfit.garmentIds)}
          onClose={() => setSharingOutfit(null)}
        />
      )}
    </div>
  );
}
