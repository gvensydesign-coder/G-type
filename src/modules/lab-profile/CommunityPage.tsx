import { useMemo, useState } from "react";
import { PageHeader, MockTag, RealTag } from "../../components/ui";
import { LESSONS } from "./lessons";
import "./lab-profile.css";

export function CommunityPage() {
  const [lessonId, setLessonId] = useState(LESSONS[0]?.id ?? "");
  const lesson = useMemo(
    () => LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0],
    [lessonId],
  );
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);

  const question = lesson?.quiz[qIndex];

  function selectLesson(id: string) {
    setLessonId(id);
    setQIndex(0);
    setPicked(null);
    setRevealed(false);
    setScore(0);
  }

  function submitAnswer() {
    if (picked === null || !question || revealed) return;
    setRevealed(true);
    if (picked === question.answerIndex) setScore((s) => s + 1);
  }

  function nextQuestion() {
    if (!lesson) return;
    if (qIndex < lesson.quiz.length - 1) {
      setQIndex((i) => i + 1);
      setPicked(null);
      setRevealed(false);
    }
  }

  return (
    <div className="lp-stack">
      <PageHeader
        title="Сообщество"
        description="Уроки о шрифтовых понятиях с интерактивными примерами и проверочными вопросами."
        actions={
          <div className="lp-row">
            <RealTag>Уроки</RealTag>
            <RealTag>Квиз</RealTag>
            <MockTag>Живые контуры</MockTag>
          </div>
        }
      />

      <div className="lp-lessons">
        <aside className="lp-lesson-list" aria-label="Список уроков">
          {LESSONS.map((l) => (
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
              </span>
            </button>
          ))}
        </aside>

        <section className="ds-panel lp-panel" aria-labelledby="lesson-title">
          <h3 id="lesson-title">{lesson.title}</h3>
          <p>{lesson.summary}</p>
          <div className="lp-chips" style={{ marginBottom: 16 }}>
            {lesson.topics.map((t) => (
              <span key={t} className="lp-chip">
                {t}
              </span>
            ))}
          </div>

          <div
            className="ds-panel"
            style={{
              padding: 16,
              marginBottom: 20,
              background: "var(--well)",
              boxShadow: "none",
            }}
          >
            <div className="lp-muted" style={{ marginBottom: 8 }}>
              Интерактивный пример
            </div>
            <div
              style={{
                fontSize: 42,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                fontWeight: 600,
              }}
            >
              Aa Бб · {lesson.topics[0]}
            </div>
            <div className="lp-badge-row" style={{ marginTop: 12 }}>
              <MockTag>Контур глифа</MockTag>
              <span className="lp-muted">Показан набор текста, не векторный движок</span>
            </div>
          </div>

          {question && (
            <div className="lp-quiz">
              <div className="lp-row" style={{ justifyContent: "space-between" }}>
                <strong style={{ font: "var(--type-action)" }}>
                  Вопрос {qIndex + 1} из {lesson.quiz.length}
                </strong>
                <span className="lp-muted">
                  Верно: {score}/{lesson.quiz.length}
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
                ) : qIndex < lesson.quiz.length - 1 ? (
                  <button type="button" className="ds-primary ds-focus" onClick={nextQuestion}>
                    Следующий вопрос
                  </button>
                ) : (
                  <span className="lp-status-ok">
                    Урок пройден · {score}/{lesson.quiz.length}
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
