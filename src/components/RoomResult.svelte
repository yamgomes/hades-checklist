<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { reward } from "../catalog/display";
  import type { RankedRoom } from "../domain";
  import ForecastStats from "./ForecastStats.svelte";
  import Icon from "./Icon.svelte";
  import Reason from "./Reason.svelte";

  let {
    room,
    priority,
    weapon,
    shop = false,
    choose,
  }: {
    room: RankedRoom;
    priority?: string;
    weapon: string;
    shop?: boolean;
    choose: () => void;
  } = $props();
  let [name, icon, accent] = $derived(reward(room.god));
  let best = $derived(room.best);
  let availability = $derived(
    !weapon
      ? "Selecione a arma para avaliar as melhorias."
      : !room.freshCount
        ? "Sem melhorias faltantes compatíveis nesta tentativa."
        : room.freshCount === 1
          ? "1 melhoria faltante pode aparecer"
          : room.freshCount + " melhorias faltantes podem aparecer",
  );
</script>

<Card
  as="article"
  class={["door-result", { best: Boolean(priority) }]}
  style={"--god: " + accent}
>
  <div class="door-name">
    <Icon name={icon} class="god-icon" />
    <h3>{name}</h3>
    {#if priority}<span class="text-[.78rem] font-bold text-primary"
        ><Icon name="Sparkles" /> {priority}</span
      >{/if}
  </div>
  <p class="text-muted-foreground">
    {#if room.forecast}Estimativa · <ForecastStats forecast={room.forecast} />
    {:else}{availability}{/if}
  </p>
  {#if best && (best.score ?? 0) > 0}
    <ul class="reasons empty:hidden!">
      <Reason label="Libera" entries={best.unlocks} /><Reason
        label="Aproxima"
        entries={best.advances}
      />
    </ul>
  {/if}
  <Button
    variant="outline"
    type="button"
    onclick={choose}
    data-buy={shop ? room.god : undefined}
    data-room-god={shop ? undefined : room.god}
  >
    {shop
      ? "Comprei a oferta de " + name
      : room.god === "Hammer"
        ? "Entrei na sala do martelo"
        : "Entrei na sala de " + name}
  </Button>
</Card>

<style>
  :global(.door-result.best):has(.door-name) {
    border-color: color-mix(in srgb, var(--god) 65%, var(--line));
  }
</style>
