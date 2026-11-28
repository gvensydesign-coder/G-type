const PREFIX = "gtype.v2.";
const LEGACY_PREFIX = "gtype.v1.";

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw =
      localStorage.getItem(PREFIX + key) ??
      localStorage.getItem(LEGACY_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // quota / private mode — surface via saveError in AppState
  }
}

export type ProjectStatus = "draft" | "ready";

/** User project: library edit or own font (TZ §4.2 / §11). */
export type UserProject = {
  id: string;
  name: string;
  familyId: string | null;
  status: ProjectStatus;
  updatedAt: string;
  params: EditorParams;
  pinned?: boolean;
  /** Own-font lab source if any */
  labScenario?: "four-steps" | "from-glyphs" | "draw" | "from-paper" | null;
};

/** Snapshot of in-progress work that can be restored after reload (TZ §11). */
export type RestoreOffer = {
  id: string;
  name: string;
  familyId: string | null;
  params: EditorParams;
  updatedAt: string;
  route?: string;
};

export type EditorParams = {
  weight: number;
  width: number;
  slant: number;
  opticalSize: number;
  tracking: number;
  contrast: number;
  distortion: number;
  grid: boolean;
  metrics: boolean;
  ss01: boolean;
  ss02: boolean;
  ss03: boolean;
  sampleText: string;
  selectedGlyph: string;
  zoom: number;
};

export const DEFAULT_PARAMS: EditorParams = {
  weight: 400,
  width: 100,
  slant: 0,
  opticalSize: 14,
  tracking: 0,
  contrast: 50,
  distortion: 0,
  grid: true,
  metrics: true,
  ss01: false,
  ss02: false,
  ss03: false,
  sampleText: "Съешь ещё этих мягких французских булок",
  selectedGlyph: "А",
  zoom: 100,
};

export const MAX_DRAFTS = 30;
export const MAX_PINNED_READY = 4;
export const MAX_PRESETS = 24;

/** @deprecated alias — drafts are UserProject with status draft */
export type DraftProject = UserProject;

export type AppPersisted = {
  favorites: string[];
  history: string[];
  /** All user projects (draft + ready). Drafts capped at MAX_DRAFTS. */
  projects: UserProject[];
  /** Legacy field migrated into projects */
  drafts?: UserProject[];
  collections: { id: string; name: string; fontIds: string[] }[];
  compareIds: [string | null, string | null];
  profileName: string;
  authorSignature: boolean;
  activeFamilyId: string | null;
  activeProjectId: string | null;
  restoreOffer: RestoreOffer | null;
  lessonProgress: Record<string, "unread" | "started" | "done">;
};

export function migratePersisted(raw: AppPersisted): AppPersisted {
  const drafts = raw.drafts ?? [];
  const projects = [...(raw.projects ?? [])];
  for (const d of drafts) {
    if (!projects.some((p) => p.id === d.id)) {
      projects.push({
        ...d,
        status: d.status ?? "draft",
      });
    }
  }
  return {
    favorites: raw.favorites ?? [],
    history: raw.history ?? [],
    projects,
    collections: raw.collections ?? [],
    compareIds: raw.compareIds ?? [null, null],
    profileName: raw.profileName ?? "Дизайнер",
    authorSignature: raw.authorSignature ?? false,
    activeFamilyId: raw.activeFamilyId ?? "volt",
    activeProjectId: raw.activeProjectId ?? null,
    restoreOffer: raw.restoreOffer ?? null,
    lessonProgress: raw.lessonProgress ?? {},
  };
}
