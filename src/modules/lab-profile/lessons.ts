export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explain: string;
};

export type Lesson = {
  id: string;
  title: string;
  duration: string;
  level: "базовый" | "средний" | "продвинутый";
  summary: string;
  topics: string[];
  quiz: QuizQuestion[];
};

export const LESSONS: Lesson[] = [
  {
    id: "metrics",
    title: "Метрики и базовая линия",
    duration: "8 мин",
    level: "базовый",
    summary: "Как читать baseline, x-height, ascender и descender в редакторе.",
    topics: ["baseline", "x-height", "эм-квадрат"],
    quiz: [
      {
        id: "m1",
        prompt: "Что задаёт вертикальную опору строки?",
        options: ["Tracking", "Baseline", "Kerning", "Contrast"],
        answerIndex: 1,
        explain: "Baseline — линия, на которой сидят буквы без выносных элементов.",
      },
      {
        id: "m2",
        prompt: "x-height — это высота…",
        options: ["заглавных", "строчных без выносных", "цифр", "межстрочья"],
        answerIndex: 1,
        explain: "x-height — высота строчных вроде «х», без ascender/descender.",
      },
    ],
  },
  {
    id: "spacing",
    title: "Интервалы и ритм",
    duration: "10 мин",
    level: "базовый",
    summary: "Боковые поля глифа, sidebearings и визуальная плотность набора.",
    topics: ["LSB/RSB", "ритм", "плотность"],
    quiz: [
      {
        id: "s1",
        prompt: "Sidebearing — это…",
        options: [
          "угол наклона",
          "поле слева/справа от контура",
          "ось вариации",
          "тепловая карта",
        ],
        answerIndex: 1,
        explain: "Левое и правое поля (LSB/RSB) определяют интервал до соседних знаков.",
      },
    ],
  },
  {
    id: "kerning",
    title: "Кернинг пар",
    duration: "12 мин",
    level: "средний",
    summary: "Когда править пары вручную и когда возвращать автозначение.",
    topics: ["пары", "AV", "То"],
    quiz: [
      {
        id: "k1",
        prompt: "Кернинг правит расстояние…",
        options: [
          "между всеми буквами сразу",
          "между конкретными парами",
          "только у цифр",
          "только у диакритики",
        ],
        answerIndex: 1,
        explain: "Кернинг — точечная правка отдельных пар, а не глобальный tracking.",
      },
    ],
  },
  {
    id: "opentype",
    title: "OpenType: ss01–ss03",
    duration: "9 мин",
    level: "средний",
    summary: "Стилистические наборы и чередование альтернативных форм.",
    topics: ["ss01", "alternates", "features"],
    quiz: [
      {
        id: "o1",
        prompt: "ss01 обычно включает…",
        options: [
          "новый язык",
          "стилистический набор альтернатив",
          "экспорт TTF",
          "тепловую карту",
        ],
        answerIndex: 1,
        explain: "Стилистические наборы (ssXX) переключают альтернативные глифы.",
      },
    ],
  },
  {
    id: "lab-paper",
    title: "Со листа бумаги",
    duration: "11 мин",
    level: "продвинутый",
    summary: "Как подготовить бланк, снимок и проверить сомнительные знаки.",
    topics: ["бланк", "OCR", "проверка"],
    quiz: [
      {
        id: "p1",
        prompt: "После распознавания бланка сначала…",
        options: [
          "скачать TTF",
          "проверить сомнительные и ненайденные знаки",
          "включить ss03",
          "сравнить с Вольт",
        ],
        answerIndex: 1,
        explain: "Сценарий «С листа» требует ревью сомнительных/пропущенных глифов до сборки.",
      },
    ],
  },
];
