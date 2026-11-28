<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { gods } from "../../data.js";
  import { goldLaurelTarget } from "../../planner.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { Door, RankedRoom } from "../domain";
  import { startPlanning, type PanelResult } from "../planning";
  import { isGod, percent, reward, rewardIds, shopGods, shopOffers, totalEntries } from "../progress";
  import Choice from "./Choice.svelte";
  import Encounter from "./Encounter.svelte";
  import Icon from "./Icon.svelte";
  import PlanningStatus from "./PlanningStatus.svelte";
  import RoomResult from "./RoomResult.svelte";

  let { model }: { model: Checklist } = $props();
  const doors: Door[] = [...rewardIds, "Charon"];
  const charon = ["Loja de Charon", "Store", "#edd09a"] as const;
  const random = ["Oferta aleatória", "Shuffle", "#edd09a"] as const;
  const listFormat = new Intl.ListFormat("pt-BR");
  let shop = $derived(model.progress.shop);
  let comparing = $derived(model.inShop ? Boolean(model.encounter) : model.comparing);
  let doorResult = $state.raw<PanelResult<RankedRoom[]>>({ status: "loading" });
  let shopResult = $state.raw<PanelResult<RankedRoom[]>>({ status: "loading" });
  let shopMarked = $derived(model.doors.includes("Charon"));
  let doorCount = $derived(model.doors.length);
  let ranked = $derived(doorResult.status === "ready" ? doorResult.value : []);
  let leaders = $derived(ranked.filter(room =>
    room.score > 0 && room.score === ranked[0]?.score && room.freshCount === ranked[0]?.freshCount));
  let names = $derived(listFormat.format(leaders.map(room => reward(room.god)[0])));
  let doorMessage = $derived(doorResult.status !== "ready" ? ""
    : leaders.length === 1 ? "Priorize " + names + (shopMarked ? " entre as recompensas conhecidas" : doorCount ? " entre as portas marcadas" : " se essa opção aparecer") + "."
    : leaders.length > 1 ? names + (leaders.length === 2 ? " são as duas melhores opções." : " empatam entre as melhores opções.")
    : shopMarked && doorCount === 1 ? "Entre na loja para conferir as ofertas."
    : model.collected.size === totalEntries ? "Sua coleção está completa."
    : "Nenhuma dessas portas avança a checklist com as bênçãos registradas.");

  $effect(() => {
    if (!model.inRoomPane || model.inShop || comparing) return;
    const choices = model.doors.filter(door => door !== "Charon");
    if (shopMarked && !choices.length) {
      doorResult = { status: "ready", value: [] };
      return;
    }
    return startPlanning(model.planner, "rewards", { ...model.context, choices }, result => { doorResult = result; });
  });

  $effect(() => {
    if (!model.inRoomPane || !shop || shop.pending) return;
    const choices = shop.stock.filter(offer => offer !== "Random");
    if (!choices.length) {
      shopResult = { status: "ready", value: [] };
      return;
    }
    return startPlanning(model.planner, "rewards", { ...model.context, choices }, result => { shopResult = result; });
  });

  function reveal(value: string) {
    if (!shop) return;
    const revealed = isGod(value) ? value : "";
    model.updateShop({ ...shop, revealed }, revealed ? "encounter-heading" : "shop-reveal");
  }
</script>

