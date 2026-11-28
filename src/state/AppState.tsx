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
  migratePersisted,
  MAX_DRAFTS,
  MAX_PINNED_READY,
  saveJson,
  type AppPersisted,
  type EditorParams,
  type RestoreOffer,
  type UserProject,
} from "../lib/storage";
import { FONT_CATALOG } from "../data/fonts";

type AppStateValue = {
  favorites: string[];
  history: string[];
  projects: UserProject[];
  /** Convenience: projects with status draft (max 30). */
  drafts: UserProject[];
  collections: AppPersisted["collections"];
  compareIds: [string | null, string | null];
  profileName: string;
  authorSignature: boolean;
  activeFamilyId: string | null;
  activeProjectId: string | null;
  params: EditorParams;
  dirty: boolean;
  restoreOffer: RestoreOffer | null;
  lessonProgress: Record<string, "unread" | "started" | "done">;
  saveStatus: "idle" | "saving" | "saved" | "error";
  saveError: string | null;
  toggleFavorite: (id: string) => void;
  openFamily: (id: string) => void;
  setActiveFamilyId: (id: string | null) => void;
  setParams: (patch: Partial<EditorParams>) => void;
  setCompareIds: (ids: [string | null, string | null]) => void;
  saveDraft: (name?: string) => UserProject | null;
  saveProject: (opts?: {
    name?: string;
    status?: "draft" | "ready";
    labScenario?: UserProject["labScenario"];
  }) => UserProject | null;
  pinProject: (id: string) => void;
  /** @deprecated use pinProject */
  pinDraft: (id: string) => void;
  deleteProject: (id: string) => void;
  /** @deprecated use deleteProject */
  deleteDraft: (id: string) => void;
  resumeProject: (id: string) => void;
  setProfileName: (name: string) => void;
  setAuthorSignature: (v: boolean) => void;
  exportBackup: () => string;
  importBackup: (json: string) => boolean;
  createCollection: (name: string, fontIds?: string[]) => void;
  updateCollection: (
    id: string,
    patch: Partial<{ name: string; fontIds: string[] }>,
  ) => void;
  deleteCollection: (id: string) => void;
  markDirty: () => void;
  offerRestoreFromCurrent: (route?: string) => void;
  acceptRestore: () => void;
  dismissRestore: (toDrafts?: boolean) => void;
  setLessonProgress: (
    lessonId: string,
    status: "unread" | "started" | "done",
  ) => void;
};

const AppStateContext = createContext<AppStateValue | null>(null);

const INITIAL: AppPersisted = migratePersisted({
  favorites: [],
  history: [],
  projects: [],
  collections: [
    { id: "col-display", name: "Дисплейные", fontIds: ["volt", "pixel", "ryvok"] },
    {
      id: "col-text",
      name: "Текстовые",
      fontIds: ["stroka", "renessa", "kodeks"],
    },
  ],
  compareIds: ["volt", "kvadra"],
  profileName: "Дизайнер",
  authorSignature: false,
  activeFamilyId: "volt",
  activeProjectId: null,
  restoreOffer: null,
  lessonProgress: {},
});

