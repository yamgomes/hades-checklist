import { settingOptions } from "./catalog/setting-options";
import type { MessageKey } from "./i18n";
import type { Setting } from "./domain";

interface Field {
  key: Setting;
  label: MessageKey;
  options: readonly string[];
  help: MessageKey;
  control?: "radio" | "slider";
}

interface SettingsGroup {
  heading: MessageKey;
  place: MessageKey;
  instructions?: MessageKey;
  fields: Field[];
}

export const settings: SettingsGroup[] = [
  {
    heading: "settings.mirrorOfNight",
    place: "settings.mirrorLocation",
    instructions:
      "settings.mirrorInstructions",
    fields: [
      {
        key: "presence",
        label: "settings.presenceLabel",
        options: settingOptions.presence,
        control: "radio",
        help: "settings.presenceHelp",
      },
      {
        key: "cast",
        label: "settings.castLabel",
        options: settingOptions.cast,
        control: "radio",
        help: "settings.castHelp",
      },
    ],
  },
  {
    heading: "settings.courtyard",
    place: "settings.courtyardLocation",
    fields: [
      {
        key: "weapon",
        label: "equipment.equippedWeapon",
        options: settingOptions.weapon,
        control: "radio",
        help: "settings.weaponHelp",
      },
      {
        key: "aspect",
        label: "equipment.weaponAspect",
        options: settingOptions.aspect,
        control: "radio",
        help: "settings.aspectHelp",
      },
      {
        key: "keepsake",
        label: "equipment.keepsake",
        options: settingOptions.keepsake,
        help: "settings.keepsakeHelp",
      },
    ],
  },
  {
    heading: "settings.odds",
    place: "settings.oddsLocation",
    fields: [
      {
        key: "godsLegacy",
        label: "settings.godsLegacy",
        options: settingOptions.godsLegacy,
        control: "slider",
        help: "settings.godsLegacyHelp",
      },
      {
        key: "darkForesight",
        label: "settings.darkForesight",
        options: settingOptions.darkForesight,
        control: "slider",
        help: "settings.darkForesightHelp",
      },
      {
        key: "approvalProcess",
        label: "settings.approvalProcess",
        options: settingOptions.approvalProcess,
        control: "slider",
        help: "settings.approvalProcessHelp",
      },
    ],
  },
];
