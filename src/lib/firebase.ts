import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { Garment, Outfit, UserProfile } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(
  profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const payload = {
      uid: profile.uid,
      displayName: profile.displayName.trim().slice(0, 80) || 'StyleSpin Member',
      email: profile.email.trim().slice(0, 160),
      stylePreferences: profile.stylePreferences.slice(0, 6),
      consentGiven: Boolean(profile.consentGiven),
      consentAt: profile.consentGiven ? serverTimestamp() : null,
      hasFullBodyPhoto: Boolean(profile.hasFullBodyPhoto),
      onboardingComplete: Boolean(profile.onboardingComplete),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', profile.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'stylePreferences'
      | 'consentGiven'
      | 'hasFullBodyPhoto'
      | 'onboardingComplete'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.displayName !== undefined) {
      payload.displayName = updates.displayName.trim().slice(0, 80) || 'StyleSpin Member';
    }
    if (updates.stylePreferences !== undefined) {
      payload.stylePreferences = updates.stylePreferences.slice(0, 6);
    }
    if (updates.consentGiven !== undefined) {
      payload.consentGiven = Boolean(updates.consentGiven);
      payload.consentAt = updates.consentGiven ? serverTimestamp() : null;
    }
    if (updates.hasFullBodyPhoto !== undefined) {
      payload.hasFullBodyPhoto = Boolean(updates.hasFullBodyPhoto);
    }
    if (updates.onboardingComplete !== undefined) {
      payload.onboardingComplete = Boolean(updates.onboardingComplete);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listGarments(uid: string): Promise<Garment[]> {
  const path = `users/${uid}/garments`;
  try {
    const q = query(
      collection(db, 'users', uid, 'garments'),
      where('ownerId', '==', uid),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Garment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createGarment(
  uid: string,
  garment: Omit<Garment, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}/garments/${garment.id}`;
  try {
    const safeSeasons = garment.seasons.length > 0 ? garment.seasons.slice(0, 4) : ['All Seasons'];
    const safeOccasions = garment.occasions.length > 0 ? garment.occasions.slice(0, 8) : ['Casual'];

    await setDoc(doc(db, 'users', uid, 'garments', garment.id), {
      id: garment.id,
      ownerId: uid,
      title: garment.title.trim().slice(0, 80) || 'Untitled Piece',
      category: garment.category,
      color: garment.color.trim().slice(0, 40) || 'Neutral',
      secondaryColor: garment.secondaryColor.trim().slice(0, 40),
      pattern: garment.pattern.trim().slice(0, 40) || 'Solid',
      fabric: garment.fabric.trim().slice(0, 50) || 'Cotton',
      seasons: safeSeasons,
      occasions: safeOccasions,
      imageUrl: garment.imageUrl.slice(0, 280000),
      notes: garment.notes.trim().slice(0, 240),
      safetyStatus: 'approved',
      wearCount: Math.max(0, Math.min(100000, Math.round(garment.wearCount || 0))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGarment(
  uid: string,
  garmentId: string,
  updates: Partial<
    Pick<
      Garment,
      | 'title'
      | 'category'
      | 'color'
      | 'secondaryColor'
      | 'pattern'
      | 'fabric'
      | 'seasons'
      | 'occasions'
      | 'notes'
      | 'wearCount'
    >
  >
): Promise<void> {
  const path = `users/${uid}/garments/${garmentId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.title !== undefined) payload.title = updates.title.trim().slice(0, 80) || 'Untitled Piece';
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.color !== undefined) payload.color = updates.color.trim().slice(0, 40) || 'Neutral';
    if (updates.secondaryColor !== undefined) payload.secondaryColor = updates.secondaryColor.trim().slice(0, 40);
    if (updates.pattern !== undefined) payload.pattern = updates.pattern.trim().slice(0, 40) || 'Solid';
    if (updates.fabric !== undefined) payload.fabric = updates.fabric.trim().slice(0, 50) || 'Cotton';
    if (updates.seasons !== undefined) {
      payload.seasons = updates.seasons.length > 0 ? updates.seasons.slice(0, 4) : ['All Seasons'];
    }
    if (updates.occasions !== undefined) {
      payload.occasions = updates.occasions.length > 0 ? updates.occasions.slice(0, 8) : ['Casual'];
    }
    if (updates.notes !== undefined) payload.notes = updates.notes.trim().slice(0, 240);
    if (updates.wearCount !== undefined) {
      payload.wearCount = Math.max(0, Math.min(100000, Math.round(updates.wearCount)));
    }
    await updateDoc(doc(db, 'users', uid, 'garments', garmentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGarment(uid: string, garmentId: string): Promise<void> {
  const path = `users/${uid}/garments/${garmentId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'garments', garmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listOutfits(uid: string): Promise<Outfit[]> {
  const path = `users/${uid}/outfits`;
  try {
    const q = query(
      collection(db, 'users', uid, 'outfits'),
      where('ownerId', '==', uid),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Outfit);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOutfit(
  uid: string,
  outfit: Omit<Outfit, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}/outfits/${outfit.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'outfits', outfit.id), {
      id: outfit.id,
      ownerId: uid,
      title: outfit.title.trim().slice(0, 80) || 'Today’s Look',
      garmentIds: outfit.garmentIds.slice(0, 10),
      occasion: outfit.occasion.slice(0, 40),
      mood: outfit.mood.slice(0, 40),
      stylingNote: outfit.stylingNote.trim().slice(0, 400),
      trendHighlight: outfit.trendHighlight.trim().slice(0, 180),
      missingNotice: outfit.missingNotice.trim().slice(0, 240),
      weatherLabel: outfit.weatherLabel.trim().slice(0, 80),
      liked: Boolean(outfit.liked),
      disliked: Boolean(outfit.disliked),
      saved: Boolean(outfit.saved),
      swappedCount: Math.max(0, Math.min(500, Math.round(outfit.swappedCount || 0))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOutfit(
  uid: string,
  outfitId: string,
  updates: Partial<
    Pick<
      Outfit,
      | 'title'
      | 'garmentIds'
      | 'occasion'
      | 'mood'
      | 'stylingNote'
      | 'trendHighlight'
      | 'missingNotice'
      | 'weatherLabel'
      | 'liked'
      | 'disliked'
      | 'saved'
      | 'swappedCount'
    >
  >
): Promise<void> {
  const path = `users/${uid}/outfits/${outfitId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.title !== undefined) payload.title = updates.title.trim().slice(0, 80) || 'Today’s Look';
    if (updates.garmentIds !== undefined) payload.garmentIds = updates.garmentIds.slice(0, 10);
    if (updates.occasion !== undefined) payload.occasion = updates.occasion.slice(0, 40);
    if (updates.mood !== undefined) payload.mood = updates.mood.slice(0, 40);
    if (updates.stylingNote !== undefined) payload.stylingNote = updates.stylingNote.trim().slice(0, 400);
    if (updates.trendHighlight !== undefined) payload.trendHighlight = updates.trendHighlight.trim().slice(0, 180);
    if (updates.missingNotice !== undefined) payload.missingNotice = updates.missingNotice.trim().slice(0, 240);
    if (updates.weatherLabel !== undefined) payload.weatherLabel = updates.weatherLabel.trim().slice(0, 80);
    if (updates.liked !== undefined) payload.liked = Boolean(updates.liked);
    if (updates.disliked !== undefined) payload.disliked = Boolean(updates.disliked);
    if (updates.saved !== undefined) payload.saved = Boolean(updates.saved);
    if (updates.swappedCount !== undefined) {
      payload.swappedCount = Math.max(0, Math.min(500, Math.round(updates.swappedCount)));
    }
    await updateDoc(doc(db, 'users', uid, 'outfits', outfitId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOutfit(uid: string, outfitId: string): Promise<void> {
  const path = `users/${uid}/outfits/${outfitId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'outfits', outfitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserData(uid: string): Promise<void> {
  try {
    const garmentsSnap = await getDocs(
      query(collection(db, 'users', uid, 'garments'), where('ownerId', '==', uid), limit(150))
    );
    const outfitsSnap = await getDocs(
      query(collection(db, 'users', uid, 'outfits'), where('ownerId', '==', uid), limit(150))
    );

    const batch = writeBatch(db);
    garmentsSnap.docs.forEach((d) => batch.delete(d.ref));
    outfitsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
