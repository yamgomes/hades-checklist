<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { godNames, localizedNameOf } from "../../catalog/display";
  import { focus, type Checklist } from "../../checklist.svelte";
  import { getLanguage, t } from "../../i18n";
  import { byId } from "../../planner/eligibility";
  import DialogFrame from "./DialogFrame.svelte";

  let { model }: { model: Checklist } = $props();
  let unlocks = $derived(
    model.progress.collected.toReversed().flatMap((id) => {
      const time = model.progress.collectedAt[id];
      return time === undefined ? [] : [{ id, time }];
    }),
  );
  let undone = $state("");
  let dateFormat = $derived(
    new Intl.DateTimeFormat(getLanguage(), {
      dateStyle: "short",
      timeStyle: "short",
    }),
  );

  function undo(id: string, index: number) {
    const neighbor = unlocks[index + 1] ?? unlocks[index - 1];
    model.undoUnlock(id);
    undone = id;
    void focus(neighbor ? "undo-unlock-" + neighbor.id : "dialog-title");
  }
</script>

<DialogFrame title={t("unlockHistory.title")} returnFocus="open-unlock-history">
  <p class="sr-only" role="status">
    {undone
      ? t("unlockHistory.undone", { name: localizedNameOf(undone) ?? undone })
      : ""}
  </p>
  {#if unlocks.length}
    <ol class="space-y-1">
      {#each unlocks as { id, time }, index (id)}
        {@const entry = byId[id]}
        {@const name = localizedNameOf(id) ?? id}
        <li
          class="border border-transparent border-b-border px-3 py-2 first:rounded-md first:border-brand-line first:bg-accent/40"
        >
          {#if index === 0}
            <h3 class="mb-2 text-sm font-semibold text-gold">
              {t("unlockHistory.latest")}
            </h3>
          {/if}
          <div
            class="flex flex-wrap items-start justify-between gap-x-3 gap-y-2"
          >
            <div class="min-w-0">
              <strong class="block wrap-break-word">{name}</strong>
              {#if entry}
                <span class="text-sm text-muted-foreground"
                  >{godNames(entry)}</span
                >
              {/if}
            </div>
            <div class="ml-auto flex flex-col items-end gap-1">
              <time
                class="text-sm text-muted-foreground tabular-nums"
                datetime={new Date(time).toISOString()}
                >{dateFormat.format(time)}</time
              >
              <Button
                id={"undo-unlock-" + id}
                variant="outline"
                size="sm"
                type="button"
                aria-label={t("unlockHistory.undoItem", { name })}
                onclick={() => undo(id, index)}
                >{t("unlockHistory.undo")}</Button
              >
            </div>
          </div>
        </li>
      {/each}
    </ol>
  {:else}
    <p class="empty">{t("unlockHistory.empty")}</p>
  {/if}
</DialogFrame>
