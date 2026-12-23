import { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { processGarmentImage, readFileAsDataUrl } from '../lib/bgRemoval';
import {
  GARMENT_CATEGORIES,
  OCCASIONS,
  PATTERNS,
  SEASONS,
  sanitizeId,
  type AnalyzedGarmentResult,
  type Garment,
  type GarmentCategory,
  type Occasion,
  type Season,
} from '../types';

interface UploadDraft {
  draftId: string;
  sourceDataUrl: string;
  originalPreview: string;
  cutoutPreview: string;
  mimeType: string;
  useCutout: boolean;
  tolerance: number;
  status: 'processing' | 'ready' | 'rejected' | 'error';
  message: string;
  title: string;
  category: GarmentCategory;
  color: string;
  secondaryColor: string;
  pattern: string;
  fabric: string;
  seasons: Season[];
  occasions: Occasion[];
  notes: string;
}

interface AddClothesModalProps {
  consentGiven: boolean;
  onGrantConsent: () => Promise<void>;
  onSaveGarment: (
    garment: Omit<Garment, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onClose: () => void;
}

export function AddClothesModal({
  consentGiven,
  onGrantConsent,
  onSaveGarment,
  onClose,
}: AddClothesModalProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState<UploadDraft[]>([]);
  const [localConsentChecked, setLocalConsentChecked] = useState(consentGiven);
  const [savingAll, setSavingAll] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [grantingConsent, setGrantingConsent] = useState(false);

  const updateDraft = (draftId: string, patch: Partial<UploadDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, ...patch } : d))
    );
  };

  const analyzeSingleDraft = async (
    draftId: string,
    originalPreview: string,
    mimeType: string
  ) => {
    try {
      const response = await fetch('/api/analyze-garment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: originalPreview,
          mimeType,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        updateDraft(draftId, {
          status: 'error',
          message:
            (data as { error?: string })?.error ??
            'Could not tag automatically. You can fill in the tags below.',
        });
        return;
      }

      const result = data as AnalyzedGarmentResult;
      if (!result.safe) {
        updateDraft(draftId, {
          status: 'rejected',
          message:
            result.safetyReason ||
            'This photo cannot be added to StyleSpin. Please upload a clear photo of clothing, shoes, or accessories.',
        });
        return;
      }

      updateDraft(draftId, {
        status: 'ready',
        message: result.isClothing
          ? 'Background cleaned & tags suggested. Edit anything below.'
          : 'Not clearly clothing, so please double-check or replace this photo.',
        title: result.title || 'New Wardrobe Piece',
        category: GARMENT_CATEGORIES.some((c) => c.id === result.category)
          ? result.category
          : 'tops',
        color: result.color || 'Neutral',
        secondaryColor: result.secondaryColor || '',
        pattern: result.pattern || 'Solid',
        fabric: result.fabric || 'Cotton',
        seasons:
          Array.isArray(result.seasons) && result.seasons.length > 0
            ? (result.seasons.filter((s) => SEASONS.includes(s)).slice(0, 4) as Season[])
            : ['All Seasons'],
        occasions:
          Array.isArray(result.occasions) && result.occasions.length > 0
            ? (result.occasions
                .filter((o) => OCCASIONS.includes(o))
                .slice(0, 8) as Occasion[])
            : ['Casual'],
        notes: result.notes || '',
      });
    } catch {
      updateDraft(draftId, {
        status: 'error',
        message: 'Network error while tagging. You can still edit and save manually.',
      });
    }
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    if (!consentGiven) {
      if (!localConsentChecked) {
        setSaveError('Please confirm consent before processing photos.');
        return;
      }
      setGrantingConsent(true);
      try {
        await onGrantConsent();
      } catch {
        setSaveError('Could not save your consent preference.');
        setGrantingConsent(false);
        return;
      }
      setGrantingConsent(false);
    }

    setSaveError(null);
    const files = Array.from(fileList).slice(0, 6);

    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const draftId = sanitizeId('item');
      const sourceDataUrl = await readFileAsDataUrl(file);
      const processed = await processGarmentImage(sourceDataUrl, 28);

      const newDraft: UploadDraft = {
        draftId,
        sourceDataUrl,
        originalPreview: processed.originalPreview,
        cutoutPreview: processed.cutoutPreview,
        mimeType: processed.mimeType,
        useCutout: true,
        tolerance: 28,
        status: 'processing',
        message: 'Checking safety & tagging piece...',
        title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 50) || 'New Piece',
        category: 'tops',
        color: 'Neutral',
        secondaryColor: '',
        pattern: 'Solid',
        fabric: 'Cotton',
        seasons: ['All Seasons'],
        occasions: ['Casual'],
        notes: '',
      };

      setDrafts((prev) => [...prev, newDraft]);
      void analyzeSingleDraft(draftId, processed.originalPreview, processed.mimeType);
    }

    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleAdjustTolerance = async (draft: UploadDraft, nextTolerance: number) => {
    updateDraft(draft.draftId, { tolerance: nextTolerance });
    const reprocessed = await processGarmentImage(draft.sourceDataUrl, nextTolerance);
    updateDraft(draft.draftId, { cutoutPreview: reprocessed.cutoutPreview });
  };

  const toggleDraftSeason = (draft: UploadDraft, s: Season) => {
    const exists = draft.seasons.includes(s);
    const next = exists
      ? draft.seasons.length > 1
        ? draft.seasons.filter((x) => x !== s)
        : draft.seasons
      : draft.seasons.length < 4
        ? [...draft.seasons, s]
        : draft.seasons;
    updateDraft(draft.draftId, { seasons: next });
  };

  const toggleDraftOccasion = (draft: UploadDraft, o: Occasion) => {
    const exists = draft.occasions.includes(o);
    const next = exists
      ? draft.occasions.length > 1
        ? draft.occasions.filter((x) => x !== o)
        : draft.occasions
      : draft.occasions.length < 8
        ? [...draft.occasions, o]
        : draft.occasions;
    updateDraft(draft.draftId, { occasions: next });
  };

  const saveableDrafts = drafts.filter((d) => d.status === 'ready' || d.status === 'error');
  const hasProcessing = drafts.some((d) => d.status === 'processing');

  const handleSaveAll = async () => {
    if (saveableDrafts.length === 0) return;
    setSavingAll(true);
    setSaveError(null);
    try {
      for (const d of saveableDrafts) {
        await onSaveGarment({
          id: sanitizeId('g'),
          title: d.title.trim() || 'Untitled Piece',
          category: d.category,
          color: d.color.trim() || 'Neutral',
          secondaryColor: d.secondaryColor.trim(),
          pattern: d.pattern.trim() || 'Solid',
          fabric: d.fabric.trim() || 'Cotton',
          seasons: d.seasons.length > 0 ? d.seasons : ['All Seasons'],
          occasions: d.occasions.length > 0 ? d.occasions : ['Casual'],
          imageUrl: d.useCutout ? d.cutoutPreview : d.originalPreview,
          notes: d.notes.trim(),
          safetyStatus: 'approved',
          wearCount: 0,
        });
      }
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save clothes right now.');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Add clothes to your closet"
      onClick={(e) => {
        if (e.target === e.currentTarget && !savingAll) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-4xl max-h-[93vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#e7e4dc] mx-auto mt-3 shrink-0" />

        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e7e4dc] shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold text-[#161514]">Add clothes</h2>
            <p className="text-xs text-[#5c5955]">
              Upload up to 6 pieces · Automatic background removal & editable AI tags
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#5c5955] hover:bg-[#f4f3ef] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Consent gate when not yet granted */}
          {!consentGiven && (
            <div className="rounded-2xl bg-[#f4f3ef] p-4 space-y-3">
              <p className="text-sm font-semibold text-[#161514]">
                Privacy consent before photo processing
              </p>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConsentChecked}
                  onChange={(e) => setLocalConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#e44d2e] shrink-0"
                />
                <span className="text-xs text-[#5c5955] leading-relaxed">
                  I agree to let StyleSpin screen uploaded photos for safety and suggest
                  wardrobe tags. Inappropriate uploads are blocked automatically, and all
                  saved pieces stay private to my account.
                </span>
              </label>
            </div>
          )}

          {/* Upload triggers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handleFilesSelected(e.target.files)}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => void handleFilesSelected(e.target.files)}
            />

            <button
              type="button"
              disabled={grantingConsent}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[84px] rounded-2xl border border-[#e7e4dc] bg-[#fafaf8] hover:border-[#161514] px-5 py-4 flex items-center gap-4 text-left transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-[#161514] text-white flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#161514]">Take a photo</p>
                <p className="text-xs text-[#5c5955] mt-0.5">
                  Use your camera on a plain background
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={grantingConsent}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[84px] rounded-2xl border border-[#e7e4dc] bg-[#fafaf8] hover:border-[#e44d2e] px-5 py-4 flex items-center gap-4 text-left transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-[#e44d2e] text-white flex items-center justify-center shrink-0">
                <ImagePlus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#161514]">Choose from gallery</p>
                <p className="text-xs text-[#5c5955] mt-0.5">
                  Select multiple clothing photos at once
                </p>
              </div>
            </button>
          </div>

          {drafts.length === 0 && (
            <div className="text-center py-8 border-t border-[#e7e4dc]">
              <p className="text-sm text-[#5c5955]">
                Lay each garment flat or hang it in bright light for the cleanest cutout.
              </p>
            </div>
          )}

          {/* Review queue */}
          <div className="space-y-6">
            {drafts.map((draft) => (
              <div
                key={draft.draftId}
                className="pt-6 border-t border-[#e7e4dc] grid grid-cols-1 md:grid-cols-12 gap-5"
              >
                {/* Preview & background removal controls */}
                <div className="md:col-span-4 space-y-3">
                  <div className="relative aspect-square rounded-2xl bg-[#f4f3ef] overflow-hidden flex items-center justify-center">
                    <img
                      src={draft.useCutout ? draft.cutoutPreview : draft.originalPreview}
                      alt={draft.title}
                      className="w-full h-full object-contain p-3"
                    />
                    {draft.status === 'processing' && (
                      <div className="absolute inset-0 bg-white/75 backdrop-blur-xs flex flex-col items-center justify-center gap-2 p-4 text-center">
                        <Loader2 className="w-6 h-6 animate-spin text-[#e44d2e]" />
                        <span className="text-xs font-medium text-[#161514]">
                          {draft.message}
                        </span>
                      </div>
                    )}
                    {draft.status === 'rejected' && (
                      <div className="absolute inset-0 bg-[#161514]/85 text-white flex flex-col items-center justify-center gap-2 p-5 text-center">
                        <ShieldAlert className="w-7 h-7 text-[#e59f0d]" />
                        <p className="text-xs font-semibold">Upload blocked</p>
                        <p className="text-xs text-white/80 leading-relaxed">
                          {draft.message}
                        </p>
                      </div>
                    )}
                  </div>

                  {draft.status !== 'rejected' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f4f3ef]">
                        <button
                          type="button"
                          onClick={() => updateDraft(draft.draftId, { useCutout: true })}
                          className={`min-h-[34px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            draft.useCutout
                              ? 'bg-white text-[#161514] shadow-xs'
                              : 'text-[#5c5955]'
                          }`}
                        >
                          Clean cutout
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDraft(draft.draftId, { useCutout: false })}
                          className={`min-h-[34px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            !draft.useCutout
                              ? 'bg-white text-[#161514] shadow-xs'
                              : 'text-[#5c5955]'
                          }`}
                        >
                          Original
                        </button>
                      </div>

                      {draft.useCutout && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-[#5c5955]">
                            <span className="inline-flex items-center gap-1">
                              <SlidersHorizontal className="w-3 h-3" />
                              Cutout sensitivity
                            </span>
                            <span className="tabular-nums">{draft.tolerance}</span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={65}
                            value={draft.tolerance}
                            onChange={(e) =>
                              void handleAdjustTolerance(draft, Number(e.target.value))
                            }
                            className="w-full accent-[#161514]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setDrafts((prev) => prev.filter((item) => item.draftId !== draft.draftId))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b91c1c] hover:underline cursor-pointer min-h-[32px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove from queue
                  </button>
                </div>

                {/* Editable AI tags */}
                {draft.status === 'rejected' ? (
                  <div className="md:col-span-8 flex items-center">
                    <p className="text-sm text-[#5c5955] leading-relaxed">
                      To keep StyleSpin safe and private for everyone, this photo won&apos;t
                      be saved. Please remove it and upload another item from your closet.
                    </p>
                  </div>
                ) : (
                  <div className="md:col-span-8 space-y-3.5">
                    {draft.status === 'error' && (
                      <p className="text-xs font-medium text-[#b91c1c]">{draft.message}</p>
                    )}
                    {draft.status === 'ready' && (
                      <p className="text-xs text-[#5c5955]">{draft.message}</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[#5c5955] mb-1">
                          Title
                        </label>
                        <input
                          type="text"
                          value={draft.title}
                          maxLength={80}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { title: e.target.value })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#5c5955] mb-1">
                          Category
                        </label>
                        <select
                          value={draft.category}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              category: e.target.value as GarmentCategory,
                            })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#e7e4dc] text-sm bg-white focus:outline-none focus:border-[#161514]"
                        >
                          {GARMENT_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#5c5955] mb-1">
                          Pattern
                        </label>
                        <select
                          value={draft.pattern}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { pattern: e.target.value })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#e7e4dc] text-sm bg-white focus:outline-none focus:border-[#161514]"
                        >
                          {PATTERNS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                          {!PATTERNS.includes(draft.pattern) && (
                            <option value={draft.pattern}>{draft.pattern}</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#5c5955] mb-1">
                          Main color
                        </label>
                        <input
                          type="text"
                          value={draft.color}
                          maxLength={40}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { color: e.target.value })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#5c5955] mb-1">
                          Fabric
                        </label>
                        <input
                          type="text"
                          value={draft.fabric}
                          maxLength={50}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { fabric: e.target.value })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                        Seasons
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {SEASONS.map((s) => {
                          const active = draft.seasons.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => toggleDraftSeason(draft, s)}
                              aria-pressed={active}
                              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#161514] text-white border-[#161514]'
                                  : 'bg-white text-[#5c5955] border-[#e7e4dc]'
                              }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                        Occasions
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {OCCASIONS.map((o) => {
                          const active = draft.occasions.includes(o);
                          return (
                            <button
                              key={o}
                              type="button"
                              onClick={() => toggleDraftOccasion(draft, o)}
                              aria-pressed={active}
                              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#2347d1] text-white border-[#2347d1]'
                                  : 'bg-white text-[#5c5955] border-[#e7e4dc]'
                              }`}
                            >
                              {o}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {saveError && (
            <p className="text-sm text-[#b91c1c]" role="alert">
              {saveError}
            </p>
          )}
        </div>

        {/* Sticky footer */}
        <div className="px-6 py-4 border-t border-[#e7e4dc] flex items-center justify-between gap-3 shrink-0 bg-white pb-safe">
          <span className="text-xs text-[#5c5955] tabular-nums">
            {saveableDrafts.length} {saveableDrafts.length === 1 ? 'piece' : 'pieces'} ready
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={savingAll}
              className="min-h-[44px] px-4 rounded-xl border border-[#e7e4dc] text-sm font-medium text-[#161514] hover:bg-[#f4f3ef] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingAll || hasProcessing || saveableDrafts.length === 0}
              onClick={() => void handleSaveAll()}
              className="min-h-[44px] px-5 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {savingAll
                ? 'Saving...'
                : saveableDrafts.length > 1
                  ? `Save ${saveableDrafts.length} pieces`
                  : 'Save to closet'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
