import type { God } from "./domain";

export class ForecastSelection {
  open = $state(false);
  god = $state<God | "">("");
  target = $state("");
  kind = $state("");
  bonus = $state("0");

  reset() {
    this.open = false;
    this.god = "";
    this.target = "";
    this.kind = "";
    this.bonus = "0";
  }
}
