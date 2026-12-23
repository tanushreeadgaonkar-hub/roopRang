import { useState } from 'react';
import { Check, Shirt, Trash2, X } from 'lucide-react';
import {
  GARMENT_CATEGORIES,
  OCCASIONS,
  PATTERNS,
  SEASONS,
  type Garment,
  type GarmentCategory,
  type Occasion,
  type Season,
} from '../types';

interface GarmentDetailModalProps {
  garment: Garment;
  onClose: () => void;
  onSave: (
    id: string,
    updates: {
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
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GarmentDetailModal({
  garment,
  onClose,
  onSave,
  onDelete,
}: GarmentDetailModalProps) {
  const [title, setTitle] = useState(garment.title);
  const [category, setCategory] = useState<GarmentCategory>(garment.category);
  const [color, setColor] = useState(garment.color);
  const [secondaryColor, setSecondaryColor] = useState(garment.secondaryColor);
  const [pattern, setPattern] = useState(garment.pattern);
  const [fabric, setFabric] = useState(garment.fabric);
  const [seasons, setSeasons] = useState<Season[]>(garment.seasons);
  const [occasions, setOccasions] = useState<Occasion[]>(garment.occasions);
  const [notes, setNotes] = useState(garment.notes);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const toggleSeason = (s: Season) => {
    setSeasons((prev) => {
      if (prev.includes(s)) {
        return prev.length > 1 ? prev.filter((item) => item !== s) : prev;
      }
      return prev.length < 4 ? [...prev, s] : prev;
    });
  };

  const toggleOccasion = (o: Occasion) => {
    setOccasions((prev) => {
      if (prev.includes(o)) {
        return prev.length > 1 ? prev.filter((item) => item !== o) : prev;
      }
      return prev.length < 8 ? [...prev, o] : prev;
    });
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Please enter a short name for this item.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(garment.id, {
        title: title.trim(),
        category,
        color: color.trim() || 'Neutral',
        secondaryColor: secondaryColor.trim(),
        pattern: pattern.trim() || 'Solid',
        fabric: fabric.trim() || 'Cotton',
        seasons,
        occasions,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDelete(garment.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete item.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${garment.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-3xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col">
        {/* Grab handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#e7e4dc] mx-auto mt-3 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e7e4dc] shrink-0">
          <h2 className="font-display text-xl font-bold text-[#161514] truncate">
            Edit wardrobe piece
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#5c5955] hover:bg-[#f4f3ef] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5">
            <div className="aspect-square rounded-2xl bg-[#f4f3ef] overflow-hidden flex items-center justify-center">
              {!imgFailed && garment.imageUrl ? (
                <img
                  src={garment.imageUrl}
                  alt={garment.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-contain p-4"
                />
              ) : (
                <Shirt className="w-12 h-12 text-[#5c5955] opacity-50" />
              )}
            </div>
            <p className="mt-3 text-xs text-[#5c5955]">
              Approved by safety check · Stored privately in your closet
            </p>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                Piece name
              </label>
              <input
                type="text"
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] text-sm bg-white focus:outline-none focus:border-[#161514]"
                >
                  {GARMENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                  Pattern
                </label>
                <select
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] text-sm bg-white focus:outline-none focus:border-[#161514]"
                >
                  {PATTERNS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  {!PATTERNS.includes(pattern) && (
                    <option value={pattern}>{pattern}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                  Main color
                </label>
                <input
                  type="text"
                  value={color}
                  maxLength={40}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                  Accent
                </label>
                <input
                  type="text"
                  value={secondaryColor}
                  maxLength={40}
                  placeholder="Optional"
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                  Fabric
                </label>
                <input
                  type="text"
                  value={fabric}
                  maxLength={50}
                  onChange={(e) => setFabric(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#5c5955] mb-2">
                Seasons
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SEASONS.map((s) => {
                  const active = seasons.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSeason(s)}
                      aria-pressed={active}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-[#161514] text-white border-[#161514]'
                          : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#161514]/40'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#5c5955] mb-2">
                Occasions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OCCASIONS.map((o) => {
                  const active = occasions.includes(o);
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => toggleOccasion(o)}
                      aria-pressed={active}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-[#2347d1] text-white border-[#2347d1]'
                          : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#2347d1]/50'
                      }`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5c5955] mb-1.5">
                Styling note
              </label>
              <textarea
                rows={2}
                value={notes}
                maxLength={240}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#e7e4dc] text-sm focus:outline-none focus:border-[#161514] resize-none"
              />
            </div>

            {error && (
              <p className="text-sm text-[#b91c1c]" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-[#e7e4dc] flex flex-wrap items-center justify-between gap-3 shrink-0 bg-white pb-safe">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[44px] px-3 rounded-xl text-sm font-medium text-[#b91c1c] hover:bg-[#fef2f2] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              Remove
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#b91c1c]">Remove permanently?</span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="min-h-[38px] px-3 rounded-xl bg-[#b91c1c] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {deleting ? 'Removing...' : 'Yes, delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[38px] px-2.5 text-xs text-[#5c5955] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[#e7e4dc] text-sm font-medium text-[#161514] hover:bg-[#f4f3ef] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="min-h-[44px] px-5 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
