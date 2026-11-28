import { loadJson, saveJson, type EditorParams } from "../../lib/storage";

export type Preset = {
  id: string;
  name: string;
  params: EditorParams;
  createdAt: string;
};

const PRESET_KEY = "editor.presets";
const KERN_KEY = "editor.kerning";

export function loadPresets(): Preset[] {
  return loadJson<Preset[]>(PRESET_KEY, []);
}

export function savePresets(list: Preset[]): void {
  saveJson(PRESET_KEY, list.slice(0, 24));
}

export type KernPair = {
  pair: string;
  value: number;
  auto: number;
  flagged?: boolean;
};

export function loadKernPairs(fallback: KernPair[]): KernPair[] {
  return loadJson<KernPair[]>(KERN_KEY, fallback);
}

export function saveKernPairs(list: KernPair[]): void {
  saveJson(KERN_KEY, list);
}

/** Simple undo/redo stack for editor params (session-only). */
export function createHistory(initial: EditorParams) {
  let past: EditorParams[] = [];
  let present = structuredClone(initial);
  let future: EditorParams[] = [];

  return {
    get current() {
      return present;
    },
    canUndo() {
      return past.length > 0;
    },
    canRedo() {
      return future.length > 0;
    },
    push(next: EditorParams) {
      past = [...past, present].slice(-40);
      present = structuredClone(next);
      future = [];
    },
    replace(next: EditorParams) {
      present = structuredClone(next);
    },
    undo() {
      if (!past.length) return present;
      future = [present, ...future];
      present = past[past.length - 1]!;
      past = past.slice(0, -1);
      return present;
    },
    redo() {
      if (!future.length) return present;
      past = [...past, present];
      present = future[0]!;
      future = future.slice(1);
      return present;
    },
  };
}
