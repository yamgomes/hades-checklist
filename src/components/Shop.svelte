<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { gods } from "../catalog/index.ts";
  import type { Checklist } from "../checklist.svelte";
  import type { RankedRoom } from "../domain";
  import { startPlanning, type PanelResult } from "../planning";
  import { isGod, reward, shopGods, shopOffers } from "../progress";
  import RewardChoices from "./RewardChoices.svelte";
  import Icon from "./Icon.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";
  import RoomResult from "./RoomResult.svelte";

  let { model, comparing }: { model: Checklist; comparing: boolean } = $props();
  const random = ["Oferta aleatória", "Shuffle", "#edd09a"] as const;
  let shop = $derived(model.progress.shop);
  let shopResult = $state.raw<PanelResult<RankedRoom[]>>({ status: "loading" });

  $effect(() => {
    if (!model.inRoomPane || !shop || shop.pending) return;
    const choices = shop.stock.filter((offer) => offer !== "Random");
    if (!choices.length) {
      shopResult = { status: "ready", value: [] };
      return;
    }
    return startPlanning(
      model.planner,
      "rewards",
      { ...model.context, choices },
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
  <h2 id="shop-heading" tabindex="-1">Loja de Charon</h2>
  <p class="mt-2 text-sm text-muted-foreground">
    Marque as bênçãos e os martelos que você pode comprar. Compras na loja não
    gastam a garantia de um Keepsake olímpico.
  </p>
  {#if shop}
    <RewardChoices legend="Ofertas à venda" hidden={Boolean(shop.pending)}
      choices={shopOffers} selected={shop.stock}
      info={offer => offer === "Random" ? random : reward(offer)}
      change={(offer, checked) => model.setStock(offer, checked)} />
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
                ? "Compra sugerida"
                : undefined}
              choose={() => model.buy(room.god)}
            />
          {/each}
          {#if shop.stock.includes("Random")}
            <Card
              as="article"
              class="door-result"
              style="--god: var(--gold)"
            >
              <div class="door-name">
                <Icon name="Shuffle" class="god-icon" />
                <h3>Oferta aleatória</h3>
              </div>
              <p class="text-muted-foreground">
                A divindade aparece após a compra.
              </p>
              <Button
                variant="outline"
                type="button"
                data-buy="Random"
                onclick={() => model.buy("Random")}
                >Comprei a oferta aleatória</Button
              >
            </Card>
          {:else if !rooms.length}<p class="text-muted-foreground">
              Marque uma ou mais ofertas para ver as sugestões.
            </p>{/if}
        {/if}
      {/if}
    </div>
    {#if shop.pending}
      <div class="mt-[.8rem] grid justify-items-start gap-[.6rem]">
        <p>
          {model.encounter
            ? "Compra de " +
              reward(model.encounter)[0] +
              ". Registre a opção que você pegou no painel abaixo."
            : "Oferta aleatória comprada. Informe quem apareceu para comparar as bênçãos."}
        </p>
        {#if shop.pending === "Random"}
          <div class="w-full">
            <label for="shop-reveal"
              >Qual divindade apareceu após a compra?</label
            >
            <NativeSelect
              id="shop-reveal"
              class="mt-1"
              value={shop.revealed}
              onchange={(event) => reveal(event.currentTarget.value)}
            >
              <option value="">Escolha a divindade</option>
              {#each shopGods as god (god)}<option value={god}
                  >{gods[god][0]}</option
                >{/each}
            </NativeSelect>
          </div>
        {/if}
        <Button
          variant="link"
          size="sm"
          type="button"
          onclick={() => model.backToRoom()}>Voltar às ofertas</Button
        >
      </div>
    {/if}
  {/if}
  <div class="mt-[.65rem] flex flex-wrap gap-2">
    <Button
      variant="outline"
      type="button"
      onclick={() => model.updateShop(null, "doors-heading")}
      >Saí da loja</Button
    >
  </div>
</Card>