<Card as="section" class="run-panel" id="door-panel" aria-labelledby="doors-heading" hidden={model.inShop || comparing}>
  <header class="room-heading">
    <h2 id="doors-heading" tabindex="-1">Próxima sala</h2>
    <Button variant="outline" id="open-encounter" type="button" onclick={() => {
      model.comparing = true;
      void focus("encounter-source");
    }}>Já estou no encontro</Button>
  </header>
  <fieldset class="door-fieldset">
    <legend>Marque as recompensas que apareceram nas portas</legend>
    <div class="door-choices" id="door-choices">
      {#each doors as door (door)}
        <Choice info={door === "Charon" ? charon : reward(door)} checked={model.doors.includes(door)}
          change={checked => model.setDoor(door, checked)} />
      {/each}
    </div>
    <Button variant="link" size="sm" type="button" id="clear-doors" hidden={!doorCount} onclick={() => {
      model.doors = [];
      document.querySelector<HTMLInputElement>("#door-choices input")?.focus();
    }}>Limpar portas</Button>
  </fieldset>
  <p class="text-muted-foreground" id="door-status" role="status">{doorMessage}</p>
  <p class="text-muted-foreground" id="door-forecast-context" hidden={doorCount !== 0}>Alvo de louros dourados em salas padrão · {percent.format(goldLaurelTarget(Number(model.progress.darkForesight)))}</p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (A lista é rolável pelo teclado.) -->
  <div id="door-results" role="region" aria-label="Recomendações de próxima sala" tabindex="0" aria-busy={doorResult.status === "loading"}>
    <PlanningStatus status={doorResult.status} />
    {#each ranked.slice(0, doorCount || 3) as room (room.god)}
      <RoomResult {room} weapon={model.progress.weapon}
        priority={leaders.includes(room) ? leaders.length === 1 ? "Melhor porta" : "Entre as melhores" : undefined}
        choose={() => model.enterRoom(room.god)} />
    {/each}
    {#if shopMarked && doorResult.status === "ready"}
      <Card as="article" class="door-result shop-result">
        <div class="door-name"><Icon name="Store" class="god-icon" /><h3>Loja de Charon</h3></div>
        <p class="text-muted-foreground">As ofertas ficam visíveis depois que você entra.</p>
        <Button variant="outline" type="button" id="enter-shop" onclick={() => model.enterShop()}>Entrei na loja</Button>
      </Card>
    {/if}
  </div>
</Card>
<Card as="section" class="run-panel shop-panel" id="shop-panel" aria-labelledby="shop-heading" hidden={!model.inShop || comparing}>
  <h2 id="shop-heading" tabindex="-1">Loja de Charon</h2>
  <p class="text-muted-foreground">Marque as bênçãos e os martelos que você pode comprar. Compras na loja não gastam a garantia de um Keepsake olímpico.</p>
  {#if shop}
    <fieldset class="door-fieldset" id="shop-fieldset" hidden={Boolean(shop.pending)}>
      <legend>Ofertas à venda</legend>
      <div class="door-choices" id="shop-stock">
        {#each shopOffers as offer (offer)}
          <Choice info={offer === "Random" ? random : reward(offer)} checked={shop.stock.includes(offer)}
            change={checked => model.setStock(offer, checked)} />
        {/each}
      </div>
    </fieldset>
    <div id="shop-results" aria-busy={!shop.pending && shopResult.status === "loading"}>
      {#if !shop.pending}
        <PlanningStatus status={shopResult.status} />
        {#if shopResult.status === "ready"}
          {@const rooms = shopResult.value}
          {@const recommended = rooms[0]?.score ?? 0}
          {#each rooms as room (room.god)}
            <RoomResult {room} weapon={model.progress.weapon} shop priority={recommended > 0 && room.score === recommended ? "Compra sugerida" : undefined}
              choose={() => model.buy(room.god)} />
          {/each}
          {#if shop.stock.includes("Random")}
            <Card as="article" class="door-result shop-result">
              <div class="door-name"><Icon name="Shuffle" class="god-icon" /><h3>Oferta aleatória</h3></div>
              <p class="text-muted-foreground">A divindade aparece após a compra.</p>
              <Button variant="outline" type="button" data-buy="Random" onclick={() => model.buy("Random")}>Comprei a oferta aleatória</Button>
            </Card>
          {:else if !rooms.length}<p class="text-muted-foreground">Marque uma ou mais ofertas para ver as sugestões.</p>{/if}
        {/if}
      {/if}
    </div>
    {#if shop.pending}
      <div class="shop-purchase" id="shop-purchase">
        <p id="shop-purchase-title">{model.encounter
          ? "Compra de " + reward(model.encounter)[0] + ". Registre a opção que você pegou no painel abaixo."
          : "Oferta aleatória comprada. Informe quem apareceu para comparar as bênçãos."}</p>
        {#if shop.pending === "Random"}
          <div id="shop-reveal-control">
            <label for="shop-reveal">Qual divindade apareceu após a compra?</label>
            <NativeSelect id="shop-reveal" value={shop.revealed} onchange={event => reveal(event.currentTarget.value)}>
              <option value="">Escolha a divindade</option>
              {#each shopGods as god (god)}<option value={god}>{gods[god][0]}</option>{/each}
            </NativeSelect>
          </div>
        {/if}
        <Button variant="link" size="sm" type="button" id="cancel-purchase" onclick={() => model.backToRoom()}>Voltar às ofertas</Button>
      </div>
    {/if}
  {/if}
  <div class="run-actions"><Button variant="outline" type="button" id="leave-shop" onclick={() => model.updateShop(null, "doors-heading")}>Saí da loja</Button></div>
</Card>
<Encounter {model} enabled={model.inRoomPane && comparing} visible={comparing} />
