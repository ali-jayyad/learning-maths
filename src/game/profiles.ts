// Multiple kid profiles with isolated progress, stickers, badges, levels, and settings.
// Safely migrates any legacy single-profile save from PROGRESS_STORAGE_KEY.

import { AnimalId, ThemeId } from './catalog';
import {
  createInitialProgress,
  parseStoredProgress,
  PlayerProgress,
  PROGRESS_STORAGE_KEY,
} from './mathLogic';

export const PROFILES_STORAGE_KEY = 'sunny_paws_math_profiles_v1';
export const MAX_PROFILES = 6;

export interface KidProfile {
  id: string;
  name: string;
  avatar: AnimalId;
  createdAt: number;
  progress: PlayerProgress;
}

export interface ProfilesStore {
  activeProfileId: string;
  profiles: KidProfile[];
}

const VALID_AVATARS: AnimalId[] = ['pip', 'barnaby', 'milo', 'oliver'];

export function sanitizeKidName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 18);
  return cleaned || 'Little Star';
}

export function isValidAvatar(raw: unknown): raw is AnimalId {
  return typeof raw === 'string' && VALID_AVATARS.includes(raw as AnimalId);
}

export function createKidProfileRecord(
  name: string,
  avatar: AnimalId,
  initialProgress?: PlayerProgress,
  id?: string
): KidProfile {
  const profileId =
    id ?? `kid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: profileId,
    name: sanitizeKidName(name),
    avatar: isValidAvatar(avatar) ? avatar : 'pip',
    createdAt: Date.now(),
    progress: initialProgress ?? createInitialProgress(),
  };
}

export function createDefaultProfilesStore(
  legacyProgress?: PlayerProgress
): ProfilesStore {
  const first = createKidProfileRecord(
    'Sunny Kid',
    'pip',
    legacyProgress ?? createInitialProgress(),
    'kid-default'
  );
  return {
    activeProfileId: first.id,
    profiles: [first],
  };
}

export function getActiveProfile(store: ProfilesStore): KidProfile {
  return (
    store.profiles.find((p) => p.id === store.activeProfileId) ??
    store.profiles[0]
  );
}

export function addKidProfile(
  store: ProfilesStore,
  name: string,
  avatar: AnimalId,
  theme?: ThemeId
): { store: ProfilesStore; created: KidProfile | null } {
  if (store.profiles.length >= MAX_PROFILES) {
    return { store, created: null };
  }
  const initialProgress = createInitialProgress();
  if (theme === 'boy' || theme === 'girl') {
    initialProgress.theme = theme;
  }
  const created = createKidProfileRecord(name, avatar, initialProgress);
  return {
    store: {
      activeProfileId: created.id,
      profiles: [...store.profiles, created],
    },
    created,
  };
}

export function switchKidProfile(
  store: ProfilesStore,
  profileId: string
): ProfilesStore {
  if (!store.profiles.some((p) => p.id === profileId)) {
    return store;
  }
  return {
    ...store,
    activeProfileId: profileId,
  };
}

export function updateKidProfileMeta(
  store: ProfilesStore,
  profileId: string,
  name: string,
  avatar: AnimalId
): ProfilesStore {
  return {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === profileId
        ? {
            ...p,
            name: sanitizeKidName(name),
            avatar: isValidAvatar(avatar) ? avatar : p.avatar,
          }
        : p
    ),
  };
}

export function deleteKidProfile(
  store: ProfilesStore,
  profileId: string
): ProfilesStore {
  if (store.profiles.length <= 1) return store;
  const remaining = store.profiles.filter((p) => p.id !== profileId);
  if (remaining.length === 0) return store;
  const nextActive =
    store.activeProfileId === profileId ? remaining[0].id : store.activeProfileId;
  return {
    activeProfileId: nextActive,
    profiles: remaining,
  };
}

export function updateActiveProfileProgress(
  store: ProfilesStore,
  nextProgress: PlayerProgress
): ProfilesStore {
  return {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === store.activeProfileId ? { ...p, progress: nextProgress } : p
    ),
  };
}

export function parseProfilesStore(
  rawProfiles: string | null,
  rawLegacyProgress: string | null
): ProfilesStore {
  if (rawProfiles) {
    try {
      const parsed = JSON.parse(rawProfiles) as Partial<ProfilesStore>;
      if (
        parsed &&
        Array.isArray(parsed.profiles) &&
        parsed.profiles.length > 0
      ) {
        const cleaned: KidProfile[] = parsed.profiles
          .filter(
            (item): item is KidProfile =>
              typeof item === 'object' &&
              item !== null &&
              typeof item.id === 'string' &&
              item.id.length > 0
          )
          .slice(0, MAX_PROFILES)
          .map((item) => ({
            id: item.id,
            name: sanitizeKidName(typeof item.name === 'string' ? item.name : 'Sunny Kid'),
            avatar: isValidAvatar(item.avatar) ? item.avatar : 'pip',
            createdAt:
              typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
                ? item.createdAt
                : Date.now(),
            progress: parseStoredProgress(JSON.stringify(item.progress ?? {})),
          }));
        if (cleaned.length > 0) {
          const activeId = cleaned.some((p) => p.id === parsed.activeProfileId)
            ? (parsed.activeProfileId as string)
            : cleaned[0].id;
          return {
            activeProfileId: activeId,
            profiles: cleaned,
          };
        }
      }
    } catch {
      // Fall through to legacy migration
    }
  }

  if (rawLegacyProgress) {
    return createDefaultProfilesStore(parseStoredProgress(rawLegacyProgress));
  }

  return createDefaultProfilesStore();
}

export function loadProfilesStore(): ProfilesStore {
  if (typeof window === 'undefined') return createDefaultProfilesStore();
  try {
    return parseProfilesStore(
      window.localStorage.getItem(PROFILES_STORAGE_KEY),
      window.localStorage.getItem(PROGRESS_STORAGE_KEY)
    );
  } catch {
    return createDefaultProfilesStore();
  }
}

export function saveProfilesStore(store: ProfilesStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}
