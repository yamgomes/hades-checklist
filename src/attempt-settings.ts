import { settingOptions } from "./catalog/setting-options";
import type { Setting } from "./domain";
import type { MessageKey } from "./i18n";

interface Field {
  key: Setting;
  label: MessageKey;
  options: readonly string[];
  help?: MessageKey;
  control?: "radio" | "slider";
}

interface SettingsGroup {
  heading: MessageKey;
  place?: MessageKey;
  fields: Field[];
}

export const settings: SettingsGroup[] = [
  {
    heading: "settings.mirrorOfNight",
    fields: [
      {
        key: "presence",
        label: "settings.presenceLabel",
        options: settingOptions.presence,
        control: "radio",
      },
      {
        key: "cast",
        label: "settings.castLabel",
        options: settingOptions.cast,
        control: "radio",
      },
    ],
  },
  {
    heading: "settings.courtyard",
    fields: [
      {
        key: "weapon",
        label: "equipment.equippedWeapon",
        options: settingOptions.weapon,
        control: "radio",
      },
      {
        key: "aspect",
        label: "equipment.weaponAspect",
        options: settingOptions.aspect,
        control: "radio",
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
      },
      {
        key: "darkForesight",
        label: "settings.darkForesight",
        options: settingOptions.darkForesight,
        control: "slider",
      },
      {
        key: "approvalProcess",
        label: "settings.approvalProcess",
        options: settingOptions.approvalProcess,
        control: "slider",
      },
    ],
  },
];
