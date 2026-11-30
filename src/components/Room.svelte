<script lang="ts">
  import { getLanguage, t, formatPercent } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { goldLaurelTarget } from "../../planner.ts";
  import { reward, totalEntries } from "../catalog/display";
  import { rewardIds } from "../catalog/options";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Door, RankedRoom } from "../domain";
  import { knownDoors } from "../planner/rewards";
  import { planRewardChoices, type PanelResult } from "../planning";
  import Encounter from "./Encounter.svelte";
  import Icon from "./Icon.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";
  import RewardChoices from "./RewardChoices.svelte";
  import RoomResult from "./RoomResult.svelte";
  import Shop from "./Shop.svelte";

  let { model }: { model: Checklist } = $props();
  const doors: Door[] = [
    ...rewardIds,
    "Charon",
  ];
  let charon = $derived([
    t("room.charonsShop"),
    "Store",
    "var(--gold)",
  ] as const);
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
    const names = new Intl.ListFormat(getLanguage()).format(
      leaders.map((room) => reward(room.god)[0]),
    );
    if (leaders.length === 1) {
      if (shopMarked) return t("room.prioritizeKnownReward", { names });
      if (doorCount) return t("room.prioritizeMarkedDoor", { names });
      return t("room.prioritizeIfAvailable", { names });
    }
    if (leaders.length === 2)
      return t("room.namesAreTheTwoBestOptions", { names });
    if (leaders.length > 2)
      return t("room.namesTieForTheBestOptions", { names });
    if (shopMarked && doorCount === 1) return t("room.checkShopOffers");
    if (model.collected.size === totalEntries)
      return t("room.yourCollectionIsComplete");
    return t("room.noHelpfulDoor");
  });

  $effect(() => {
    if (!model.inRoomPane || model.inShop || comparing) return;
    return planRewardChoices(
      model.planner,
      model.context,
      knownDoors(model.doors),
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
    <h2 id="doors-heading" tabindex="-1">{t("room.nextRoom")}</h2>
    <Button
      variant="outline"
      type="button"
      onclick={() => {
        model.comparing = true;
        void focus("encounter-source-" + model.selectedReward);
      }}>{t("room.alreadyInEncounter")}</Button
    >
  </header>
  <RewardChoices
    id="door-choices"
    legend="Marque as recompensas que apareceram nas portas"
    choices={doors}
    selected={model.doors}
    info={(door) => (door === "Charon" ? charon : reward(door))}
    change={(door, checked) => model.setDoor(door, checked)}
  >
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
        }}>{t("room.clearDoors")}</Button
      >
    {/snippet}
  </RewardChoices>
  <p class="text-sm text-muted-foreground" role="status">{doorMessage}</p>
  <p class="mt-1 text-sm text-muted-foreground" hidden={doorCount !== 0}>
    {t("room.goldLaurelTargetInStandardRooms")}
    {formatPercent(goldLaurelTarget(Number(model.progress.darkForesight)))}
  </p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div
    class="mt-2.5 grid content-start gap-2 overflow-auto overscroll-contain p-1 [scrollbar-gutter:stable] [@media(max-height:560px)]:max-h-[45dvh]"
    role="region"
    aria-label={t("room.nextRoomRecommendations")}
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
            ? t("room.bestDoor")
            : t("room.amongTheBest")
          : undefined}
        choose={() => model.enterRoom(room.god)}
      />
    {/each}
    {#if shopMarked && doorResult.status === "ready"}
      <Card as="article" class="door-result" style="--god: var(--gold)">
        <div class="door-name">
          <Icon name="Store" class="god-icon" />
          <h3>{t("room.charonsShop")}</h3>
        </div>
        <p class="text-muted-foreground">
          {t("room.offersAppearAfterYouEnter")}
        </p>
        <Button
          variant="outline"
          type="button"
          onclick={() => model.enterShop()}>{t("room.iEnteredTheShop")}</Button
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
