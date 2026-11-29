import enNames from "./catalog.en.json";
import en from "./en.json";
import ptBRNames from "./pt-BR/catalog.pt-BR.json";
import ptBR from "./pt-BR/pt-BR.json";

export type MessageKey = keyof typeof en;
type CatalogNames = Readonly<Record<string, string | undefined>>;

type Catalog = {
  label: string;
  messages: Record<MessageKey, string>;
  names: CatalogNames;
};

export const catalogs = {
  "pt-BR": { label: "Português", messages: ptBR, names: ptBRNames },
  en: { label: "English", messages: en, names: enNames },
} satisfies Record<string, Catalog>;

export type Language = keyof typeof catalogs;

export function translatedCatalogName(language: Language, id: string) {
  const names: CatalogNames = catalogs[language].names;
  return Object.hasOwn(names, id) ? names[id] : undefined;
}
