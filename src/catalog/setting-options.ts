import { setupOptions, weapons } from "./index";
import { weaponIds } from "./options";
import type { Setting } from "../domain";

const ranks = (max: number) =>
  Array.from({ length: max + 1 }, (_, rank) => String(rank));

export const settingOptions: Record<Setting, readonly string[]> = {
  presence: setupOptions.presence,
  cast: setupOptions.cast,
  weapon: [
    "",
    ...weaponIds,
  ],
  aspect: [
    "Other_Aspect",
    ...new Set(Object.values(weapons).flatMap((weapon) => weapon.aspects)),
  ],
  keepsake: setupOptions.keepsake,
  godsLegacy: ranks(10),
  darkForesight: ranks(10),
  approvalProcess: ranks(2),
};
