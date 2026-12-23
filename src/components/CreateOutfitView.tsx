import { useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Shirt,
  Sun,
} from 'lucide-react';
import {
  MOODS,
  OCCASIONS,
  PRESET_CITIES,
  sanitizeId,
  type Garment,
  type Mood,
  type Occasion,
  type Outfit,
  type StyledOutfitResponse,
  type StylePreference,
  type TrendsPayload,
  type WeatherSnapshot,
} from '../types';
import { OutfitPreview } from './OutfitPreview';

interface CreateOutfitViewProps {
  garments: Garment[];
  outfits: Outfit[];
  stylePreferences: StylePreference[];
  seeding: boolean;
  onOpenAdd: () => void;
  onLoadStarters: () => void;
  onPersistOutfit: (outfit: Omit<Outfit, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateOutfit: (
    id: string,
    updates: Partial<
      Pick<Outfit, 'garmentIds' | 'liked' | 'disliked' | 'saved' | 'swappedCount'>
    >
  ) => Promise<void>;
}

const DEFAULT_CITY = PRESET_CITIES[0];

export function CreateOutfitView({
  garments,
  outfits,
  stylePreferences,
  seeding,
  onOpenAdd,
  onLoadStarters,
  onPersistOutfit,
  onUpdateOutfit,
}: CreateOutfitViewProps) {
  const [occasion, setOccasion] = useState<Occasion>('Casual');
  const [mood, setMood] = useState<Mood>('Fusion');
  const [selectedCityLabel, setSelectedCityLabel] = useState(DEFAULT_CITY.label);
  const [weather, setWeather] = useState<WeatherSnapshot>({
    tempC: 24,
    feelsLikeC: 25,
    condition: 'Mild',
    isRainy: false,
    humidity: 58,
    locationLabel: DEFAULT_CITY.label,
    seasonHint: 'Spring',
  });
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [trends, setTrends] = useState<TrendsPayload | null>(null);

  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [activeOutfitId, setActiveOutfitId] = useState<string | null>(null);
  const [activeOutfit, setActiveOutfit] = useState<StyledOutfitResponse | null>(null);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [swappedCount, setSwappedCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [avoidComboIds, setAvoidComboIds] = useState<string[]>([]);

  const fetchWeather = async (lat: number, lon: number, label: string) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const res = await fetch(
        `/api/weather?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(
          String(lon)
        )}&label=${encodeURIComponent(label)}`
      );
      if (!res.ok) throw new Error('Weather unavailable');
      const data = (await res.json()) as WeatherSnapshot;
      setWeather(data);
    } catch {
      setWeatherError('Using mild default weather');
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    void fetchWeather(DEFAULT_CITY.lat, DEFAULT_CITY.lon, DEFAULT_CITY.label);
    fetch('/api/trends')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: TrendsPayload | null) => {
        if (data?.trends) setTrends(data);
      })
      .catch(() => undefined);
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setWeatherError('Location not supported by browser.');
      return;
    }
    setWeatherLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedCityLabel('Local weather');
        void fetchWeather(pos.coords.latitude, pos.coords.longitude, 'Local weather');
      },
      () => {
        setWeatherLoading(false);
        setWeatherError('Location permission skipped—pick a city instead.');
      },
      { timeout: 6000 }
    );
  };

  const handleCityChange = (label: string) => {
    setSelectedCityLabel(label);
    const city = PRESET_CITIES.find((c) => c.label === label);
    if (city) void fetchWeather(city.lat, city.lon, city.label);
  };

  const selectedGarments = useMemo(() => {
    if (!activeOutfit) return [];
    const byId = new Map(garments.map((g) => [g.id, g]));
    return activeOutfit.garmentIds
      .map((id) => byId.get(id))
      .filter((g): g is Garment => Boolean(g));
  }, [activeOutfit, garments]);

  const relevantTrend = useMemo(() => {
    if (!trends?.trends.length) return null;
    return (
      trends.trends.find(
        (t) => t.season === weather.seasonHint || t.season === 'All Seasons'
      ) ?? trends.trends[0]
    );
  }, [trends, weather.seasonHint]);

  const handleStyleMe = async (isRegenerate = false) => {
    if (garments.length === 0) return;
    setGenerating(true);
    setGenError(null);

    const nextAvoid =
      isRegenerate && activeOutfit
        ? Array.from(new Set([...avoidComboIds, activeOutfit.garmentIds.join(',')]))
        : avoidComboIds;
    if (isRegenerate && activeOutfit) setAvoidComboIds(nextAvoid);

    const likedCombos = outfits
      .filter((o) => o.liked)
      .slice(0, 6)
      .map((o) => `${o.occasion}/${o.mood}: ${o.title}`);
    const dislikedCombos = outfits
      .filter((o) => o.disliked)
      .slice(0, 6)
      .map((o) => `${o.occasion}/${o.mood}: ${o.garmentIds.join(',')}`);

    try {
      const res = await fetch('/api/style-outfit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          garments: garments.map((g) => ({
            id: g.id,
            title: g.title,
            category: g.category,
            color: g.color,
            secondaryColor: g.secondaryColor,
            pattern: g.pattern,
            fabric: g.fabric,
            seasons: g.seasons,
            occasions: g.occasions,
          })),
          occasion,
          mood,
          weather: {
            tempC: weather.tempC,
            condition: weather.condition,
            isRainy: weather.isRainy,
            seasonHint: weather.seasonHint,
          },
          stylePreferences,
          feedbackSummary: {
            likedCombos,
            dislikedCombos,
            avoidComboIds: nextAvoid.slice(-6),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(
          (data as { error?: string })?.error ?? 'Could not style an outfit right now.'
        );
        return;
      }

      setActiveOutfit(data as StyledOutfitResponse);
      setActiveOutfitId(null);
      setLiked(false);
      setDisliked(false);
      setSaved(false);
      setSwappedCount(0);
    } catch {
      setGenError('Network error while contacting styling engine.');
    } finally {
      setGenerating(false);
    }
  };

  const ensurePersisted = async (overrides: {
    liked?: boolean;
    disliked?: boolean;
    saved?: boolean;
    garmentIds?: string[];
    swappedCount?: number;
  }) => {
    if (!activeOutfit) return;
    setSaving(true);
    try {
      const nextLiked = overrides.liked ?? liked;
      const nextDisliked = overrides.disliked ?? disliked;
      const nextSaved = overrides.saved ?? saved;
      const nextIds = overrides.garmentIds ?? activeOutfit.garmentIds;
      const nextSwapped = overrides.swappedCount ?? swappedCount;

      if (!activeOutfitId) {
        const id = sanitizeId('outfit');
        await onPersistOutfit({
          id,
          title: activeOutfit.title,
          garmentIds: nextIds,
          occasion,
          mood,
          stylingNote: activeOutfit.stylingNote,
          trendHighlight: activeOutfit.trendHighlight,
          missingNotice: activeOutfit.missingNotice,
          weatherLabel: `${weather.tempC}°C ${weather.condition}`,
          liked: nextLiked,
          disliked: nextDisliked,
          saved: nextSaved,
          swappedCount: nextSwapped,
        });
        setActiveOutfitId(id);
      } else {
        await onUpdateOutfit(activeOutfitId, {
          garmentIds: nextIds,
          liked: nextLiked,
          disliked: nextDisliked,
          saved: nextSaved,
          swappedCount: nextSwapped,
        });
      }
      setLiked(nextLiked);
      setDisliked(nextDisliked);
      setSaved(nextSaved);
      setSwappedCount(nextSwapped);
    } finally {
      setSaving(false);
    }
  };

  const handleSwapItem = (oldId: string, newId: string) => {
    if (!activeOutfit) return;
    const nextIds = activeOutfit.garmentIds.map((id) => (id === oldId ? newId : id));
    const nextSwapped = swappedCount + 1;
    setActiveOutfit({ ...activeOutfit, garmentIds: nextIds });
    setSwappedCount(nextSwapped);
    if (activeOutfitId) {
      void onUpdateOutfit(activeOutfitId, {
        garmentIds: nextIds,
        swappedCount: nextSwapped,
      });
    }
  };

  if (garments.length === 0) {
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161514]">
            Create outfit
          </h1>
          <p className="text-sm text-[#5c5955] mt-1">
            Add a few clothes first so StyleSpin can build looks from your real closet.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#e7e4dc] px-6 py-14 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#f4f3ef] text-[#161514] flex items-center justify-center mx-auto">
            <Shirt className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="font-display text-2xl font-bold text-[#161514]">
              Your closet is empty
            </h2>
            <p className="text-sm text-[#5c5955] leading-relaxed">
              StyleSpin only pairs clothes you actually own. Upload a few pieces or load 4
              sample garments to test outfit styling right away.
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
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header + Weather strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161514]">
              What are we dressing for?
            </h1>
            <p className="text-sm text-[#5c5955] tabular-nums">
              Styling exclusively from your {garments.length} closet{' '}
              {garments.length === 1 ? 'piece' : 'pieces'} · {weather.seasonHint} layering
            </p>
          </div>

          {relevantTrend && (
            <div className="rounded-2xl bg-[#f4f3ef] px-4 py-3.5 text-sm">
              <span className="text-xs font-semibold text-[#2347d1]">
                Trend watch · {relevantTrend.season}
              </span>
              <p className="font-semibold text-[#161514] mt-0.5">{relevantTrend.title}</p>
              <p className="text-xs text-[#5c5955] mt-0.5 leading-relaxed">
                {relevantTrend.summary}
              </p>
            </div>
          )}
        </div>

        {/* Live Weather card */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#e7e4dc] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#5c5955] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {weather.locationLabel}
              </p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="font-display text-4xl font-bold text-[#161514] tabular-nums">
                  {weather.tempC}°C
                </span>
                <span className="text-sm text-[#5c5955]">{weather.condition}</span>
              </div>
              <p className="text-xs text-[#5c5955] mt-1 tabular-nums">
                Feels like {weather.feelsLikeC}°C · Humidity {weather.humidity}%
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#f4f3ef] flex items-center justify-center shrink-0">
              {weather.isRainy ? (
                <CloudRain className="w-6 h-6 text-[#2347d1]" />
              ) : (
                <Sun className="w-6 h-6 text-[#e59f0d]" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#e7e4dc]">
            <select
              aria-label="Choose city for weather"
              value={selectedCityLabel}
              onChange={(e) => handleCityChange(e.target.value)}
              className="min-h-[38px] px-3 rounded-xl border border-[#e7e4dc] bg-white text-xs font-medium text-[#161514] focus:outline-none focus:border-[#161514] flex-1 min-w-[120px]"
            >
              {selectedCityLabel === 'Local weather' && (
                <option value="Local weather">Local weather</option>
              )}
              {PRESET_CITIES.map((city) => (
                <option key={city.label} value={city.label}>
                  {city.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={weatherLoading}
              className="min-h-[38px] px-3 rounded-xl border border-[#e7e4dc] hover:bg-[#f4f3ef] text-xs font-medium text-[#161514] cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {weatherLoading ? 'Updating...' : 'Use GPS'}
            </button>
          </div>
          {weatherError && <p className="text-xs text-[#5c5955]">{weatherError}</p>}
        </div>
      </div>

      {/* Occasion & Mood controls */}
      <div className="space-y-5 pt-2 border-t border-[#e7e4dc]">
        <div className="space-y-2.5 pt-4">
          <h2 className="text-sm font-semibold text-[#161514]">Occasion</h2>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map((item) => {
              const active = occasion === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setOccasion(item)}
                  aria-pressed={active}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                    active
                      ? 'bg-[#161514] text-white border-[#161514]'
                      : 'bg-white text-[#5c5955] border-[#e7e4dc] hover:border-[#161514]/40'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-[#161514]">Mood</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {MOODS.map((m) => {
              const active = mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  aria-pressed={active}
                  className={`min-h-[58px] p-3 rounded-2xl text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2347d1] text-white border-[#2347d1]'
                      : 'bg-white text-[#161514] border-[#e7e4dc] hover:border-[#2347d1]/50'
                  }`}
                >
                  <span className="block text-xs font-semibold">{m.id}</span>
                  <span
                    className={`block text-[11px] mt-0.5 truncate ${
                      active ? 'text-white/80' : 'text-[#5c5955]'
                    }`}
                  >
                    {m.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleStyleMe(false)}
            className="min-h-[50px] px-8 rounded-2xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            {generating ? 'Styling your look...' : 'Style Me'}
          </button>
          {genError && (
            <p className="text-sm text-[#b91c1c]" role="alert">
              {genError}
            </p>
          )}
        </div>
      </div>

      {/* Generated Outfit Preview */}
      {activeOutfit && selectedGarments.length > 0 && (
        <OutfitPreview
          title={activeOutfit.title}
          selectedGarments={selectedGarments}
          allGarments={garments}
          occasion={occasion}
          mood={mood}
          stylingNote={activeOutfit.stylingNote}
          trendHighlight={activeOutfit.trendHighlight}
          colorHarmony={activeOutfit.colorHarmony}
          missingNotice={activeOutfit.missingNotice}
          weatherLabel={`${weather.tempC}°C ${weather.condition}`}
          liked={liked}
          disliked={disliked}
          saved={saved}
          regenerating={generating}
          saving={saving}
          onSwapItem={handleSwapItem}
          onRegenerate={() => void handleStyleMe(true)}
          onLike={() => void ensurePersisted({ liked: !liked, disliked: false })}
          onDislike={() => void ensurePersisted({ disliked: !disliked, liked: false })}
          onSave={() => void ensurePersisted({ saved: !saved })}
          onOpenAdd={onOpenAdd}
        />
      )}
    </div>
  );
}
