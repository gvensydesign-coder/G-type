import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_PARAMS,
  loadJson,
  saveJson,
  type AppPersisted,
  type DraftProject,
  type EditorParams,
} from "../lib/storage";
import { FONT_CATALOG } from "../data/fonts";

type AppStateValue = {
  favorites: string[];
  history: string[];
  drafts: DraftProject[];
  collections: AppPersisted["collections"];
  compareIds: [string | null, string | null];
  profileName: string;
  activeFamilyId: string | null;
  params: EditorParams;
  saveStatus: "idle" | "saving" | "saved";
  toggleFavorite: (id: string) => void;
  openFamily: (id: string) => void;
  setActiveFamilyId: (id: string | null) => void;
  setParams: (patch: Partial<EditorParams>) => void;
  setCompareIds: (ids: [string | null, string | null]) => void;
  saveDraft: (name?: string) => void;
  pinDraft: (id: string) => void;
  deleteDraft: (id: string) => void;
  setProfileName: (name: string) => void;
  exportBackup: () => string;
  importBackup: (json: string) => boolean;
  createCollection: (name: string, fontIds?: string[]) => void;
};

const AppStateContext = createContext<AppStateValue | null>(null);

const INITIAL: AppPersisted = {
  favorites: [],
  history: [],
  drafts: [],
  collections: [
    { id: "col-display", name: "Дисплейные", fontIds: ["volt", "pixel", "signal"] },
    { id: "col-text", name: "Текстовые", fontIds: ["osnova", "renessa", "vetka"] },
  ],
  compareIds: ["volt", "kvadra"],
  profileName: "Дизайнер",
  activeFamilyId: "volt",
};

export function AppStateProvider({ children }: { children: ReactNode }) {
  const persisted = loadJson<AppPersisted>("state", INITIAL);
  const [favorites, setFavorites] = useState(persisted.favorites);
  const [history, setHistory] = useState(persisted.history);
  const [drafts, setDrafts] = useState(persisted.drafts);
  const [collections, setCollections] = useState(persisted.collections);
  const [compareIds, setCompareIds] = useState(persisted.compareIds);
  const [profileName, setProfileName] = useState(persisted.profileName);
  const [activeFamilyId, setActiveFamilyId] = useState(persisted.activeFamilyId);
  const [params, setParamsState] = useState<EditorParams>(
    loadJson("params", DEFAULT_PARAMS),
  );
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    setSaveStatus("saving");
    const t = window.setTimeout(() => {
      saveJson("state", {
        favorites,
        history,
        drafts,
        collections,
        compareIds,
        profileName,
        activeFamilyId,
      });
      saveJson("params", params);
      setSaveStatus("saved");
    }, 280);
    return () => window.clearTimeout(t);
  }, [
    favorites,
    history,
    drafts,
    collections,
    compareIds,
    profileName,
    activeFamilyId,
    params,
  ]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const openFamily = useCallback((id: string) => {
    setActiveFamilyId(id);
    setHistory((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 12));
  }, []);

  const setParams = useCallback((patch: Partial<EditorParams>) => {
    setParamsState((p) => ({ ...p, ...patch }));
  }, []);

  const saveDraft = useCallback(
    (name?: string) => {
      const family = FONT_CATALOG.find((f) => f.id === activeFamilyId);
      const draft: DraftProject = {
        id: `draft-${Date.now()}`,
        name: name || `${family?.name ?? "Черновик"} — копия`,
        familyId: activeFamilyId,
        updatedAt: new Date().toISOString(),
        params: { ...params },
      };
      setDrafts((prev) => [draft, ...prev].slice(0, 40));
    },
    [activeFamilyId, params],
  );

  const pinDraft = useCallback((id: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, pinned: !d.pinned } : d)),
    );
  }, []);

  const deleteDraft = useCallback((id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const createCollection = useCallback((name: string, fontIds: string[] = []) => {
    setCollections((prev) => [
      ...prev,
      { id: `col-${Date.now()}`, name, fontIds },
    ]);
  }, []);

  const exportBackup = useCallback(() => {
    return JSON.stringify(
      {
        favorites,
        history,
        drafts,
        collections,
        compareIds,
        profileName,
        activeFamilyId,
        params,
        exportedAt: new Date().toISOString(),
      },
      null,
      2,
    );
  }, [
    favorites,
    history,
    drafts,
    collections,
    compareIds,
    profileName,
    activeFamilyId,
    params,
  ]);

  const importBackup = useCallback((json: string) => {
    try {
      const data = JSON.parse(json) as Partial<AppPersisted> & {
        params?: EditorParams;
      };
      if (data.favorites) setFavorites(data.favorites);
      if (data.history) setHistory(data.history);
      if (data.drafts) setDrafts(data.drafts);
      if (data.collections) setCollections(data.collections);
      if (data.compareIds) setCompareIds(data.compareIds);
      if (data.profileName) setProfileName(data.profileName);
      if (data.activeFamilyId !== undefined) setActiveFamilyId(data.activeFamilyId);
      if (data.params) setParamsState(data.params);
      return true;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({
      favorites,
      history,
      drafts,
      collections,
      compareIds,
      profileName,
      activeFamilyId,
      params,
      saveStatus,
      toggleFavorite,
      openFamily,
      setActiveFamilyId,
      setParams,
      setCompareIds,
      saveDraft,
      pinDraft,
      deleteDraft,
      setProfileName,
      exportBackup,
      importBackup,
      createCollection,
    }),
    [
      favorites,
      history,
      drafts,
      collections,
      compareIds,
      profileName,
      activeFamilyId,
      params,
      saveStatus,
      toggleFavorite,
      openFamily,
      setParams,
      saveDraft,
      pinDraft,
      deleteDraft,
      exportBackup,
      importBackup,
      createCollection,
    ],
  );

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState outside provider");
  return ctx;
}

export function useActiveFamily() {
  const { activeFamilyId } = useAppState();
  return FONT_CATALOG.find((f) => f.id === activeFamilyId) ?? FONT_CATALOG[0];
}
