import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { loadJson, saveJson } from "../../lib/storage";
import { FONT_CATALOG } from "../../data/fonts";
import { LESSONS } from "./lessons";
import {
  CHALLENGES,
  challengeStatus,
  challengeStatusLabel,
  type Challenge,
} from "./challenges";
import "./lab-profile.css";

type CommPersist = {
  lessonId: string;
  lessonProgress: Record<string, { qIndex: number; score: number; done: boolean }>;
  tab: "lessons" | "challenges";
  challengeId: string;
  checklist: Record<string, boolean[]>;
};

const DEFAULT: CommPersist = {
  lessonId: LESSONS[0]?.id ?? "",
  lessonProgress: {},
  tab: "lessons",
  challengeId: CHALLENGES[0]?.id ?? "",
  checklist: {},
};

export function CommunityPage() {
  const [state, setState] = useState<CommPersist>(() =>
    loadJson<CommPersist>("community.session", DEFAULT),
  );

  useEffect(() => {
    saveJson("community.session", state);
  }, [state]);

  const lesson = useMemo(
    () => LESSONS.find((l) => l.id === state.lessonId) ?? LESSONS[0],
    [state.lessonId],
  );
  const challenge = useMemo(
    () => CHALLENGES.find((c) => c.id === state.challengeId) ?? CHALLENGES[0],
    [state.challengeId],
  );

  const progress = state.lessonProgress[lesson?.id ?? ""] ?? {
    qIndex: 0,
    score: 0,
    done: false,
  };

  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  const question = lesson?.quiz[progress.qIndex];

  function selectLesson(id: string) {
    setState((s) => ({ ...s, lessonId: id }));
    setPicked(null);
    setRevealed(false);
  }

  function setProgress(patch: Partial<(typeof progress)>) {
    if (!lesson) return;
    setState((s) => ({
      ...s,
      lessonProgress: {
        ...s.lessonProgress,
        [lesson.id]: { ...progress, ...patch },
      },
    }));
  }

  function submitAnswer() {
    if (picked === null || !question || revealed) return;
    setRevealed(true);
    if (picked === question.answerIndex) {
      setProgress({ score: progress.score + 1 });
    }
  }

  function nextQuestion() {
    if (!lesson) return;
    if (progress.qIndex < lesson.quiz.length - 1) {
      setProgress({ qIndex: progress.qIndex + 1 });
      setPicked(null);
      setRevealed(false);
    } else {
      setProgress({ done: true });
    }
  }

  return (
    <div className="lp-stack lp-stack-wide">
      <header className="lp-community-head">
        <div>
          <h1 className="lp-community-title">Сообщество</h1>
          <p className="lp-community-desc">
            Уроки и челленджи локально в браузере — без серверного приёма.
          </p>
        </div>
        <div
          className="lp-hub-tabs"
          role="tablist"
          aria-label="Разделы сообщества"
        >
          <button
            type="button"
            role="tab"
            className={`ds-focus${state.tab === "lessons" ? " active" : ""}`}
            aria-selected={state.tab === "lessons"}
            onClick={() => setState((s) => ({ ...s, tab: "lessons" }))}
          >
            Уроки
          </button>
          <button
            type="button"
            role="tab"
            className={`ds-focus${state.tab === "challenges" ? " active" : ""}`}
            aria-selected={state.tab === "challenges"}
            onClick={() => setState((s) => ({ ...s, tab: "challenges" }))}
          >
            Челленджи
          </button>
        </div>
      </header>

      {state.tab === "lessons" && lesson && (
        <div className="lp-lessons">
          <aside className="lp-lesson-list" aria-label="Список уроков">
            {LESSONS.map((l) => {
              const p = state.lessonProgress[l.id];
              return (
                <button
                  key={l.id}
                  type="button"
                  className={`lp-lesson-btn ds-focus${l.id === lesson.id ? " is-current" : ""}`}
                  onClick={() => selectLesson(l.id)}
                  aria-current={l.id === lesson.id ? "true" : undefined}
                >
                  <strong>{l.title}</strong>
                  <span>
                    {l.duration} · {l.level}
                    {p?.done ? " · завершён" : p ? " · в процессе" : " · не начат"}
                  </span>
                </button>
              );
            })}
          </aside>

          <section className="ds-panel lp-panel" aria-labelledby="lesson-title">
            <p id="lesson-title" className="lp-lesson-eyebrow">
              {lesson.title}
            </p>
            <p className="lp-lesson-lead">{lesson.summary}</p>
            <div className="lp-chips" style={{ marginBottom: 16 }}>
              {lesson.topics.map((t) => (
                <span key={t} className="lp-chip">
                  {t}
                </span>
              ))}
            </div>

            <div className="lp-lesson-body">
              {lesson.body.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>

            <dl className="lp-terms">
              {lesson.terms.map((t) => (
                <div key={t.term}>
                  <dt>{t.term}</dt>
                  <dd>{t.def}</dd>
                </div>
              ))}
            </dl>

            <div className="lp-interactive">
              <div className="lp-muted" style={{ marginBottom: 8 }}>
                Интерактивный пример
              </div>
              <div className="lp-interactive-sample">Aa Бб · {lesson.topics[0]}</div>
              <div className="lp-badge-row" style={{ marginTop: 12 }}>
                <Link className="ds-outline ds-focus" to={lesson.toolLink.to}>
                  {lesson.toolLink.label}
                </Link>
              </div>
            </div>

            {question && (
              <div className="lp-quiz">
                <div className="lp-row" style={{ justifyContent: "space-between" }}>
                  <strong style={{ font: "var(--type-action)" }}>
                    Вопрос {progress.qIndex + 1} из {lesson.quiz.length}
                  </strong>
                  <span className="lp-muted">
                    Верно: {progress.score}/{lesson.quiz.length}
                  </span>
                </div>
                <p style={{ margin: 0, color: "var(--ink)" }}>{question.prompt}</p>
                <div role="radiogroup" aria-label="Варианты ответа">
                  {question.options.map((opt, i) => {
                    let cls = "lp-quiz-option ds-focus";
                    if (picked === i) cls += " is-picked";
                    if (revealed && i === question.answerIndex) cls += " is-correct";
                    if (revealed && picked === i && i !== question.answerIndex) cls += " is-wrong";
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={picked === i}
                        className={cls}
                        disabled={revealed}
                        onClick={() => setPicked(i)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {revealed && <div className="lp-explain">{question.explain}</div>}
                <div className="lp-row">
                  {!revealed ? (
                    <button
                      type="button"
                      className="ds-primary ds-focus"
                      disabled={picked === null}
                      onClick={submitAnswer}
                    >
                      Проверить
                    </button>
                  ) : progress.qIndex < lesson.quiz.length - 1 ? (
                    <button type="button" className="ds-primary ds-focus" onClick={nextQuestion}>
                      Следующий вопрос
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ds-primary ds-focus"
                      onClick={() => {
                        setProgress({ done: true });
                        const idx = LESSONS.findIndex((l) => l.id === lesson.id);
                        const next = LESSONS[idx + 1];
                        if (next) selectLesson(next.id);
                      }}
                    >
                      {LESSONS.findIndex((l) => l.id === lesson.id) < LESSONS.length - 1
                        ? "Следующий урок"
                        : "Урок пройден"}
                    </button>
                  )}
                  {progress.done && (
                    <span className="lp-status-ok">
                      Завершён · {progress.score}/{lesson.quiz.length}
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {state.tab === "challenges" && challenge && (
        <div className="lp-challenge-layout">
          <aside className="lp-challenge-list" aria-label="Челленджи">
            {CHALLENGES.map((c) => {
              const st = challengeStatus(c);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`lp-challenge-btn ds-focus${c.id === challenge.id ? " is-current" : ""}`}
                  onClick={() => setState((s) => ({ ...s, challengeId: c.id }))}
                >
                  <strong>{c.title}</strong>
                  <span className={`lp-chal-status is-${st}`}>
                    {challengeStatusLabel(st)}
                  </span>
                </button>
              );
            })}
          </aside>
          <ChallengeDetail
            challenge={challenge}
            checks={state.checklist[challenge.id] ?? challenge.checklist.map(() => false)}
            onChecks={(checks) =>
              setState((s) => ({
                ...s,
                checklist: { ...s.checklist, [challenge.id]: checks },
              }))
            }
          />
        </div>
      )}
    </div>
  );
}

function ChallengeDetail({
  challenge,
  checks,
  onChecks,
}: {
  challenge: Challenge;
  checks: boolean[];
  onChecks: (c: boolean[]) => void;
}) {
  const st = challengeStatus(challenge);
  const range = `${formatRu(challenge.startsAt)} — ${formatRu(challenge.endsAt)}`;

  return (
    <section className="ds-panel lp-panel" aria-labelledby="chal-title">
      <div className="lp-badge-row">
        <span className={`lp-chal-status is-${st}`}>{challengeStatusLabel(st)}</span>
        <span className="lp-muted">{range} (МСК)</span>
      </div>
      <h3 id="chal-title">{challenge.title}</h3>
      <p>{challenge.description}</p>

      <h4 className="lp-subhead">Правила</h4>
      <ul className="lp-bullets">
        {challenge.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <h4 className="lp-subhead">Советы</h4>
      <ul className="lp-bullets">
        {challenge.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <h4 className="lp-subhead">Предложенные шрифты</h4>
      <div className="lp-chips">
        {challenge.suggestedFonts.map((id) => {
          const f = FONT_CATALOG.find((x) => x.id === id);
          return (
            <Link key={id} className="lp-chip ds-focus" to="/library">
              {f?.name ?? id}
            </Link>
          );
        })}
      </div>

      <h4 className="lp-subhead">Контрольный список</h4>
      <div className="lp-map-list">
        {challenge.checklist.map((item, i) => (
          <label key={item} className="lp-map-row">
            <input
              type="checkbox"
              checked={!!checks[i]}
              onChange={(e) => {
                const next = [...checks];
                next[i] = e.target.checked;
                onChecks(next);
              }}
            />
            <span>{item}</span>
          </label>
        ))}
      </div>

      <h4 className="lp-subhead">Вопросы</h4>
      {challenge.faq.map((f) => (
        <div key={f.q} className="lp-faq">
          <strong>{f.q}</strong>
          <p>{f.a}</p>
        </div>
      ))}

      <div className="lp-row" style={{ marginTop: 16 }}>
        <Link className="ds-primary ds-focus" to="/lab">
          Подготовить в лаборатории
        </Link>
        <Link className="ds-secondary ds-focus" to="/profile">
          Мои работы (локально)
        </Link>
      </div>
    </section>
  );
}

function formatRu(iso: string) {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      dateStyle: "medium",
      timeZone: "Europe/Moscow",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
