<script lang="ts">
  import { untrack } from "svelte";
  import { boons, conditions, gods, keepsakeGods, setupOptions, weapons } from "../../data.js";
  import { recommendHammerSetup, recommendSetup } from "../../planner.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import type { God } from "../domain";
  import { godNames } from "../progress";
  import Icon from "./Icon.svelte";

  let { model, close }: { model: Checklist; close: () => void } = $props();
  const recommendation = untrack(() => recommendSetup({ collected: model.collected, current: model.progress }));
  const hammerPlan = untrack(() => recommendHammerSetup({
    collected: model.collected, currentWeapon: model.progress.weapon, currentAspect: model.progress.aspect
  }));
  let config = $derived(recommendation?.config ?? model.progress);
  let useAspect = $derived(config.aspect === "Other_Aspect" && !["Beowulf", "Hera"].includes(model.progress.aspect)
    ? model.progress.aspect : config.aspect);
  let useWeapon = $derived(config.aspect === "Beowulf" ? "Shield" : config.aspect === "Hera" ? "Bow" : model.progress.weapon);
  let changes = $derived(useWeapon !== model.progress.weapon || useAspect !== model.progress.aspect ||
    config.presence !== model.progress.presence || config.cast !== model.progress.cast || config.keepsake !== model.progress.keepsake);
  let appliedHammer = $state(false);
  let keepsakeGod = $derived(keepsakeGods[config.keepsake]);
  let keepsakeHint = $derived(keepsakeGod ? "Atrai " + gods[keepsakeGod][0] + " na próxima oferta olímpica elegível."
    : config.keepsake === "Cosmic_Egg" ? "Facilita a entrada nos Chaos Gates e favorece bênçãos de Caos mais raras." : "");
  let aspect = $derived(config.aspect === "Other_Aspect" ? "Qualquer um, exceto Aspect of Beowulf ou Aspect of Hera" : conditions[config.aspect]);
  const mirrorKeys = ["presence", "cast"] as const;
  const distinctGods = new Set<God>();
  const starts = (recommendation?.ranked ?? []).flatMap(start => {
    const god = start.opening.gods[0];
    if (!god || distinctGods.has(god)) return [];
    distinctGods.add(god);
    return [{ ...start, god }];
  }).slice(0, 3);

  function apply() {
    model.setEquipment(useWeapon, useAspect);
    const { presence, cast, keepsake } = config;
    Object.assign(model.progress, { presence, cast, keepsake });
    model.save();
    void focus("plan-setup");
    model.notify("Configuração aplicada no app.");
  }

  function applyHammer() {
    if (!hammerPlan) return;
    model.setEquipment(hammerPlan.weapon, hammerPlan.aspect);
    model.save();
    appliedHammer = true;
    void focus("dialog-title");
    model.notify("Arma e aspecto atualizados no app.");
  }
</script>

{#if recommendation}
  <div class="plan-setup">
    <h3>Configuração recomendada</h3>
    <p class="setting-help">Equipe no jogo o que estiver disponível antes de sair. No Espelho, escolha os lados entre colchetes.</p>
    <p><b>Espelho:</b>
      {#each mirrorKeys as key, index (key)}
        {#if index > 0} e {/if}
        <span class="mirror-pair">
          {#each setupOptions[key] as id, index (id)}
            {#if index > 0} / {/if}
            {#if config[key] === id}<strong>[{conditions[id]}]</strong>{:else}{conditions[id]}{/if}
          {/each}
        </span>
      {/each}
    </p>
    <p><b>Keepsake:</b> {conditions[config.keepsake] ?? "À sua escolha"}{keepsakeHint ? " · " + keepsakeHint : ""}</p>
    <p><b>Weapon Aspect:</b> {aspect}</p>
    <div class="plan-actions">
      {#if changes && !model.progress.run.length}
        <button class="button" type="button" id="apply-plan" onclick={apply}>Usar configuração no app</button>
      {/if}
      <button class="text-button" type="button" id="plan-setup" onclick={() => {
        close();
        model.showSetup();
      }}>Onde equipar e editar</button>
    </div>
  </div>
{/if}
{#if hammerPlan}
  <div class="plan-setup">
    <h3>Para buscar melhorias do martelo</h3>
    <p><b>Arma:</b> {weapons[hammerPlan.weapon].name}</p>
    <p><b>Weapon Aspect:</b> {conditions[hammerPlan.aspect]}</p>
    <p class="muted">{hammerPlan.missing.length} {hammerPlan.missing.length === 1 ? "melhoria faltante compatível" : "melhorias faltantes compatíveis"}. Procure {hammerPlan.missing.slice(0, 3).map(({ boon }) => boon.name).join(", ")}.</p>
    {#if !model.progress.run.length && !appliedHammer}
      <div class="plan-actions"><button class="button" type="button" id="apply-hammer-plan" onclick={applyHammer}>Usar arma e aspecto no app</button></div>
    {/if}
  </div>
{/if}
<div class="opening-list">
  {#each starts as { opening, routes, god }, index (opening.id)}
    {@const [name, icon, accent] = gods[god]}
    {@const [path, ...others] = routes.filter(route => route.steps.length > 1)}
    {@const collected = model.collected.has(opening.id)}
    <article class="opening-card" class:best={index === 0} style:--god={accent}>
      <div class="opening-header">
        <Icon name={icon} class="god-icon" />
        <div><p class="eyebrow">{index === 0 ? "Priorize este início" : "Outra opção de início"} · {name}</p><h3>{opening.name}</h3></div>
      </div>
      <p class="fresh" class:is-new={!collected}>{collected ? "Já coletada, mas abre caminho para bênçãos faltantes" : "Falta na coleção"}</p>
      {#if path}
        <ol class="opening-path" start="2">
          {#each path.steps.slice(1) as step (step.id)}<li><strong>{step.name}</strong> <small>{godNames(step)}</small></li>{/each}
        </ol>
      {/if}
      {#if others.length}
        <p class="muted opening-alternatives"><strong>Também ajuda a buscar</strong> {others.slice(0, 3).map(route => route.target.name).join(", ")}{others.length > 3 ? " e mais " + (others.length - 3) : ""}.</p>
      {/if}
      <button class="button" type="button" data-plan-god={god} onclick={() => {
        close();
        model.selectPlanGod(god);
      }}>Selecionar {name}</button>
    </article>
  {:else}
    <p class="empty">{boons.every(boon => model.collected.has(boon.id)) ? "Você já coletou todas as bênçãos." : "Nenhuma combinação abre caminho para as bênçãos faltantes."}</p>
  {/each}
</div>
