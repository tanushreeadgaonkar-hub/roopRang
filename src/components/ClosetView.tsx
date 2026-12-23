import { useMemo, useState } from 'react';
import {
  LayoutGrid,
  Layers,
  Plus,
  Search,
  Shirt,
  X,
} from 'lucide-react';
import {
  GARMENT_CATEGORIES,
  OCCASIONS,
  SEASONS,
  type Garment,
  type GarmentCategory,
  type Occasion,
  type Season,
} from '../types';
import { GarmentCard } from './GarmentCard';

interface ClosetViewProps {
  garments: Garment[];
  loading: boolean;
  seeding: boolean;
  onOpenAdd: () => void;
  onLoadStarters: () => void;
  onSelectGarment: (garment: Garment) => void;
}

export function ClosetView({
  garments,
  loading,
  seeding,
  onOpenAdd,
  onLoadStarters,
  onSelectGarment,
}: ClosetViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'groups'>('grid');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<GarmentCategory | 'all'>('all');
  const [seasonFilter, setSeasonFilter] = useState<Season | 'all'>('all');
  const [occasionFilter, setOccasionFilter] = useState<Occasion | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return garments.filter((g) => {
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      if (seasonFilter !== 'all' && !g.seasons.includes(seasonFilter)) return false;
      if (occasionFilter !== 'all' && !g.occasions.includes(occasionFilter)) return false;
      if (q) {
        const hay = [
          g.title,
          g.color,
          g.secondaryColor,
          g.fabric,
          g.pattern,
          g.notes,
          g.category,
          ...g.seasons,
          ...g.occasions,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [garments, search, categoryFilter, seasonFilter, occasionFilter]);

  const grouped = useMemo(() => {
    return GARMENT_CATEGORIES.map((cat) => ({
      ...cat,
      items: filtered.filter((g) => g.category === cat.id),
    })).filter((group) => group.items.length > 0);
  }, [filtered]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    categoryFilter !== 'all' ||
    seasonFilter !== 'all' ||
    occasionFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setSeasonFilter('all');
    setOccasionFilter('all');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-56 rounded-xl bg-[#e7e4dc]/60 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="space-y-2.5">
              <div className="aspect-square rounded-2xl bg-[#f4f3ef] animate-pulse" />
              <div className="h-4 w-2/3 rounded bg-[#e7e4dc]/70 animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-[#e7e4dc]/50 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial section header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161514]">
            Your closet
          </h1>
          <p className="text-sm text-[#5c5955] mt-1 tabular-nums">
            {garments.length === 0
              ? 'Ready for your first upload'
              : `${garments.length} ${garments.length === 1 ? 'piece' : 'pieces'} cataloged · Tap any item to edit tags`}
          </p>
        </div>

        {garments.length > 0 && (
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#f4f3ef] self-start sm:self-auto"
            role="group"
            aria-label="Closet layout"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-[#161514] shadow-xs'
                  : 'text-[#5c5955] hover:text-[#161514]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('groups')}
              aria-pressed={viewMode === 'groups'}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'groups'
                  ? 'bg-white text-[#161514] shadow-xs'
                  : 'text-[#5c5955] hover:text-[#161514]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Groups
            </button>
          </div>
        )}
      </div>

      {garments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#e7e4dc] px-6 py-14 sm:py-16 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#f4f3ef] text-[#161514] flex items-center justify-center mx-auto">
            <Shirt className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="font-display text-2xl font-bold text-[#161514]">
              Start your digital wardrobe
            </h2>
            <p className="text-sm text-[#5c5955] leading-relaxed">
              Add photos from your camera or gallery to remove backgrounds automatically
              and tag every piece by color, fabric, season, and occasion.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAdd}
              className="min-h-[46px] px-6 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add clothes
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={onLoadStarters}
              className="min-h-[46px] px-5 rounded-xl border border-[#e7e4dc] bg-white hover:bg-[#f4f3ef] text-[#161514] text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? 'Loading samples...' : 'Load 4 sample pieces'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Search & filter bar */}
          <div className="space-y-3 pb-4 border-b border-[#e7e4dc]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 relative">
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-[#5c5955] absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search color, fabric, item name..."
                  className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-[#e7e4dc] bg-white text-sm focus:outline-none focus:border-[#161514]"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#5c5955] hover:bg-[#f4f3ef] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter by season"
                  value={seasonFilter}
                  onChange={(e) => setSeasonFilter(e.target.value as Season | 'all')}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] bg-white text-sm focus:outline-none focus:border-[#161514]"
                >
                  <option value="all">All seasons</option>
                  {SEASONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter by occasion"
                  value={occasionFilter}
                  onChange={(e) => setOccasionFilter(e.target.value as Occasion | 'all')}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#e7e4dc] bg-white text-sm focus:outline-none focus:border-[#161514]"
                >
                  <option value="all">All occasions</option>
                  {OCCASIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category filter row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                aria-pressed={categoryFilter === 'all'}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  categoryFilter === 'all'
                    ? 'bg-[#161514] text-white border-[#161514]'
                    : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#161514]/40'
                }`}
              >
                All ({garments.length})
              </button>
              {GARMENT_CATEGORIES.map((cat) => {
                const count = garments.filter((g) => g.category === cat.id).length;
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border tabular-nums ${
                      active
                        ? 'bg-[#161514] text-white border-[#161514]'
                        : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#161514]/40'
                    }`}
                  >
                    {cat.label}
                    {count > 0 ? ` (${count})` : ''}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[36px] px-3 text-xs font-semibold text-[#e44d2e] hover:underline whitespace-nowrap shrink-0 cursor-pointer ml-1"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Results */}
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-medium text-[#161514]">
                No pieces match your current search or filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-4 rounded-xl border border-[#e7e4dc] bg-white text-xs font-semibold text-[#161514] hover:bg-[#f4f3ef] cursor-pointer"
              >
                Show all pieces
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-7">
              {filtered.map((garment) => (
                <GarmentCard
                  key={garment.id}
                  garment={garment}
                  onSelect={onSelectGarment}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-10">
              {grouped.map((group) => (
                <section key={group.id} className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[#e7e4dc] pb-2">
                    <h2 className="font-display text-2xl font-bold text-[#161514]">
                      {group.label}
                    </h2>
                    <span className="text-xs text-[#5c5955] tabular-nums">
                      {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-7">
                    {group.items.map((garment) => (
                      <GarmentCard
                        key={garment.id}
                        garment={garment}
                        onSelect={onSelectGarment}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
