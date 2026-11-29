import { addMessages, format, init, locale, number } from "svelte-i18n";
import { fromStore } from "svelte/store";
import en from "./locales/en.json";
import ptBR from "./locales/pt-BR.json";

export type MessageKey = keyof typeof ptBR;
type Catalog = Record<MessageKey, string>;
const catalogs = {
  "pt-BR": { label: "Português", messages: ptBR },
  en: { label: "English", messages: en },
} satisfies Record<string, { label: string; messages: Catalog }>;
export type Language = keyof typeof catalogs;

export const languageOptions = Object.entries(catalogs).map(
  ([
    code,
    { label },
  ]) => ({ code, label }),
);

const fallbackLanguage = "pt-BR";
const languageKey = "hades-checklist-language";

function isLanguage(value: string | null | undefined): value is Language {
  return typeof value === "string" && Object.hasOwn(catalogs, value);
}

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageKey);
    if (isLanguage(saved)) return saved;
  } catch {
    // The language can still be changed when browser storage is unavailable.
  }
  return fallbackLanguage;
}

for (const [
  language,
  { messages },
] of Object.entries(catalogs)) {
  addMessages(language, messages);
}
void init({
  fallbackLocale: fallbackLanguage,
  initialLocale: initialLanguage(),
});

const currentLocale = fromStore(locale);
const formatter = fromStore(format);
const numberFormatter = fromStore(number);

export function getLanguage(): Language {
  const current = currentLocale.current;
  return isLanguage(current) ? current : fallbackLanguage;
}

export function setLanguage(value: string) {
  if (!isLanguage(value)) return;
  void locale.set(value);
  try {
    localStorage.setItem(languageKey, value);
  } catch {
    // Keep the selection for this session.
  }
}

export function t(
  key: MessageKey,
  values?: Record<string, string | number>,
): string {
  return formatter.current(key, { values });
}

export function formatPercent(value: number) {
  return numberFormatter.current(value, {
    style: "percent",
    maximumFractionDigits: 1,
  });
}
