import type { Collectible, Reward } from "../domain";
import {
  catalogs,
  translatedCatalogName,
  type Language,
} from "../locales/catalogs";

const godKeys = {
  Aphrodite: "god.aphrodite",
  Ares: "god.ares",
  Artemis: "god.artemis",
  Athena: "god.athena",
  Demeter: "god.demeter",
  Dionysus: "god.dionysus",
  Hermes: "god.hermes",
  Poseidon: "god.poseidon",
  Zeus: "god.zeus",
  Chaos: "god.chaos",
} as const;

export function rewardNameKey(id: Reward) {
  return id === "Hammer" ? "equipment.hammer" : godKeys[id];
}

export function compareEntryNames(
  a: Collectible,
  b: Collectible,
  language: Language = "en",
) {
  const aName = translatedCatalogName(language, a.id) ?? a.name;
  const bName = translatedCatalogName(language, b.id) ?? b.name;
  return aName.localeCompare(bName, language);
}

export function compareRewardNames(
  a: Reward,
  b: Reward,
  language: Language = "en",
) {
  const { messages } = catalogs[language];
  return messages[rewardNameKey(a)].localeCompare(
    messages[rewardNameKey(b)],
    language,
  );
}
