export type Challenge = {
  id: string;
  title: string;
  description: string;
  /** Inclusive start (UTC midnight). Status computed from Date.now(). */
  startsAt: string;
  endsAt: string;
  rules: string[];
  tips: string[];
  suggestedFonts: string[];
  checklist: string[];
  faq: { q: string; a: string }[];
};

/** Four challenges from functional TZ §10. Status is date-derived — never hardcode. */
export const CHALLENGES: Challenge[] = [
  {
    id: "cafe",
    title: "Шрифт для кофейни",
    description:
      "Соберите вывесочный набор: название и короткое меню. Акцент на читаемости с 3–5 метров.",
    startsAt: "2026-11-01T00:00:00.000Z",
    endsAt: "2026-12-15T23:59:59.999Z",
    rules: [
      "Одна гарнитура или собственный набор из лаборатории.",
      "Постер 1:1 или 4:5 с названием до 40 символов.",
      "Работы хранятся локально — серверного приёма нет.",
    ],
    tips: ["Проверьте кернинг «Ка» и «То».", "Сравните с «Вольт» и «Столб»."],
    suggestedFonts: ["volt", "stolb", "tyaga"],
    checklist: [
      "Название читается на малом кегле",
      "Есть образец меню",
      "Сохранён локальный постер",
    ],
    faq: [
      {
        q: "Куда отправлять работу?",
        a: "Канал приёма не подключён. Сохраните постер в «Мои работы» локально.",
      },
    ],
  },
  {
    id: "nye",
    title: "Новогодняя открытка",
    description: "Праздничный акцидентный набор с одной короткой фразой и цифрами года.",
    startsAt: "2026-12-01T00:00:00.000Z",
    endsAt: "2027-01-10T23:59:59.999Z",
    rules: [
      "Формат постера 9:16 или 1:1.",
      "Можно использовать искажение — оно должно попасть в образец.",
      "Без имитации чужих публикаций и лайков.",
    ],
    tips: ["Попробуйте «Аппликацию» или рукописный сценарий.", "Проверьте цифры 2 и 0."],
    suggestedFonts: ["applikatsiya", "propis", "iskra"],
    checklist: ["Фраза ≤ 40 символов", "Цифры года согласованы", "PNG скачан"],
    faq: [
      {
        q: "Есть рейтинг?",
        a: "Нет. Рейтинги и победители в продукте не реализованы.",
      },
    ],
  },
  {
    id: "sign",
    title: "Вывеска из одного слова",
    description: "Одно слово — вся композиция. Работайте с шириной, контрастом и терминалами.",
    startsAt: "2026-10-01T00:00:00.000Z",
    endsAt: "2026-11-20T23:59:59.999Z",
    rules: [
      "Одно слово на кириллице или латинице.",
      "Разрешены альтернативы ss01–ss03.",
      "Сравнение с библиотекой обязательно перед финалом.",
    ],
    tips: ["Узкий «Столб» vs широкий «Тяга».", "Смотрите наложение в сравнении."],
    suggestedFonts: ["stolb", "tyaga", "signal"],
    checklist: ["Слово выбрано", "Альтернативы проверены", "Сравнение сохранено"],
    faq: [
      {
        q: "Можно латиницу?",
        a: "Да, если покрытие языка у выбранной гарнитуры это позволяет.",
      },
    ],
  },
  {
    id: "character",
    title: "Шрифт-персонаж",
    description: "Соберите набор, у которого есть «характер»: будто у букв есть настроение.",
    startsAt: "2026-11-15T00:00:00.000Z",
    endsAt: "2026-12-31T23:59:59.999Z",
    rules: [
      "Минимум 8 знаков собственного набора или сильная правка библиотечной.",
      "Опишите характер одним предложением в профиле работы.",
      "Локальный постер обязателен.",
    ],
    tips: ["Сценарий «Отрисовать» или «С листа».", "Урок про засечки поможет."],
    suggestedFonts: ["nit", "plavnik", "cortes"],
    checklist: [
      "8+ знаков",
      "Описание характера",
      "Постер в «Моих работах»",
    ],
    faq: [
      {
        q: "Нужен аккаунт?",
        a: "Нет. Основные сценарии работают без аккаунта; данные локальные.",
      },
    ],
  },
];

export type ChallengeStatus = "soon" | "live" | "done";

export function challengeStatus(
  c: Challenge,
  now = Date.now(),
): ChallengeStatus {
  const start = Date.parse(c.startsAt);
  const end = Date.parse(c.endsAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return "soon";
  if (now < start) return "soon";
  if (now > end) return "done";
  return "live";
}

export function challengeStatusLabel(s: ChallengeStatus): string {
  if (s === "soon") return "Скоро";
  if (s === "live") return "Идёт";
  return "Завершён";
}
