<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { goldLaurelTarget } from "../../planner.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Door, RankedRoom } from "../domain";
  import { startPlanning, type PanelResult } from "../planning";
  import { percent, reward, rewardIds, totalEntries } from "../progress";
  import RewardChoices from "./RewardChoices.svelte";
  import Encounter from "./Encounter.svelte";
  import Icon from "./Icon.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";
  import RoomResult from "./RoomResult.svelte";
  import Shop from "./Shop.svelte";

  let { model }: { model: Checklist } = $props();
  const doors: Door[] = [...rewardIds, "Charon"];
  const charon = ["Loja de Charon", "Store", "#edd09a"] as const;
  const listFormat = new Intl.ListFormat("pt-BR");
  let comparing = $derived(
    model.inShop ? Boolean(model.encounter) : model.comparing,
  );
  let doorResult = $state.raw<PanelResult<RankedRoom[]>>({ status: "loading" });
  let shopMarked = $derived(model.doors.includes("Charon"));
  let doorCount = $derived(model.doors.length);
  let ranked = $derived(doorResult.status === "ready" ? doorResult.value : []);
  let leaders = $derived(
    ranked.filter(
      (room) =>
        room.score > 0 &&
        room.score === ranked[0]?.score &&
        room.freshCount === ranked[0]?.freshCount,
    ),
  );
  let doorMessage = $derived.by(() => {
    if (doorResult.status !== "ready") return "";
    const names = listFormat.format(leaders.map((room) => reward(room.god)[0]));
    if (leaders.length === 1) {
      if (shopMarked)
        return `Priorize ${names} entre as recompensas conhecidas.`;
      if (doorCount) return `Priorize ${names} entre as portas marcadas.`;
      return `Priorize ${names} se essa opção aparecer.`;
    }
    if (leaders.length === 2) return `${names} são as duas melhores opções.`;
    if (leaders.length > 2) return `${names} empatam entre as melhores opções.`;
    if (shopMarked && doorCount === 1)
      return "Entre na loja para conferir as ofertas.";
    if (model.collected.size === totalEntries)
      return "Sua coleção está completa.";
    return "Nenhuma dessas portas avança a checklist com as bênçãos registradas.";
  });

  $effect(() => {
    if (!model.inRoomPane || model.inShop || comparing) return;
    const choices = model.doors.filter((door) => door !== "Charon");
    if (shopMarked && !choices.length) {
      doorResult = { status: "ready", value: [] };
      return;
    }
    return startPlanning(
      model.planner,
      "rewards",
      { ...model.context, choices },
      (result) => {
        doorResult = result;
      },
    );
  });
</script>

<Card
  as="section"
  class="run-panel flex max-h-[100cqh] flex-col [&>:not([role=region])]:shrink-0 [@media(max-height:560px)]:max-h-none"
  aria-labelledby="doors-heading"
  hidden={model.inShop || comparing}
>
  <header class="room-heading">
    <h2 id="doors-heading" tabindex="-1">Próxima sala</h2>
    <Button
      variant="outline"
      type="button"
      onclick={() => {
        model.comparing = true;
        void focus("encounter-source-" + model.selectedReward);
      }}>Já estou no encontro</Button
    >
  </header>
  <RewardChoices id="door-choices" legend="Marque as recompensas que apareceram nas portas"
    choices={doors} selected={model.doors}
    info={door => door === "Charon" ? charon : reward(door)}
    change={(door, checked) => model.setDoor(door, checked)}>
    {#snippet actions()}
      <Button
        variant="link"
        size="sm"
        type="button"
        hidden={!doorCount}
        onclick={() => {
          model.doors = [];
          document
            .querySelector<HTMLButtonElement>('#door-choices [role="checkbox"]')
            ?.focus();
        }}>Limpar portas</Button
      >
    {/snippet}
  </RewardChoices>
  <p class="text-sm text-muted-foreground" role="status">{doorMessage}</p>
  <p class="mt-1 text-sm text-muted-foreground" hidden={doorCount !== 0}>
    Alvo de louros dourados em salas padrão · {percent.format(
      goldLaurelTarget(Number(model.progress.darkForesight)),
    )}
  </p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div
    class="mt-2.5 grid content-start gap-2 overflow-auto overscroll-contain p-1 [scrollbar-gutter:stable] [@media(max-height:560px)]:max-h-[45dvh]"
    role="region"
    aria-label="Recomendações de próxima sala"
    tabindex="0"
    aria-busy={doorResult.status === "loading"}
  >
    <PlanningStatus status={doorResult.status} />
    {#each ranked.slice(0, doorCount || 3) as room (room.god)}
      <RoomResult
        {room}
        weapon={model.progress.weapon}
        priority={leaders.includes(room)
          ? leaders.length === 1
            ? "Melhor porta"
            : "Entre as melhores"
          : undefined}
        choose={() => model.enterRoom(room.god)}
      />
    {/each}
    {#if shopMarked && doorResult.status === "ready"}
      <Card
        as="article"
        class="door-result"
        style="--god: var(--gold)"
      >
        <div class="door-name">
          <Icon name="Store" class="god-icon" />
          <h3>Loja de Charon</h3>
        </div>
        <p class="text-muted-foreground">
          As ofertas ficam visíveis depois que você entra.
        </p>
        <Button
          variant="outline"
          type="button"
          onclick={() => model.enterShop()}>Entrei na loja</Button
        >
      </Card>
    {/if}
  </div>
</Card>
<Shop {model} {comparing} />
<Encounter
  {model}
  enabled={model.inRoomPane && comparing}
  visible={comparing}
/>
