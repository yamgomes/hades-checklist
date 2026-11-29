import type { God } from "./domain";

export class ForecastSelection {
  open = $state(false);
  god = $state<God | "">("");
  target = $state("");
  kind = $state("");

  reset() {
    this.open = false;
    this.god = "";
    this.target = "";
    this.kind = "";
  }
}
