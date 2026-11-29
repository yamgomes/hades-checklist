<script lang="ts">
  import { t } from "../i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { blocked, blockedBySigil, nameOf, unmet } from "../../planner.ts";
  import { settings } from "../attempt-settings";
  import { godNames } from "../catalog/display";
  import type { Checklist } from "../checklist.svelte";
  import type { Collectible } from "../domain";
  import Badge from "./Badge.svelte";
  import Icon from "./Icon.svelte";

  let { model, entry }: { model: Checklist; entry: Collectible } = $props();
  let conflicts = $derived(blocked(entry, model.held));
  let groups = $derived(unmet(entry, model.held));
  let relevant = $derived(
    new Set([
      ...entry.requires.flatMap((group) => group.choices),
      ...(entry.blocks ?? []),
    ]),
  );
  let locations = $derived(
    settings.slice(0, 2).flatMap((group) => {
      const fields = group.fields.filter((field) =>
        field.options.some((id) => relevant.has(id)),
      );
      return fields.length ? [{ ...group, fields }] : [];
    }),
  );
</script>

<p class="mb-[.9rem] text-muted-foreground **:data-[slot=badge]:ml-1">
  {godNames(entry)}
  <Badge type={entry.type} />
</p>
<h3>{t("boonDetails.requirements")}</h3>
{#if groups.length}
  <ul class="my-[.55rem] grid list-none gap-[.7rem] p-0">
    {#each groups as group (group.choices)}
      <li>
        <strong class="text-[.9rem] font-[650]"
          >{group.missing ? t("boonDetails.remainingRequirements", { count: group.missing }) : t("boonDetails.met")} · {group.count}
          {group.choices.length === 1 ? t("boonDetails.required") : t("boonDetails.fromTheOptions")}</strong
        >
        <div class="mt-[.3rem] flex flex-wrap gap-[.3rem]">
          {#each group.choices as id (id)}
            {@const met = model.held.has(id)}
            <span
              class={[
                "rounded-[.4rem] border px-[.45rem] py-[.15rem] text-[.86rem]",
                met
                  ? "border-[#597761] bg-[#283932] text-(--green)"
                  : "border-border text-muted-foreground",
              ]}
            >
              {nameOf(id) ?? id}{#if met}<Icon
                  name="Check"
                  class="ml-[.26rem]"
                />{/if}
            </span>
          {/each}
        </div>
      </li>
    {/each}
  </ul>
{:else}<p class="text-muted-foreground">
    {t("boonDetails.noBoonOrTalentRequirements")}
  </p>{/if}
{#if conflicts.length}<p class="my-[.7rem] text-primary">
    {t("boonDetails.incompatibleWith")} {conflicts.map(nameOf).join(", ")}.
  </p>{/if}
{#if entry.type === "hammer" && entry.blocks.length}<p
    class="text-muted-foreground"
  >
    {t("boonDetails.cannotBeCombinedWith")} {entry.blocks.map(nameOf).join(", ")}.
  </p>{/if}
{#if entry.note}<p class="text-muted-foreground">{t(entry.note)}</p>{/if}
{#each locations as group (group.heading)}
  <p class="mt-[.65rem] text-[.9rem] text-gold">
    <strong>{t(group.heading)}</strong> · {t(group.place)} · {group.fields
      .map((field) => t(field.label))
      .join(" e ")}
  </p>
{/each}
{#if model.inRun}
  <div class="dialog-actions">
    <Button
      variant="outline"
      type="button"
      data-run-toggle={entry.id}
      disabled={!model.progress.run.includes(entry.id) &&
        blockedBySigil(entry, model.held)}
      onclick={() => model.toggleActive(entry, false)}
      >{model.progress.run.includes(entry.id)
        ? t("boonDetails.removeFromRun")
        : t("boonDetails.addToRun")}</Button
    >
  </div>
{/if}
