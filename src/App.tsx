import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Bookmark, Loader2, Plus, Shirt, Sparkles, User as UserIcon } from 'lucide-react';
import {
  auth,
  createGarment,
  createOutfit,
  createUserProfile,
  deleteAllUserData,
  deleteGarment,
  deleteOutfit,
  listGarments,
  listOutfits,
  loadUserProfile,
  signInWithGoogle,
  signOutUser,
  updateGarment,
  updateOutfit,
  updateUserProfile,
} from './lib/firebase';
import { launchConfetti } from './lib/confetti';
import {
  sanitizeId,
  STARTER_GARMENTS,
  type Garment,
  type GarmentCategory,
  type Occasion,
  type Outfit,
  type Season,
  type StylePreference,
  type UserProfile,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingView } from './components/OnboardingView';
import { ClosetView } from './components/ClosetView';
import { CreateOutfitView } from './components/CreateOutfitView';
import { AddClothesModal } from './components/AddClothesModal';
import { GarmentDetailModal } from './components/GarmentDetailModal';
import { SavedLooksView } from './components/SavedLooksView';
import { ProfileView } from './components/ProfileView';

type TabId = 'closet' | 'style' | 'saved' | 'profile';

function StyleSpinApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('style');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedGarment, setSelectedGarment] = useState<Garment | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshCloset = useCallback(async (uid: string) => {
    const items = await listGarments(uid);
    setGarments(items);
  }, []);

  const refreshOutfits = useCallback(async (uid: string) => {
    const items = await listOutfits(uid);
    setOutfits(items);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setGarments([]);
      setOutfits([]);
      setLoadingData(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoadingData(true);
      try {
        const existingProfile = await loadUserProfile(user.uid);
        if (cancelled) return;
        setProfile(existingProfile);
        if (existingProfile?.onboardingComplete) {
          const [items, savedOutfits] = await Promise.all([
            listGarments(user.uid),
            listOutfits(user.uid),
          ]);
          if (!cancelled) {
            setGarments(items);
            setOutfits(savedOutfits);
          }
        } else {
          setGarments([]);
          setOutfits([]);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to load your profile.'
          );
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was cancelled. Tap continue whenever you are ready.');
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Could not sign in with Google.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCompletePreferences = async (
    stylePreferences: StylePreference[],
    consentGiven: boolean,
    hasFullBodyPhoto: boolean
  ) => {
    if (!user) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const newProfile = {
        uid: user.uid,
        displayName: user.displayName || 'StyleSpin Member',
        email: user.email || '',
        stylePreferences,
        consentGiven,
        consentAt: null,
        hasFullBodyPhoto,
        onboardingComplete: true,
      };
      if (profile) {
        await updateUserProfile(user.uid, {
          stylePreferences,
          consentGiven,
          hasFullBodyPhoto,
          onboardingComplete: true,
        });
      } else {
        await createUserProfile(newProfile);
      }
      setProfile({
        ...newProfile,
      });
      await refreshCloset(user.uid);
      showToast('Welcome to StyleSpin! Your private closet is ready.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not save preferences.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGrantConsent = async () => {
    if (!user || !profile) return;
    await updateUserProfile(user.uid, { consentGiven: true });
    setProfile({ ...profile, consentGiven: true });
  };

  const handleSaveGarment = async (
    garment: Omit<Garment, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    await createGarment(user.uid, garment);
    await refreshCloset(user.uid);
    showToast(`Saved "${garment.title}" to your closet.`);
  };

  const handleUpdateGarment = async (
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
  ) => {
    if (!user) return;
    await updateGarment(user.uid, id, updates);
    await refreshCloset(user.uid);
    showToast('Updated garment tags.');
  };

  const handleDeleteGarment = async (id: string) => {
    if (!user) return;
    await deleteGarment(user.uid, id);
    await refreshCloset(user.uid);
    showToast('Removed piece from your closet.');
  };

  const handleLoadStarters = async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      for (const sample of STARTER_GARMENTS) {
        await createGarment(user.uid, {
          ...sample,
          id: sanitizeId('sample'),
        });
      }
      await refreshCloset(user.uid);
      showToast('Added 4 sample pieces to explore your closet.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load sample pieces.');
    } finally {
      setSeeding(false);
    }
  };

  const handleUpdateProfile = async (updates: {
    stylePreferences: StylePreference[];
    consentGiven: boolean;
  }) => {
    if (!user || !profile) return;
    await updateUserProfile(user.uid, updates);
    setProfile({ ...profile, ...updates });
    showToast('Profile preferences updated.');
  };

  const handlePersistOutfit = async (
    outfit: Omit<Outfit, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    await createOutfit(user.uid, outfit);
    await refreshOutfits(user.uid);
    if (outfit.saved) {
      launchConfetti();
      showToast(`Saved "${outfit.title}"!`);
    } else if (outfit.liked) {
      showToast('Thanks—we’ll suggest more vibes like this.');
    } else if (outfit.disliked) {
      showToast('Got it—we’ll steer clear of this pairing.');
    }
  };

  const handleUpdateOutfit = async (
    id: string,
    updates: Partial<
      Pick<Outfit, 'garmentIds' | 'liked' | 'disliked' | 'saved' | 'swappedCount'>
    >
  ) => {
    if (!user) return;
    await updateOutfit(user.uid, id, updates);
    await refreshOutfits(user.uid);
    if (updates.saved === true) {
      launchConfetti();
      showToast('Look saved to your collection.');
    } else if (updates.saved === false) {
      showToast('Removed from saved looks.');
    }
  };

  const handleDeleteOutfit = async (id: string) => {
    if (!user) return;
    await deleteOutfit(user.uid, id);
    await refreshOutfits(user.uid);
    showToast('Deleted outfit from your history.');
  };

  const handleSignOut = async () => {
    await signOutUser();
    setActiveTab('style');
  };

  const handleDeleteAllData = async () => {
    if (!user) return;
    await deleteAllUserData(user.uid);
    await signOutUser();
    setProfile(null);
    setGarments([]);
    setOutfits([]);
    setActiveTab('style');
    showToast('Your closet and profile were deleted.');
  };

  if (!authReady || (user && loadingData && !profile)) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#e44d2e]" />
        <p className="text-sm text-[#5c5955]">Loading your private closet...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <OnboardingView
        mode="auth"
        isBusy={authBusy}
        error={authError}
        onSignIn={() => void handleSignIn()}
        onCompletePreferences={() => undefined}
      />
    );
  }

  if (!profile || !profile.onboardingComplete) {
    return (
      <OnboardingView
        mode="preferences"
        userName={user.displayName ?? undefined}
        initialPreferences={profile?.stylePreferences ?? ['unisex', 'fusion']}
        initialConsent={profile?.consentGiven ?? false}
        isBusy={authBusy}
        error={authError}
        onSignIn={() => void handleSignIn()}
        onCompletePreferences={(prefs, consent, fullBody) =>
          void handleCompletePreferences(prefs, consent, fullBody)
        }
      />
    );
  }

  const navItems: { id: TabId; label: string }[] = [
    { id: 'style', label: 'Create' },
    { id: 'closet', label: 'Closet' },
    { id: 'saved', label: 'Saved' },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#161514] pb-24 md:pb-12">
      {/* Strict 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-[#fafaf8]/90 backdrop-blur-md border-b border-[#e7e4dc]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('style')}
            className="font-display text-lg font-bold tracking-tight text-[#161514] whitespace-nowrap shrink-0 cursor-pointer"
          >
            StyleSpin
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5c5955]"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#161514] border-[#e44d2e]'
                      : 'border-transparent hover:text-[#161514]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[38px] px-4 rounded-xl bg-[#e44d2e] hover:bg-[#cc4124] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add clothes
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-6 sm:py-8">
        {activeTab === 'style' && (
          <CreateOutfitView
            garments={garments}
            outfits={outfits}
            stylePreferences={profile.stylePreferences}
            seeding={seeding}
            onOpenAdd={() => setShowAddModal(true)}
            onLoadStarters={() => void handleLoadStarters()}
            onPersistOutfit={handlePersistOutfit}
            onUpdateOutfit={handleUpdateOutfit}
          />
        )}

        {activeTab === 'closet' && (
          <ClosetView
            garments={garments}
            loading={loadingData}
            seeding={seeding}
            onOpenAdd={() => setShowAddModal(true)}
            onLoadStarters={() => void handleLoadStarters()}
            onSelectGarment={(g) => setSelectedGarment(g)}
          />
        )}

        {activeTab === 'saved' && (
          <SavedLooksView
            outfits={outfits}
            garments={garments}
            onGoCreate={() => setActiveTab('style')}
            onUpdateOutfit={handleUpdateOutfit}
            onDeleteOutfit={handleDeleteOutfit}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            garmentCount={garments.length}
            onUpdateProfile={handleUpdateProfile}
            onSignOut={handleSignOut}
            onDeleteAllData={handleDeleteAllData}
          />
        )}
      </main>

      {/* Mobile bottom thumb bar (<= 15% height combined with compact top bar) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e7e4dc] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('closet')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'closet' ? 'text-[#e44d2e]' : 'text-[#5c5955]'
            }`}
          >
            <Shirt className="w-5 h-5" />
            <span className="text-[10px] font-medium">Closet</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('style')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'style' ? 'text-[#e44d2e]' : 'text-[#5c5955]'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[10px] font-medium">Style</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            aria-label="Add clothes"
            className="min-h-[44px] flex items-center justify-center cursor-pointer"
          >
            <span className="w-11 h-11 rounded-2xl bg-[#e44d2e] text-white flex items-center justify-center shadow-sm">
              <Plus className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'saved' ? 'text-[#e44d2e]' : 'text-[#5c5955]'
            }`}
          >
            <Bookmark className="w-5 h-5" />
            <span className="text-[10px] font-medium">Saved</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'profile' ? 'text-[#e44d2e]' : 'text-[#5c5955]'
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[10px] font-medium">Profile</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      {showAddModal && (
        <AddClothesModal
          consentGiven={profile.consentGiven}
          onGrantConsent={handleGrantConsent}
          onSaveGarment={handleSaveGarment}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {selectedGarment && (
        <GarmentDetailModal
          garment={selectedGarment}
          onClose={() => setSelectedGarment(null)}
          onSave={handleUpdateGarment}
          onDelete={handleDeleteGarment}
        />
      )}

      {/* Subtle transient confirmation toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl bg-[#161514] text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StyleSpinApp />
    </ErrorBoundary>
  );
}
