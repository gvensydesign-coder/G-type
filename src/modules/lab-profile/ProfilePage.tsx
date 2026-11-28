import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Pin, Trash2, Upload } from "lucide-react";
import { useAppState } from "../../state/AppState";
import { FONT_CATALOG } from "../../data/fonts";
import { PageHeader, MockTag, RealTag } from "../../components/ui";
import "./lab-profile.css";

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

  const [backupText, setBackupText] = useState("");
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [newCollection, setNewCollection] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const initials = useMemo(() => {
    const parts = profileName.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "G";
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  }, [profileName]);

  const sortedDrafts = useMemo(
    () =>
      [...drafts].sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      }),
    [drafts],
  );

  const favFonts = FONT_CATALOG.filter((f) => favorites.includes(f.id));

  function handleExport() {
    const json = exportBackup();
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

  function handleImportText() {
    const ok = importBackup(backupText);
    setImportMsg(
      ok
        ? { ok: true, text: "Импорт выполнен — состояние обновлено" }
        : { ok: false, text: "Не удалось разобрать JSON" },
    );
  }

  function handleImportFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      setBackupText(text);
      const ok = importBackup(text);
      setImportMsg(
        ok
          ? { ok: true, text: `Импортировано из «${file.name}»` }
          : { ok: false, text: "Файл не похож на резервную копию G-type" },
      );
    };
    reader.readAsText(file);
  }

  return (
    <div className="lp-stack">
      <PageHeader
        title="Профиль и проекты"
        description="Черновики, подборки, избранное и резервная копия JSON в браузере."
        actions={
          <div className="lp-row">
            <RealTag>localStorage</RealTag>
            <RealTag>Backup JSON</RealTag>
            <MockTag>Облако</MockTag>
          </div>
        }
      />

      <div className="lp-profile-grid">
        <aside className="ds-panel lp-identity">
          <div className="lp-row">
            <div className="lp-avatar" aria-hidden>
              {initials}
            </div>
            <div>
              <div style={{ font: "var(--type-section)" }}>{profileName || "Без имени"}</div>
              <div className="lp-muted">Локальный профиль G-type</div>
            </div>
          </div>

          <label className="lp-field-label">
            Имя
            <input
              className="ds-field ds-focus"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Как к вам обращаться"
            />
          </label>

          <div className="lp-row">
            <button
              type="button"
              className="ds-secondary ds-focus"
              onClick={() => saveDraft()}
            >
              Сохранить черновик
            </button>
            <button
              type="button"
              className="ds-outline ds-focus"
              onClick={() => navigate("/editor")}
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
        </aside>

        <div className="lp-stack">
          <section className="ds-panel lp-panel">
            <h3 className="lp-section-title">Черновики</h3>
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
                          {family?.name ?? "свой"} · {formatWhen(d.updatedAt)} (Москва)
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

          <section className="ds-panel lp-panel">
            <h3 className="lp-section-title">Подборки и избранное</h3>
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
                {favFonts.length === 0 && <span className="lp-muted">нет избранных</span>}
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

          <section className="ds-panel lp-panel">
            <h3 className="lp-section-title">Резервная копия</h3>
            <p>
              Экспорт и импорт JSON профиля: черновики, избранное, подборки, параметры редактора.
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
                  if (file) handleImportFile(file);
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
                onClick={handleImportText}
              >
                Применить JSON
              </button>
              {importMsg && (
                <span className={importMsg.ok ? "lp-status-ok" : "lp-status-err"}>
                  {importMsg.text}
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
