import { useState } from 'react';
import { ArrowRight, Check, Lock, ShieldCheck } from 'lucide-react';
import {
  HERO_IMAGE_PATH,
  STYLE_PREFERENCE_OPTIONS,
  type StylePreference,
} from '../types';

interface OnboardingViewProps {
  mode: 'auth' | 'preferences';
  userName?: string;
  initialPreferences?: StylePreference[];
  initialConsent?: boolean;
  isBusy: boolean;
  error: string | null;
  onSignIn: () => void;
  onCompletePreferences: (
    preferences: StylePreference[],
    consentGiven: boolean,
    hasFullBodyPhoto: boolean
  ) => void;
}

export function OnboardingView({
  mode,
  userName,
  initialPreferences = ['unisex', 'fusion'],
  initialConsent = false,
  isBusy,
  error,
  onSignIn,
  onCompletePreferences,
}: OnboardingViewProps) {
  const [selected, setSelected] = useState<StylePreference[]>(initialPreferences);
  const [consent, setConsent] = useState(initialConsent);
  const [wantsTryOnLater, setWantsTryOnLater] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const togglePref = (id: StylePreference) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#161514]">
      <main className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-8 lg:py-12 min-h-screen flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left editorial column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2 lg:py-6">
            <div className="space-y-8">
              <div className="text-xl font-display font-bold tracking-tight text-[#161514]">
                StyleSpin
              </div>

              {mode === 'auth' ? (
                <div className="space-y-6">
                  <p className="text-sm font-medium text-[#e44d2e]">
                    Your digital wardrobe, Stage 1
                  </p>
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-[#161514]">
                    Every outfit starts with the clothes you already own.
                  </h1>
                  <p className="text-base text-[#5c5955] leading-relaxed max-w-xl">
                    Photograph your wardrobe, remove messy backgrounds automatically,
                    and organize every piece with editable AI tags in a private closet
                    built for every style.
                  </p>

                  <div className="pt-2 space-y-4 max-w-md">
                    <button
                      type="button"
                      onClick={onSignIn}
                      disabled={isBusy}
                      className="w-full min-h-[50px] px-6 py-3 rounded-2xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                    >
                      {isBusy ? 'Signing you in...' : 'Continue with Google'}
                      {!isBusy && <ArrowRight className="w-4 h-4" />}
                    </button>

                    {error && (
                      <p className="text-sm text-[#b91c1c]" role="alert">
                        {error}
                      </p>
                    )}

                    <div className="pt-4 border-t border-[#e7e4dc] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#5c5955]">
                      <div className="flex items-start gap-2.5">
                        <Lock className="w-4 h-4 text-[#161514] shrink-0 mt-0.5" />
                        <span>Private per-account storage with one-tap full deletion</span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#161514] shrink-0 mt-0.5" />
                        <span>Safety screening & explicit consent before AI tagging</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <p className="text-sm font-medium text-[#e44d2e]">
                    Welcome{userName ? `, ${userName.split(' ')[0]}` : ''}
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-[#161514]">
                    Pick the styles that feel like you.
                  </h1>
                  <p className="text-sm text-[#5c5955] leading-relaxed max-w-lg">
                    Choose as many as you like. You can update these anytime from your
                    profile.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-xl">
                    {STYLE_PREFERENCE_OPTIONS.map((opt) => {
                      const active = selected.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => togglePref(opt.id)}
                          aria-pressed={active}
                          className={`min-h-[68px] p-3.5 rounded-2xl text-left transition-all cursor-pointer border ${
                            active
                              ? 'bg-[#161514] text-white border-[#161514]'
                              : 'bg-white text-[#161514] border-[#e7e4dc] hover:border-[#161514]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold">{opt.label}</span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <p
                            className={`text-xs mt-1 leading-snug ${
                              active ? 'text-white/75' : 'text-[#5c5955]'
                            }`}
                          >
                            {opt.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Consent & optional future try-on */}
                  <div className="space-y-3 pt-2 max-w-xl border-t border-[#e7e4dc]">
                    <label className="flex items-start gap-3 pt-3 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#e44d2e] shrink-0"
                      />
                      <span className="text-sm text-[#161514] leading-relaxed">
                        I consent to StyleSpin screening my clothing photos for safety and
                        suggesting garment tags. Photos stay private to my account and can
                        be deleted anytime.
                      </span>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
                      <input
                        type="checkbox"
                        checked={wantsTryOnLater}
                        onChange={(e) => setWantsTryOnLater(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#2347d1] shrink-0"
                      />
                      <span className="text-xs text-[#5c5955] leading-relaxed">
                        Optional: remind me when Avatar Try-On launches in Stage 4 (no
                        full-body photo needed right now).
                      </span>
                    </label>
                  </div>

                  {error && (
                    <p className="text-sm text-[#b91c1c]" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        onCompletePreferences(selected, consent, wantsTryOnLater)
                      }
                      className="min-h-[48px] px-7 py-3 rounded-2xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isBusy ? 'Saving...' : 'Open my closet'}
                      {!isBusy && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-8 text-xs text-[#5c5955] flex flex-wrap items-center gap-2">
              <span>Inclusive styling</span>
              <span aria-hidden="true">·</span>
              <span>Private uploads</span>
              <span aria-hidden="true">·</span>
              <span>Body-positive notes</span>
            </div>
          </div>

          {/* Right editorial photo column */}
          <div className="lg:col-span-6">
            <div className="relative h-[360px] sm:h-[460px] lg:h-full lg:min-h-[600px] w-full rounded-3xl overflow-hidden bg-[#f4f3ef]">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Overhead editorial flat-lay of an inclusive wardrobe with ivory linen shirt, indigo denim jacket, marigold embroidered kurta, sage trousers, and white sneakers"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#f4f3ef] via-[#e9e6de] to-[#ded9cc] flex items-center justify-center p-8 text-center">
                  <p className="font-display text-2xl text-[#161514]">
                    Curated flat-lay wardrobe studio
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent">
                <p className="text-white font-display text-xl sm:text-2xl font-semibold leading-snug">
                  Mix western basics, everyday unisex cuts, and festive ethnic pieces.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
