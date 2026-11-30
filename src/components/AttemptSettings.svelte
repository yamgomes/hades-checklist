<script lang="ts">
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import Slider from "$lib/components/ui/slider/slider.svelte";
  import { settings } from "../attempt-settings";
  import { equipmentName } from "../catalog/display";
  import { sigilOfTheDead } from "../catalog/index.ts";
  import { aspectOptions } from "../catalog/options";
  import type { Checklist } from "../checklist.svelte";
  import { formatPercent, t } from "../i18n";
  import { darkForesightBonus, godsLegacyBonus } from "../planner/forecast";
  import RadioChoices from "./RadioChoices.svelte";

  let { model }: { model: Checklist } = $props();
</script>

{#each settings as group (group.heading)}
  <div class="mb-4 rounded-lg border border-border bg-secondary p-3 last:mb-0">
    <h3>{t(group.heading)}</h3>
    <p class="mt-0.5 text-sm text-gold">{t(group.place)}</p>
    {#if group.instructions}<p class="mt-1.5 text-sm text-muted-foreground">
        {t(group.instructions)}
      </p>{/if}
    <div class="settings">
      {#each group.fields as { key, label, options, help, control } (key)}
        {@const id = "setting-" + key}
        {@const helpId = id + "-help"}
        {@const value = model.progress[key]}
        <div
          class="min-w-0"
          class:col-span-full={key === "weapon" ||
            key === "aspect" ||
            control === "slider"}
        >
          {#if control === "radio"}
            <fieldset aria-describedby={helpId}>
              <legend class="mb-1">{t(label)}</legend>
              <RadioChoices
                name={id}
                selected={value}
                choices={key === "aspect"
                  ? aspectOptions(model.progress.weapon)
                  : options}
                label={(option) =>
                  option ? equipmentName(option) : t("common.notSet")}
                choose={(option) => model.setSetting(key, option)}
                columns={key === "presence" || key === "cast"}
              />
            </fieldset>
          {:else if control === "slider"}
            {@const max = options.length - 1}
            {@const rank = Number(value)}
            {@const bonus =
              key === "godsLegacy"
                ? godsLegacyBonus(rank)
                : key === "darkForesight"
                  ? darkForesightBonus(rank)
                  : undefined}
            {@const bonusText =
              bonus === undefined ? "" : `+${formatPercent(bonus)}`}
            {@const levelText = t("settings.levelOf", { level: rank, max })}
            {@const valueText = bonusText
              ? `${bonusText} (${levelText})`
              : rank === 0
                ? t("settings.inactive")
                : levelText}
            {@const displayValue = bonusText
              ? `${bonusText} (${rank}/${max})`
              : rank === 0
                ? valueText
                : `${rank} / ${max}`}
            <div class="flex items-baseline justify-between gap-2">
              <span {id}>{t(label)}</span>
              <span
                class="tabular-nums text-muted-foreground"
                aria-hidden="true"
              >
                {displayValue}
              </span>
            </div>
            <Slider
              value={rank}
              {max}
              {valueText}
              labelledBy={id}
              describedBy={helpId}
              onValueChange={(rank) => model.setSetting(key, String(rank))}
            />
          {:else}
            <label for={id}>{t(label)}</label>
            <NativeSelect
              {id}
              {value}
              aria-describedby={helpId}
              onchange={(event) =>
                model.setSetting(key, event.currentTarget.value)}
            >
              {#each options as option (option)}
                <option
                  value={option}
                  disabled={key === "keepsake" &&
                    option === sigilOfTheDead &&
                    !!model.sigilUnavailable}
                >
                  {equipmentName(option)}
                </option>
              {/each}
            </NativeSelect>
          {/if}
          <p class="mt-1.5 text-sm text-muted-foreground" id={helpId}>
            {t(help)}
          </p>
          {#if key === "keepsake" && model.sigilUnavailable}
            <p class="mt-1.5 text-sm text-muted-foreground">
              {model.sigilUnavailable}
            </p>
          {/if}
        </div>
      {/each}
    </div>
  </div>
{/each}
