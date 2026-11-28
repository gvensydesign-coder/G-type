/** TZ §4.3 — 36 languages for coverage checks and library filters. */
export type LangCoverage = "full" | "near" | "partial" | "none";

export type LanguageDef = {
  id: string;
  name: string;
  script: "cyrillic" | "latin";
};

export const LANGUAGES: LanguageDef[] = [
  { id: "ru", name: "Русский", script: "cyrillic" },
  { id: "uk", name: "Украинский", script: "cyrillic" },
  { id: "be", name: "Белорусский", script: "cyrillic" },
  { id: "bg", name: "Болгарский", script: "cyrillic" },
  { id: "sr-cyrl", name: "Сербский (кириллица)", script: "cyrillic" },
  { id: "mk", name: "Македонский", script: "cyrillic" },
  { id: "kk", name: "Казахский", script: "cyrillic" },
  { id: "tt", name: "Татарский", script: "cyrillic" },
  { id: "ba", name: "Башкирский", script: "cyrillic" },
  { id: "ky", name: "Киргизский", script: "cyrillic" },
  { id: "mn", name: "Монгольский", script: "cyrillic" },
  { id: "en", name: "Английский", script: "latin" },
  { id: "de", name: "Немецкий", script: "latin" },
  { id: "fr", name: "Французский", script: "latin" },
  { id: "es", name: "Испанский", script: "latin" },
  { id: "it", name: "Итальянский", script: "latin" },
  { id: "pt", name: "Португальский", script: "latin" },
  { id: "nl", name: "Нидерландский", script: "latin" },
  { id: "pl", name: "Польский", script: "latin" },
  { id: "cs", name: "Чешский", script: "latin" },
  { id: "sk", name: "Словацкий", script: "latin" },
  { id: "hu", name: "Венгерский", script: "latin" },
  { id: "ro", name: "Румынский", script: "latin" },
  { id: "tr", name: "Турецкий", script: "latin" },
  { id: "hr", name: "Хорватский / сербский (латиница)", script: "latin" },
  { id: "sl", name: "Словенский", script: "latin" },
  { id: "lt", name: "Литовский", script: "latin" },
  { id: "lv", name: "Латышский", script: "latin" },
  { id: "et", name: "Эстонский", script: "latin" },
  { id: "fi", name: "Финский", script: "latin" },
  { id: "sv", name: "Шведский", script: "latin" },
  { id: "nb", name: "Норвежский", script: "latin" },
  { id: "da", name: "Датский", script: "latin" },
  { id: "is", name: "Исландский", script: "latin" },
  { id: "az", name: "Азербайджанский", script: "latin" },
  { id: "uz", name: "Узбекский (латиница)", script: "latin" },
];

export const LANGUAGE_IDS = LANGUAGES.map((l) => l.id);

/** Default coverage set for a typical Cyrillic+Latin display/text family. */
export const DEFAULT_LANG_IDS = [
  "ru",
  "uk",
  "be",
  "bg",
  "en",
  "de",
  "fr",
  "es",
  "it",
  "pl",
  "cs",
];
