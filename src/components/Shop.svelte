<script lang="ts">
  import { t } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { reward } from "../catalog/display";
  import { isGod, shopGods, shopOffers } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import type { RankedRoom } from "../domain";
  import { knownStock } from "../planner/rewards";
  import { planRewardChoices, type PanelResult } from "../planning";
  import Icon from "./Icon.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";
  import RewardChoices from "./RewardChoices.svelte";
  import RoomResult from "./RoomResult.svelte";

  let { model, comparing }: { model: Checklist; comparing: boolean } = $props();
  let random = $derived([
    t("shop.randomOffer"),
    "Shuffle",
    "var(--gold)",
  ] as const);
  let shop = $derived(model.progress.shop);
  let shopResult = $state.raw<PanelResult<RankedRoom[]>>({ status: "loading" });

  $effect(() => {
    if (!model.inRoomPane || !shop || shop.pending) return;
    return planRewardChoices(
      model.planner,
      model.context,
      knownStock(shop.stock),
      (result) => {
        shopResult = result;
      },
    );
  });

  function reveal(value: string) {
    if (!shop) return;
    const revealed = isGod(value) ? value : "";
    model.updateShop(
      { ...shop, revealed },
      revealed ? "encounter-heading" : "shop-reveal",
    );
  }
</script>

<Card
  as="section"
  class="run-panel"
  aria-labelledby="shop-heading"
  hidden={!model.inShop || comparing}
>
  <h2 id="shop-heading" tabindex="-1">{t("room.charonsShop")}</h2>
  <p class="mt-2 text-sm text-muted-foreground">
    {t("shop.instructions")}
  </p>
  {#if shop}
    <RewardChoices
      legend={t("shop.offersForSale")}
      hidden={Boolean(shop.pending)}
      choices={shopOffers}
      selected={shop.stock}
      info={(offer) => (offer === "Random" ? random : reward(offer))}
      change={(offer, checked) => model.setStock(offer, checked)}
    />
    <div
      class="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-2"
      aria-busy={!shop.pending && shopResult.status === "loading"}
    >
      {#if !shop.pending}
        <PlanningStatus status={shopResult.status} />
        {#if shopResult.status === "ready"}
          {@const rooms = shopResult.value}
          {@const recommended = rooms[0]?.score ?? 0}
          {#each rooms as room (room.god)}
            <RoomResult
              {room}
              weapon={model.progress.weapon}
              shop
              priority={recommended > 0 && room.score === recommended
                ? t("shop.suggestedPurchase")
                : undefined}
              choose={() => model.buy(room.god)}
            />
          {/each}
          {#if shop.stock.includes("Random")}
            <Card as="article" class="door-result" style="--god: var(--gold)">
              <div class="door-name">
                <Icon name="Shuffle" class="text-god" />
                <h3>{t("shop.randomOffer")}</h3>
              </div>
              <p class="text-muted-foreground">
                {t("shop.theGodIsRevealedAfterPurchase")}
              </p>
              <Button
                variant="outline"
                type="button"
                data-buy="Random"
                onclick={() => model.buy("Random")}
                >{t("shop.iBoughtTheRandomOffer")}</Button
              >
            </Card>
          {:else if !rooms.length}<p class="text-muted-foreground">
              {t("shop.noSelectedOffers")}
            </p>{/if}
        {/if}
      {/if}
    </div>
    {#if shop.pending}
      <div class="mt-3 grid justify-items-start gap-2">
        <p>
          {model.encounter
            ? t("shop.purchaseRecorded", { name: reward(model.encounter)[0] })
            : t("shop.randomPurchaseRecorded")}
        </p>
        {#if shop.pending === "Random"}
          <div class="w-full">
            <label for="shop-reveal"
              >{t("shop.whichGodAppearedAfterThePurchase")}</label
            >
            <NativeSelect
              id="shop-reveal"
              class="mt-1"
              value={shop.revealed}
              onchange={(event) => reveal(event.currentTarget.value)}
            >
              <option value="">{t("shop.chooseTheGod")}</option>
              {#each shopGods as god (god)}<option value={god}
                  >{reward(god)[0]}</option
                >{/each}
            </NativeSelect>
          </div>
        {/if}
        <Button
          variant="link"
          size="sm"
          type="button"
          onclick={() => model.backToRoom()}
          >{t("encounterHeader.backToOffers")}</Button
        >
      </div>
    {/if}
  {/if}
  <div class="mt-3 flex flex-wrap gap-2">
    <Button
      variant="outline"
      type="button"
      onclick={() => model.updateShop(null, "doors-heading")}
      >{t("shop.iLeftTheShop")}</Button
    >
  </div>
</Card>
