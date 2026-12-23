import { useState } from 'react';
import { Check, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import {
  STYLE_PREFERENCE_OPTIONS,
  type StylePreference,
  type UserProfile,
} from '../types';

interface ProfileViewProps {
  profile: UserProfile;
  garmentCount: number;
  onUpdateProfile: (updates: {
    stylePreferences: StylePreference[];
    consentGiven: boolean;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onDeleteAllData: () => Promise<void>;
}

export function ProfileView({
  profile,
  garmentCount,
  onUpdateProfile,
  onSignOut,
  onDeleteAllData,
}: ProfileViewProps) {
  const [selected, setSelected] = useState<StylePreference[]>(profile.stylePreferences);
  const [consent, setConsent] = useState<boolean>(profile.consentGiven);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const togglePref = (id: StylePreference) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setSavedNotice(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await onUpdateProfile({ stylePreferences: selected, consentGiven: consent });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleWipe = async () => {
    setWiping(true);
    setError(null);
    try {
      try {
        window.localStorage.removeItem('stylespin_local_avatar_photo_v1');
      } catch {
        // ignore storage errors
      }
      await onDeleteAllData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account data.');
      setWiping(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e7e4dc] pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161514]">
            {profile.displayName}
          </h1>
          <p className="text-sm text-[#5c5955] mt-1">
            <span>{profile.email}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="tabular-nums">
              {garmentCount} saved {garmentCount === 1 ? 'piece' : 'pieces'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="min-h-[42px] px-4 rounded-xl border border-[#e7e4dc] bg-white hover:bg-[#f4f3ef] text-sm font-medium text-[#161514] inline-flex items-center gap-2 self-start sm:self-auto transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>

      {/* Style preferences */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#161514]">
            Style preferences
          </h2>
          <p className="text-sm text-[#5c5955] mt-0.5">
            Inclusive tags used to personalize your outfit suggestions.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {STYLE_PREFERENCE_OPTIONS.map((opt) => {
            const active = selected.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => togglePref(opt.id)}
                aria-pressed={active}
                className={`min-h-[64px] p-3.5 rounded-2xl text-left border transition-colors cursor-pointer ${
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
                  className={`text-xs mt-1 ${
                    active ? 'text-white/75' : 'text-[#5c5955]'
                  }`}
                >
                  {opt.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy & consent */}
      <section className="space-y-4 pt-6 border-t border-[#e7e4dc]">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#161514] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#161514]">
              Privacy & safety
            </h2>
            <p className="text-sm text-[#5c5955] mt-0.5">
              All photos stay private to your Google account. StyleSpin blocks
              inappropriate uploads and never makes negative comments about any body.
            </p>
          </div>
        </div>

        <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#f4f3ef] cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              setSavedNotice(false);
            }}
            className="mt-1 h-4 w-4 accent-[#e44d2e] shrink-0"
          />
          <span className="text-sm text-[#161514] leading-relaxed">
            Allow StyleSpin to screen uploaded clothing photos for safety and suggest
            editable tags. Turning this off pauses new AI tagging until you opt back in.
          </span>
        </label>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="min-h-[44px] px-5 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {saving ? 'Saving...' : 'Save preferences'}
          </button>
          {savedNotice && (
            <span className="text-xs font-medium text-[#161514]">Preferences saved.</span>
          )}
        </div>
      </section>

      {/* Full data deletion */}
      <section className="space-y-3 pt-6 border-t border-[#e7e4dc]">
        <h2 className="font-display text-xl font-bold text-[#161514]">
          Delete all closet data
        </h2>
        <p className="text-sm text-[#5c5955]">
          Permanently remove your profile, preferences, and every uploaded clothing item
          from StyleSpin. This cannot be undone.
        </p>

        {!confirmWipe ? (
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="min-h-[44px] px-4 rounded-xl border border-[#fecaca] bg-white hover:bg-[#fef2f2] text-[#b91c1c] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            Delete my closet & profile
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={wiping}
              onClick={() => void handleWipe()}
              className="min-h-[44px] px-5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {wiping ? 'Deleting everything...' : 'Confirm permanent deletion'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmWipe(false)}
              className="min-h-[44px] px-4 rounded-xl border border-[#e7e4dc] text-sm font-medium text-[#161514] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {error && (
          <p className="text-sm text-[#b91c1c]" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
