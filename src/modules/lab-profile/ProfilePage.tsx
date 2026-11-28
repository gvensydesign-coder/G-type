import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, Pin, Trash2, Upload } from "lucide-react";
import { useAppState } from "../../state/AppState";
import { FONT_CATALOG } from "../../data/fonts";
import { loadJson, saveJson } from "../../lib/storage";
import { PageHeader } from "../../components/ui";
import "./lab-profile.css";

type CreatedFont = {
  id: string;
  name: string;
  status: "draft" | "ready";
  pinned: boolean;
  familyId: string | null;
  updatedAt: string;
  note: string;
};

type AuthorMeta = {
  displayName: string;
  includeSignature: boolean;
  bio: string;
};

type LocalWork = {
  id: string;
  title: string;
  createdAt: string;
};

function formatWhen(iso: string) {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Moscow",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const AUTHOR_KEY = "profile.author";
const CREATED_KEY = "profile.created";
const WORKS_KEY = "profile.works";

export function ProfilePage() {
  const navigate = useNavigate();
  const {
    profileName,
    setProfileName,
    drafts,
    pinDraft,
    deleteDraft,
    collections,
    favorites,
    createCollection,
    exportBackup,
    importBackup,
    openFamily,
    saveDraft,
    activeFamilyId,
  } = useAppState();

  const [author, setAuthor] = useState<AuthorMeta>(() =>
    loadJson<AuthorMeta>(AUTHOR_KEY, {
      displayName: profileName,
      includeSignature: true,
      bio: "",
    }),
  );
  const [created, setCreated] = useState<CreatedFont[]>(() =>
    loadJson<CreatedFont[]>(CREATED_KEY, []),
  );
  const [works] = useState<LocalWork[]>(() => loadJson<LocalWork[]>(WORKS_KEY, []));
  const [backupText, setBackupText] = useState("");
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [newCollection, setNewCollection] = useState("");
  const [confirmImport, setConfirmImport] = useState(false);
  const [tab, setTab] = useState<"fonts" | "drafts" | "collections" | "backup">("fonts");
  const fileRef = useRef<HTMLInputElement>(null);

  const initials = useMemo(() => {
    const parts = author.displayName.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "G";
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  }, [author.displayName]);

  const sortedDrafts = useMemo(
    () =>
      [...drafts].sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      }),
    [drafts],
  );

  const pinnedReady = created.filter((c) => c.pinned && c.status === "ready").length;
  const favFonts = FONT_CATALOG.filter((f) => favorites.includes(f.id));

  function persistAuthor(next: AuthorMeta) {
    setAuthor(next);
    saveJson(AUTHOR_KEY, next);
    if (next.displayName !== profileName) setProfileName(next.displayName);
  }

  function persistCreated(next: CreatedFont[]) {
    setCreated(next);
    saveJson(CREATED_KEY, next);
  }

  function promoteDraftToCreated(draftId: string) {
    const d = drafts.find((x) => x.id === draftId);
    if (!d) return;
    const entry: CreatedFont = {
      id: `cf-${Date.now()}`,
      name: d.name,
      status: "draft",
      pinned: false,
      familyId: d.familyId,
      updatedAt: new Date().toISOString(),
      note: "",
    };
    persistCreated([entry, ...created].slice(0, 40));
  }

  function togglePinCreated(id: string) {
    persistCreated(
      created.map((c) => {
        if (c.id !== id) return c;
        if (!c.pinned && c.status === "ready" && pinnedReady >= 4) {
          window.alert("Можно закрепить не более четырёх готовых работ.");
          return c;
        }
        return { ...c, pinned: !c.pinned };
      }),
    );
  }

  function markReady(id: string) {
    persistCreated(
      created.map((c) => (c.id === id ? { ...c, status: "ready" as const } : c)),
    );
  }

  function handleExport() {
    const json = JSON.stringify(
      {
        ...JSON.parse(exportBackup()),
        author,
        created,
        works,
      },
      null,
      2,
    );
    setBackupText(json);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `g-type-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportMsg({ ok: true, text: "Резервная копия скачана" });
  }

  function applyImport(text: string) {
    try {
      const data = JSON.parse(text) as {
        author?: AuthorMeta;
        created?: CreatedFont[];
      };
      const ok = importBackup(text);
      if (data.author) persistAuthor(data.author);
      if (data.created) persistCreated(data.created);
      setImportMsg(
        ok || data.author || data.created
          ? { ok: true, text: "Импорт выполнен — состояние обновлено" }
          : { ok: false, text: "Не удалось разобрать JSON" },
      );
    } catch {
      setImportMsg({ ok: false, text: "Не удалось разобрать JSON" });
    }
    setConfirmImport(false);
  }

  return (
    <div className="lp-stack">
      <PageHeader
        title="Профиль и проекты"
        description="Черновики, подборки и данные автора локально в браузере — без облака."
      />

      <div className="lp-profile-grid">
        <aside className="ds-panel lp-identity lp-identity-calm">
          <div className="lp-row">
            <div className="lp-avatar" aria-hidden>
              {initials}
            </div>
            <div>
              <div style={{ font: "var(--type-section)" }}>
                {author.displayName || "Без имени"}
              </div>
              <div className="lp-muted">Локальный профиль G-type</div>
            </div>
          </div>

          <label className="lp-field-label">
            Имя автора
            <input
              className="ds-field ds-focus"
              value={author.displayName}
              onChange={(e) =>
                persistAuthor({ ...author, displayName: e.target.value })
              }
              placeholder="Как подписывать работы"
            />
          </label>

          <label className="lp-field-label">
            О себе
            <textarea
              className="lp-textarea"
              rows={3}
              value={author.bio}
              onChange={(e) => persistAuthor({ ...author, bio: e.target.value })}
              placeholder="Коротко о себе (локально)"
            />
          </label>

          <button
            type="button"
            className="switch-row ds-focus"
            role="switch"
            aria-checked={author.includeSignature}
            onClick={() =>
              persistAuthor({
                ...author,
                includeSignature: !author.includeSignature,
              })
            }
          >
            <span>Подпись в метаданных скачанного шрифта</span>
            <span
              className={`switch-track${author.includeSignature ? " is-on" : ""}`}
              aria-hidden
            >
              <span className="switch-thumb" />
            </span>
          </button>

          <div className="lp-row">
            <button
              type="button"
              className="ds-primary ds-focus"
              disabled={drafts.length >= 30}
              onClick={() => saveDraft()}
              title={drafts.length >= 30 ? "Лимит 30 черновиков" : undefined}
            >
              Сохранить черновик
            </button>
            <button
              type="button"
              className="ds-quiet ds-focus"
              onClick={() => navigate("/lab/work/editor")}
            >
              В редактор
            </button>
          </div>

          <div>
            <div className="lp-muted" style={{ marginBottom: 8 }}>
              Активная гарнитура
            </div>
            <div className="lp-chip">
              {FONT_CATALOG.find((f) => f.id === activeFamilyId)?.name ?? "не выбрана"}
            </div>
          </div>

          <div className="lp-muted">
            Черновиков: {drafts.length}/30 · Закреплено готовых: {pinnedReady}/4
          </div>
        </aside>

        <div className="lp-stack">
          <div className="lp-hub-tabs" role="tablist" aria-label="Разделы профиля">
            {(
              [
                ["fonts", "Созданные"],
                ["drafts", "Черновики"],
                ["collections", "Подборки"],
                ["backup", "Резерв"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                className={`ds-focus${tab === id ? " active" : ""}`}
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "fonts" && (
            <section className="ds-panel lp-panel">
              <div className="lp-row" style={{ justifyContent: "space-between" }}>
                <h3 className="lp-section-title" style={{ margin: 0 }}>
                  Созданные шрифты
                </h3>
                <button
                  type="button"
                  className="ds-secondary ds-focus"
                  onClick={() => {
                    const entry: CreatedFont = {
                      id: `cf-${Date.now()}`,
                      name: `${author.displayName || "Мой"} · проект`,
                      status: "draft",
                      pinned: false,
                      familyId: activeFamilyId,
                      updatedAt: new Date().toISOString(),
                      note: "",
                    };
                    persistCreated([entry, ...created]);
                  }}
                >
                  Новый проект
                </button>
              </div>
              {created.length === 0 ? (
                <p className="lp-muted">
                  Пока пусто. Создайте проект или перенесите черновик.{" "}
                  <Link to="/lab">Лаборатория</Link>
                </p>
              ) : (
                <div className="lp-draft-list">
                  {created.map((c) => {
                    const family = FONT_CATALOG.find((f) => f.id === c.familyId);
                    return (
                      <div key={c.id} className="lp-draft-row">
                        <div className="lp-draft-meta">
                          <strong>
                            {c.pinned ? "· " : ""}
                            {c.name}
                          </strong>
                          <span>
                            {c.status === "ready" ? "Готов" : "Черновик"}
                            {family ? ` · ${family.name}` : " · свой"} ·{" "}
                            {formatWhen(c.updatedAt)} (МСК)
                          </span>
                          <input
                            className="ds-field"
                            style={{ marginTop: 8, maxWidth: 360 }}
                            value={c.note}
                            placeholder="Сведения о работе"
                            onChange={(e) =>
                              persistCreated(
                                created.map((x) =>
                                  x.id === c.id ? { ...x, note: e.target.value } : x,
                                ),
                              )
                            }
                          />
                        </div>
                        <div className="lp-draft-actions">
                          {c.status === "draft" && (
                            <button
                              type="button"
                              className="ds-outline ds-focus"
                              onClick={() => markReady(c.id)}
                            >
                              Готов
                            </button>
                          )}
                          <button
                            type="button"
                            className="ds-quiet ds-focus"
                            aria-label={c.pinned ? "Открепить" : "Закрепить"}
                            onClick={() => togglePinCreated(c.id)}
                          >
                            <Pin size={16} />
                          </button>
                          <button
                            type="button"
                            className="ds-secondary ds-focus"
                            onClick={() => {
                              if (c.familyId) openFamily(c.familyId);
                              navigate("/editor");
                            }}
                          >
                            Править
                          </button>
                          <button
                            type="button"
                            className="ds-destructive ds-focus"
                            aria-label="Удалить"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Удалить «${c.name}»? Встроенная гарнитура библиотеки не удалится.`,
                                )
                              ) {
                                persistCreated(created.filter((x) => x.id !== c.id));
                              }
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <h4 className="lp-subhead">Мои работы (локальные постеры)</h4>
              {works.length === 0 ? (
                <p className="lp-muted">
                  Локальные постеры появятся после «Поделиться шрифтом». Серверной публикации нет.
                </p>
              ) : (
                <div className="lp-chips">
                  {works.map((w) => (
                    <span key={w.id} className="lp-chip">
                      {w.title}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "drafts" && (
            <section className="ds-panel lp-panel">
              <h3 className="lp-section-title">Черновики</h3>
              <p className="lp-muted">Максимум 30. Удаление можно отменить только до перезагрузки.</p>
              {sortedDrafts.length === 0 ? (
                <p className="lp-muted" style={{ margin: 0 }}>
                  Пока пусто. Сохраните работу из редактора или лаборатории.
                </p>
              ) : (
                <div className="lp-draft-list">
                  {sortedDrafts.map((d) => {
                    const family = FONT_CATALOG.find((f) => f.id === d.familyId);
                    return (
                      <div key={d.id} className="lp-draft-row">
                        <div className="lp-draft-meta">
                          <strong>
                            {d.pinned ? "· " : ""}
                            {d.name}
                          </strong>
                          <span>
                            {family?.name ?? "свой"} · {formatWhen(d.updatedAt)} (МСК)
                          </span>
                        </div>
                        <div className="lp-draft-actions">
                          <button
                            type="button"
                            className="ds-quiet ds-focus"
                            aria-label={d.pinned ? "Открепить" : "Закрепить"}
                            onClick={() => pinDraft(d.id)}
                          >
                            <Pin size={16} />
                          </button>
                          <button
                            type="button"
                            className="ds-outline ds-focus"
                            onClick={() => promoteDraftToCreated(d.id)}
                          >
                            В созданные
                          </button>
                          <button
                            type="button"
                            className="ds-secondary ds-focus"
                            onClick={() => {
                              if (d.familyId) openFamily(d.familyId);
                              navigate("/editor");
                            }}
                          >
                            Открыть
                          </button>
                          <button
                            type="button"
                            className="ds-destructive ds-focus"
                            aria-label="Удалить черновик"
                            onClick={() => {
                              if (window.confirm(`Удалить «${d.name}»?`)) deleteDraft(d.id);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === "collections" && (
            <section className="ds-panel lp-panel">
              <h3 className="lp-section-title">Подборки и избранное</h3>
              {collections.length === 0 ? (
                <p className="lp-muted">
                  Нет подборок.{" "}
                  <Link to="/library">Открыть библиотеку</Link>
                </p>
              ) : (
                <div className="lp-grid">
                  {collections.map((c) => (
                    <div key={c.id} className="ds-panel lp-collection">
                      <h4>{c.name}</h4>
                      <div className="lp-chips">
                        {c.fontIds.length === 0 && <span className="lp-muted">пусто</span>}
                        {c.fontIds.map((id) => {
                          const f = FONT_CATALOG.find((x) => x.id === id);
                          return (
                            <button
                              key={id}
                              type="button"
                              className="lp-chip ds-focus"
                              onClick={() => {
                                openFamily(id);
                                navigate("/library");
                              }}
                            >
                              {f?.name ?? id}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="lp-row" style={{ marginTop: 16 }}>
                <input
                  className="ds-field"
                  style={{ maxWidth: 280 }}
                  placeholder="Новая подборка"
                  value={newCollection}
                  onChange={(e) => setNewCollection(e.target.value)}
                />
                <button
                  type="button"
                  className="ds-secondary ds-focus"
                  disabled={!newCollection.trim()}
                  onClick={() => {
                    createCollection(newCollection.trim(), favorites.slice(0, 3));
                    setNewCollection("");
                  }}
                >
                  Создать
                </button>
              </div>

              <div style={{ marginTop: 20 }}>
                <div className="lp-muted" style={{ marginBottom: 8 }}>
                  Избранное ({favFonts.length})
                </div>
                <div className="lp-chips">
                  {favFonts.length === 0 && (
                    <span className="lp-muted">
                      нет избранных · <Link to="/library">в библиотеку</Link>
                    </span>
                  )}
                  {favFonts.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className="lp-chip ds-focus"
                      onClick={() => {
                        openFamily(f.id);
                        navigate("/editor");
                      }}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {tab === "backup" && (
            <section className="ds-panel lp-panel">
              <h3 className="lp-section-title">Резервная копия</h3>
              <p>
                Экспорт и импорт JSON: черновики, избранное, подборки, параметры, автор и созданные
                проекты. Импорт перезаписывает локальные данные — нужно подтверждение.
              </p>
              <div className="lp-row" style={{ marginBottom: 12 }}>
                <button type="button" className="ds-primary ds-focus" onClick={handleExport}>
                  <Download size={16} aria-hidden />
                  Экспорт JSON
                </button>
                <button
                  type="button"
                  className="ds-secondary ds-focus"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={16} aria-hidden />
                  Импорт файла
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = String(reader.result ?? "");
                      setBackupText(text);
                      setConfirmImport(true);
                    };
                    reader.readAsText(file);
                    e.target.value = "";
                  }}
                />
              </div>
              <textarea
                className="lp-textarea"
                value={backupText}
                onChange={(e) => setBackupText(e.target.value)}
                placeholder="Вставьте JSON резервной копии…"
                aria-label="JSON резервной копии"
              />
              <div className="lp-row" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="ds-outline ds-focus"
                  disabled={!backupText.trim()}
                  onClick={() => setConfirmImport(true)}
                >
                  Применить JSON…
                </button>
                {importMsg && (
                  <span className={importMsg.ok ? "lp-status-ok" : "lp-status-err"}>
                    {importMsg.text}
                  </span>
                )}
              </div>
              {confirmImport && (
                <div className="lp-confirm ds-glass" role="alertdialog" aria-labelledby="imp-title">
                  <h4 id="imp-title">Перезаписать локальные данные?</h4>
                  <p>Импорт заменит черновики, избранное, подборки и профиль в этом браузере.</p>
                  <div className="lp-row">
                    <button
                      type="button"
                      className="ds-primary ds-focus"
                      onClick={() => applyImport(backupText)}
                    >
                      Да, перезаписать
                    </button>
                    <button
                      type="button"
                      className="ds-secondary ds-focus"
                      onClick={() => setConfirmImport(false)}
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
