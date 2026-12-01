import type { God, RewardInfo, Weapon } from "../domain";

// Os nomes em inglês correspondem às entradas da lista.
// Cada grupo exige a quantidade indicada. Todos os grupos devem ser satisfeitos.
export const gods: Record<God, RewardInfo> = {
  Aphrodite: [
    "Afrodite",
    "Heart",
    "#f88cba",
  ],
  Ares: [
    "Ares",
    "Sword",
    "#ff866f",
  ],
  Artemis: [
    "Ártemis",
    "BowArrow",
    "#a8d86d",
  ],
  Athena: [
    "Atena",
    "Shield",
    "#e4d7a4",
  ],
  Demeter: [
    "Deméter",
    "Wheat",
    "#91dbff",
  ],
  Dionysus: [
    "Dionísio",
    "Wine",
    "#da99fa",
  ],
  Hermes: [
    "Hermes",
    "Wing",
    "#ffad60",
  ],
  Poseidon: [
    "Poseidon",
    "Trident",
    "#6ce0c3",
  ],
  Zeus: [
    "Zeus",
    "Zap",
    "#ffe170",
  ],
  Chaos: [
    "Caos",
    "DivergingArrows",
    "#acaaff",
  ],
};

export const sigilOfTheDead = "Sigil_of_the_Dead";

export const keepsakeIcons: Readonly<Record<string, string | undefined>> = {
  Eternal_Rose: "RoseBud",
  Blood_Filled_Vial: "TestTube",
  Adamant_Arrowhead: "Arrowhead",
  Owl_Pendant: "OwlHead",
  Frostbitten_Horn: "Cornucopia",
  Overflowing_Cup: "Wine",
  Conch_Shell: "Shell",
  Thunder_Signet: "SignetRing",
  Cosmic_Egg: "Egg",
  Lambent_Plume: "Feather",
  [sigilOfTheDead]: "Skull",
};

export const conditions: Readonly<Record<string, string | undefined>> = {
  Infernal_Soul: "Infernal Soul",
  Stygian_Soul: "Stygian Soul",
  Shadow_Presence: "Shadow Presence",
  Fiery_Presence: "Fiery Presence",
  Conch_Shell: "Conch Shell",
  Lambent_Plume: "Lambent Plume",
  [sigilOfTheDead]: "Sigil of the Dead (Hades’ Aid)",
  Eternal_Rose: "Eternal Rose",
  Blood_Filled_Vial: "Blood-Filled Vial",
  Adamant_Arrowhead: "Adamant Arrowhead",
  Owl_Pendant: "Owl Pendant",
  Frostbitten_Horn: "Frostbitten Horn",
  Overflowing_Cup: "Overflowing Cup",
  Thunder_Signet: "Thunder Signet",
  Cosmic_Egg: "Cosmic Egg",
  Beowulf: "Aspect of Beowulf",
  Hera: "Aspect of Hera",
  Other_Aspect: "Outro aspecto",
  Zagreus: "Aspect of Zagreus",
  Nemesis: "Aspect of Nemesis",
  Poseidon: "Aspect of Poseidon",
  Arthur: "Aspect of Arthur",
  Achilles: "Aspect of Achilles",
  Hades: "Aspect of Hades",
  Guan_Yu: "Aspect of Guan Yu",
  Chaos: "Aspect of Chaos",
  Zeus: "Aspect of Zeus",
  Chiron: "Aspect of Chiron",
  Rama: "Aspect of Rama",
  Talos: "Aspect of Talos",
  Demeter: "Aspect of Demeter",
  Gilgamesh: "Aspect of Gilgamesh",
  Eris: "Aspect of Eris",
  Hestia: "Aspect of Hestia",
  Lucifer: "Aspect of Lucifer",
};

export const keepsakeGods: Readonly<Record<string, God | undefined>> = {
  Eternal_Rose: "Aphrodite",
  Blood_Filled_Vial: "Ares",
  Adamant_Arrowhead: "Artemis",
  Owl_Pendant: "Athena",
  Frostbitten_Horn: "Demeter",
  Overflowing_Cup: "Dionysus",
  Conch_Shell: "Poseidon",
  Thunder_Signet: "Zeus",
};

export const setupOptions: Readonly<
  Record<"presence" | "cast" | "aspect" | "keepsake", readonly string[]>
> = {
  presence: [
    "Shadow_Presence",
    "Fiery_Presence",
  ],
  cast: [
    "Infernal_Soul",
    "Stygian_Soul",
  ],
  aspect: [
    "Other_Aspect",
    "Beowulf",
    "Hera",
  ],
  keepsake: [
    "",
    ...Object.keys(keepsakeGods),
    "Cosmic_Egg",
    "Lambent_Plume",
    sigilOfTheDead,
  ],
};

export const weapons: Record<
  Weapon,
  { name: string; aspects: readonly string[] }
> = {
  Sword: {
    name: "Stygian Blade",
    aspects: [
      "Zagreus",
      "Nemesis",
      "Poseidon",
      "Arthur",
    ],
  },
  Spear: {
    name: "Eternal Spear",
    aspects: [
      "Zagreus",
      "Achilles",
      "Hades",
      "Guan_Yu",
    ],
  },
  Shield: {
    name: "Shield of Chaos",
    aspects: [
      "Zagreus",
      "Chaos",
      "Zeus",
      "Beowulf",
    ],
  },
  Bow: {
    name: "Heart-Seeking Bow",
    aspects: [
      "Zagreus",
      "Chiron",
      "Hera",
      "Rama",
    ],
  },
  Fists: {
    name: "Twin Fists",
    aspects: [
      "Zagreus",
      "Talos",
      "Demeter",
      "Gilgamesh",
    ],
  },
  Rail: {
    name: "Adamant Rail",
    aspects: [
      "Zagreus",
      "Eris",
      "Hestia",
      "Lucifer",
    ],
  },
};
