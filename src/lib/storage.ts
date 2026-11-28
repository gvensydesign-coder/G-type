const PREFIX = "gtype.v1.";

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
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
    // quota / private mode — ignore
  }
}

export type DraftProject = {
  id: string;
  name: string;
  familyId: string | null;
  updatedAt: string;
  params: EditorParams;
  pinned?: boolean;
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

export type AppPersisted = {
  favorites: string[];
  history: string[];
  drafts: DraftProject[];
  collections: { id: string; name: string; fontIds: string[] }[];
  compareIds: [string | null, string | null];
  profileName: string;
  activeFamilyId: string | null;
};