export function AppStateProvider({ children }: { children: ReactNode }) {
  const persisted = migratePersisted(loadJson<AppPersisted>("state", INITIAL));
  const [favorites, setFavorites] = useState(persisted.favorites);
  const [history, setHistory] = useState(persisted.history);
  const [projects, setProjects] = useState(persisted.projects);
  const [collections, setCollections] = useState(persisted.collections);
  const [compareIds, setCompareIds] = useState(persisted.compareIds);
  const [profileName, setProfileName] = useState(persisted.profileName);
  const [authorSignature, setAuthorSignature] = useState(
    persisted.authorSignature,
  );
  const [activeFamilyId, setActiveFamilyId] = useState(persisted.activeFamilyId);
  const [activeProjectId, setActiveProjectId] = useState(
    persisted.activeProjectId,
  );
  const [params, setParamsState] = useState<EditorParams>(
    loadJson("params", DEFAULT_PARAMS),
  );
  const [dirty, setDirty] = useState(false);
  const [restoreOffer, setRestoreOffer] = useState<RestoreOffer | null>(
    persisted.restoreOffer,
  );
  const [lessonProgress, setLessonProgressState] = useState(
    persisted.lessonProgress,
  );
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const drafts = useMemo(
    () => projects.filter((p) => p.status === "draft"),
    [projects],
  );

  useEffect(() => {
    setSaveStatus("saving");
    setSaveError(null);
    const t = window.setTimeout(() => {
      try {
        saveJson("state", {
          favorites,
          history,
          projects,
          collections,
          compareIds,
          profileName,
          authorSignature,
          activeFamilyId,
          activeProjectId,
          restoreOffer,
          lessonProgress,
        } satisfies AppPersisted);
        saveJson("params", params);
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
        setSaveError(
          "Не удалось сохранить: закончилось место в браузере или хранилище недоступно.",
        );
      }
    }, 280);
    return () => window.clearTimeout(t);
  }, [
    favorites,
    history,
    projects,
    collections,
    compareIds,
    profileName,
    authorSignature,
    activeFamilyId,
    activeProjectId,
    restoreOffer,
    lessonProgress,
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
    setDirty(false);
  }, []);

  const setParams = useCallback((patch: Partial<EditorParams>) => {
    setParamsState((p) => ({ ...p, ...patch }));
    setDirty(true);
  }, []);

  const markDirty = useCallback(() => setDirty(true), []);

  const saveProject = useCallback(
    (opts?: {
      name?: string;
      status?: "draft" | "ready";
      labScenario?: UserProject["labScenario"];
    }) => {
      const status = opts?.status ?? "draft";
      const family = FONT_CATALOG.find((f) => f.id === activeFamilyId);
      const draftCount = projects.filter((p) => p.status === "draft").length;
      if (status === "draft" && draftCount >= MAX_DRAFTS) {
        setSaveStatus("error");
        setSaveError(
          `Достигнут предел черновиков (${MAX_DRAFTS}). Удалите старые или закрепите как готовые.`,
        );
        return null;
      }
      const project: UserProject = {
        id: `proj-${Date.now()}`,
        name: opts?.name || `${family?.name ?? "Черновик"} — копия`,
        familyId: activeFamilyId,
        status,
        updatedAt: new Date().toISOString(),
        params: { ...params },
        labScenario: opts?.labScenario ?? null,
      };
      setProjects((prev) => [project, ...prev].slice(0, 80));
      setActiveProjectId(project.id);
      setDirty(false);
      return project;
    },
    [activeFamilyId, params, projects],
  );

  const saveDraft = useCallback(
    (name?: string) => saveProject({ name, status: "draft" }),
    [saveProject],
  );

  const pinProject = useCallback((id: string) => {
    setProjects((prev) => {
      const target = prev.find((p) => p.id === id);
      if (!target) return prev;
      if (!target.pinned && target.status === "ready") {
        const pinnedReady = prev.filter(
          (p) => p.pinned && p.status === "ready",
        ).length;
        if (pinnedReady >= MAX_PINNED_READY) {
          setSaveError(
            `Можно закрепить не более ${MAX_PINNED_READY} готовых работ.`,
          );
          return prev;
        }
      }
      return prev.map((d) => (d.id === id ? { ...d, pinned: !d.pinned } : d));
    });
  }, []);

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((d) => d.id !== id));
    setActiveProjectId((cur) => (cur === id ? null : cur));
  }, []);

  const resumeProject = useCallback(
    (id: string) => {
      const p = projects.find((x) => x.id === id);
      if (!p) return;
      setActiveProjectId(p.id);
      setActiveFamilyId(p.familyId);
      setParamsState(p.params);
      setDirty(false);
    },
    [projects],
  );

  const createCollection = useCallback((name: string, fontIds: string[] = []) => {
    setCollections((prev) => [
      ...prev,
      { id: `col-${Date.now()}`, name, fontIds },
    ]);
  }, []);

  const updateCollection = useCallback(
    (id: string, patch: Partial<{ name: string; fontIds: string[] }>) => {
      setCollections((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      );
    },
    [],
  );

  const deleteCollection = useCallback((id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const offerRestoreFromCurrent = useCallback(
    (route?: string) => {
      if (!dirty) return;
      const family = FONT_CATALOG.find((f) => f.id === activeFamilyId);
      setRestoreOffer({
        id: `restore-${Date.now()}`,
        name: family?.name ?? "Несохранённая работа",
        familyId: activeFamilyId,
        params: { ...params },
        updatedAt: new Date().toISOString(),
        route,
      });
    },
    [dirty, activeFamilyId, params],
  );

  const acceptRestore = useCallback(() => {
    if (!restoreOffer) return;
    setActiveFamilyId(restoreOffer.familyId);
    setParamsState(restoreOffer.params);
    setRestoreOffer(null);
    setDirty(true);
  }, [restoreOffer]);

  const dismissRestore = useCallback(
    (toDrafts = false) => {
      if (toDrafts && restoreOffer) {
        const project: UserProject = {
          id: `proj-${Date.now()}`,
          name: `${restoreOffer.name} — восстановлено`,
          familyId: restoreOffer.familyId,
          status: "draft",
          updatedAt: new Date().toISOString(),
          params: restoreOffer.params,
        };
        setProjects((prev) => {
          const draftsOnly = prev.filter((p) => p.status === "draft");
          if (draftsOnly.length >= MAX_DRAFTS) return prev;
          return [project, ...prev];
        });
      }
      setRestoreOffer(null);
    },
    [restoreOffer],
  );

  const setLessonProgress = useCallback(
    (lessonId: string, status: "unread" | "started" | "done") => {
      setLessonProgressState((prev) => ({ ...prev, [lessonId]: status }));
    },
    [],
  );

  const exportBackup = useCallback(() => {
    return JSON.stringify(
      {
        favorites,
        history,
        projects,
        collections,
        compareIds,
        profileName,
        authorSignature,
        activeFamilyId,
        activeProjectId,
        params,
        lessonProgress,
        exportedAt: new Date().toISOString(),
        version: 2,
      },
      null,
      2,
    );
  }, [
    favorites,
    history,
    projects,
    collections,
    compareIds,
    profileName,
    authorSignature,
    activeFamilyId,
    activeProjectId,
    params,
    lessonProgress,
  ]);

  const importBackup = useCallback((json: string) => {
    try {
      const data = JSON.parse(json) as Partial<AppPersisted> & {
        params?: EditorParams;
        drafts?: UserProject[];
      };
      const migrated = migratePersisted({
        favorites: data.favorites ?? [],
        history: data.history ?? [],
        projects: data.projects ?? [],
        drafts: data.drafts,
        collections: data.collections ?? [],
        compareIds: data.compareIds ?? [null, null],
        profileName: data.profileName ?? "Дизайнер",
        authorSignature: data.authorSignature ?? false,
        activeFamilyId: data.activeFamilyId ?? null,
        activeProjectId: data.activeProjectId ?? null,
        restoreOffer: null,
        lessonProgress: data.lessonProgress ?? {},
      });
      setFavorites(migrated.favorites);
      setHistory(migrated.history);
      setProjects(migrated.projects);
      setCollections(migrated.collections);
      setCompareIds(migrated.compareIds);
      setProfileName(migrated.profileName);
      setAuthorSignature(migrated.authorSignature);
      setActiveFamilyId(migrated.activeFamilyId);
      setActiveProjectId(migrated.activeProjectId);
      setLessonProgressState(migrated.lessonProgress);
      if (data.params) setParamsState(data.params);
      setDirty(false);
      return true;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({
      favorites,
      history,
      projects,
      drafts,
      collections,
      compareIds,
      profileName,
      authorSignature,
      activeFamilyId,
      activeProjectId,
      params,
      dirty,
      restoreOffer,
      lessonProgress,
      saveStatus,
      saveError,
      toggleFavorite,
      openFamily,
      setActiveFamilyId,
      setParams,
      setCompareIds,
      saveDraft,
      saveProject,
      pinProject,
      pinDraft: pinProject,
      deleteProject,
      deleteDraft: deleteProject,
      resumeProject,
      setProfileName,
      setAuthorSignature,
      exportBackup,
      importBackup,
      createCollection,
      updateCollection,
      deleteCollection,
      markDirty,
      offerRestoreFromCurrent,
      acceptRestore,
      dismissRestore,
      setLessonProgress,
    }),
    [
      favorites,
      history,
      projects,
      drafts,
      collections,
      compareIds,
      profileName,
      authorSignature,
      activeFamilyId,
      activeProjectId,
      params,
      dirty,
      restoreOffer,
      lessonProgress,
      saveStatus,
      saveError,
      toggleFavorite,
      openFamily,
      setParams,
      saveDraft,
      saveProject,
      pinProject,
      deleteProject,
      resumeProject,
      exportBackup,
      importBackup,
      createCollection,
      updateCollection,
      deleteCollection,
      markDirty,
      offerRestoreFromCurrent,
      acceptRestore,
      dismissRestore,
      setLessonProgress,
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
  return (
    FONT_CATALOG.find((f) => f.id === activeFamilyId) ?? FONT_CATALOG[0]!
  );
}
