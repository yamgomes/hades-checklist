<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { blocked, blockedBySigil, nameOf, unmet } from "../../planner.js";
  import type { Checklist } from "../checklist.svelte";
  import type { Collectible } from "../domain";
  import { godNames, settings } from "../progress";
  import Badge from "./Badge.svelte";
  import Icon from "./Icon.svelte";

  let { model, entry }: { model: Checklist; entry: Collectible } = $props();
  let conflicts = $derived(blocked(entry, model.held));
  let groups = $derived(unmet(entry, model.held));
  let relevant = $derived(new Set([...entry.requires.flatMap(group => group.choices), ...(entry.blocks ?? [])]));
  let locations = $derived(settings.slice(0, 2).flatMap(group => {
    const fields = group.fields.filter(field => field.options.some(id => relevant.has(id)));
    return fields.length ? [{ ...group, fields }] : [];
  }));
</script>

<p class="detail-meta">{godNames(entry)} <Badge type={entry.type} /></p>
<h3>Pré-requisitos</h3>
{#if groups.length}
  <ul class="requirements">
    {#each groups as group}
      <li>
        <strong>{group.missing ? "Falta escolher " + group.missing : "Cumprido"} · {group.count} {group.choices.length === 1 ? "requisito" : "entre as opções"}</strong>
        <div>
          {#each group.choices as id (id)}
            <span class="requirement" class:met={model.held.has(id)}>{nameOf(id) ?? id}{#if model.held.has(id)}<Icon name="Check" />{/if}</span>
          {/each}
        </div>
      </li>
    {/each}
  </ul>
{:else}<p class="text-muted-foreground">Sem pré-requisitos de bênçãos ou talentos.</p>{/if}
{#if conflicts.length}<p class="conflicts">Incompatível com {conflicts.map(nameOf).join(", ")}.</p>{/if}
{#if entry.type === "hammer" && entry.blocks.length}<p class="text-muted-foreground">Não combina com {entry.blocks.map(nameOf).join(", ")}.</p>{/if}
{#if entry.note}<p class="text-muted-foreground">{entry.note}</p>{/if}
{#each locations as group (group.heading)}
  <p class="location-note"><strong>{group.heading}</strong> · {group.place} · {group.fields.map(field => field.label).join(" e ")}</p>
{/each}
{#if model.inRun}
  <div class="dialog-actions">
    <Button variant="outline" type="button" data-run-toggle={entry.id}
      disabled={!model.progress.run.includes(entry.id) && blockedBySigil(entry, model.held)}
      onclick={() => model.toggleActive(entry, false)}>{model.progress.run.includes(entry.id) ? "Retirar da tentativa" : "Marcar na tentativa"}</Button>
  </div>
{/if}

<style>
  .location-note { color: var(--gold); font-size: .9rem; margin-top: .65rem; }
  .detail-meta { color: var(--muted); margin-bottom: .9rem; }
  .detail-meta :global([data-slot="badge"]) { margin-left: .25rem; }
  .requirements { margin: .55rem 0; padding: 0; list-style: none; display: grid; gap: .7rem; }
  .requirements strong { font-size: .9rem; font-weight: 650; }
  .requirements li div { display: flex; flex-wrap: wrap; gap: .3rem; margin-top: .3rem; }
  .requirement { padding: .15rem .45rem; border: 1px solid var(--line); border-radius: .4rem; color: var(--muted); font-size: .86rem; }
  .requirement.met { border-color: #597761; color: var(--green); background: #283932; }
  .requirement :global(.icon) { margin-left: .26rem; }
  .conflicts { margin: .7rem 0; color: var(--coral); }
</style>
