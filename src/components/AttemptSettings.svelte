<script lang="ts">
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import Slider from "$lib/components/ui/slider/slider.svelte";
  import { sigilOfTheDead } from "../../data.js";
  import type { Checklist } from "../checklist.svelte";
  import { aspectOptions, equipmentName, settings } from "../progress";

  let { model }: { model: Checklist } = $props();
</script>

{#each settings as group (group.heading)}
  <div class="setting-group">
    <h3>{group.heading}</h3>
    <p class="setting-place">{group.place}</p>
    {#if group.instructions}<p class="setting-help">{group.instructions}</p>{/if}
    <div class="settings">
      {#each group.fields as { key, label, options, help, control } (key)}
        {@const id = "setting-" + key}
        {@const helpId = id + "-help"}
        {@const value = model.progress[key]}
        <div class="min-w-0" class:col-span-full={key === "weapon" || key === "aspect" || control === "slider"}>
          {#if control === "radio"}
            <fieldset aria-describedby={helpId}>
              <legend>{label}</legend>
              <div class="setting-options" class:mirror-options={key === "presence" || key === "cast"}>
                {#each (key === "aspect" ? aspectOptions(model.progress.weapon) : options) as option (option)}
                  <label class="choice-button">
                    <input
                      type="radio"
                      name={id}
                      value={option}
                      checked={value === option}
                      onchange={() => model.setSetting(key, option)}
                    />
                    {option ? equipmentName(option) : "Não definida"}
                  </label>
                {/each}
              </div>
            </fieldset>
          {:else if control === "slider"}
            {@const max = options.length - 1}
            {@const valueText = value === "0" ? "0 · Inativo" : "Nível " + value + " de " + max}
            <div class="flex items-baseline justify-between gap-2">
              <span id={id}>{label}</span>
              <span class="tabular-nums text-muted-foreground" aria-hidden="true">
                {value === "0" ? valueText : value + " / " + max}
              </span>
            </div>
            <Slider
              value={Number(value)}
              {max}
              {valueText}
              labelledBy={id}
              describedBy={helpId}
              onValueChange={rank => model.setSetting(key, String(rank))}
            />
          {:else}
            <label for={id}>{label}</label>
            <NativeSelect {id} {value} aria-describedby={helpId}
              onchange={event => model.setSetting(key, event.currentTarget.value)}>
              {#each options as option (option)}
                <option value={option} disabled={key === "keepsake" && option === sigilOfTheDead && !!model.sigilUnavailable}>
                  {equipmentName(option)}
                </option>
              {/each}
            </NativeSelect>
          {/if}
          <p class="setting-help" id={helpId}>{help}</p>
          {#if key === "keepsake" && model.sigilUnavailable}
            <p class="setting-help">{model.sigilUnavailable}</p>
          {/if}
        </div>
      {/each}
    </div>
  </div>
{/each}

<style lang="postcss">
  @reference "../../style.css";

  .setting-group { @apply mb-4 rounded-lg border border-border bg-secondary p-3; }
  .setting-group:last-child { margin-bottom: 0; }
  .setting-place { color: var(--gold); font-size: .9rem; margin-top: .15rem; }
  .setting-help { @apply mt-1.5 text-sm text-muted-foreground; }
  .setting-options { @apply mt-1 flex flex-wrap gap-1; }
  .mirror-options { @apply grid grid-cols-2; }
  .mirror-options :global(.choice-button) { @apply justify-center text-center; }
</style>
