<script lang="ts">
  import { t } from "../i18n";
  import { Button, buttonVariants } from "$lib/components/ui/button/index.js";
  import Slider from "$lib/components/ui/slider/slider.svelte";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Popover, Tabs } from "bits-ui";
  import type { Checklist } from "../checklist.svelte";
  import { runPanes } from "../navigation";
  import Build from "./Build.svelte";
  import Icon from "./Icon.svelte";
  import Keepsakes from "./Keepsakes.svelte";
  import Room from "./Room.svelte";

  let { model }: { model: Checklist } = $props();
  let rarityBonusText = $derived(
    t("run.rarityBonusValue", { bonus: model.rarityBonus }),
  );
</script>

<Tabs.Root
  class="workspace"
  hidden={!model.inRun}
  value={model.pane}
  onValueChange={(value) => {
    if (value === runPanes.rewards.id || value === runPanes.regionBreak.id)
      model.pane = value;
  }}
>
  <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
    <Tabs.List class="flex flex-wrap gap-1" aria-label={t("run.runPanels")}>
      {#each Object.values(runPanes) as { id, label, icon } (id)}
        <Tabs.Trigger
          value={id}
          data-pane={id}
          class={[
            buttonVariants({ variant: "outline" }),
            "font-heading data-[state=active]:border-brand-line data-[state=active]:bg-accent data-[state=active]:text-gold",
          ]}
        >
          <Icon name={icon} />{t(label)}
        </Tabs.Trigger>
      {/each}
    </Tabs.List>
    <Popover.Root>
      <Popover.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="outline">
            {t("run.rarityBonus")}
            <span class="tabular-nums text-primary">{rarityBonusText}</span>
          </Button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-labelledby="rarity-bonus-label"
          class="z-10 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          <div
            class="flex flex-wrap items-baseline justify-between gap-x-2 text-sm"
          >
            <span id="rarity-bonus-label">{t("run.rarityBonus")}</span>
            <span class="tabular-nums text-primary">{rarityBonusText}</span>
          </div>
          <Slider
            value={model.rarityBonus}
            max={30}
            step={10}
            valueText={rarityBonusText}
            labelledBy="rarity-bonus-label"
            describedBy="rarity-bonus-sources"
            onValueChange={(value) => (model.rarityBonus = value)}
          />
          <p id="rarity-bonus-sources" class="text-xs text-muted-foreground">
            {t("run.rarityBonusSources")}
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
    <div
      class="ms-auto flex flex-wrap justify-end gap-1 [@media(max-width:460px)]:flex-nowrap [@media(max-width:460px)]:[&_button]:h-auto [@media(max-width:460px)]:[&_button]:min-h-8 [@media(max-width:460px)]:[&_button]:shrink [@media(max-width:460px)]:[&_button]:whitespace-normal [@media(max-width:460px)]:[&_button]:text-left"
    >
      <Button
        variant="outline"
        class="border-brand-line text-gold"
        type="button"
        id="new-run"
        onclick={() => {
          model.dialog = { kind: "plan" };
        }}><Icon name="Play" /><span>{t("run.startANewRun")}</span></Button
      >
      <Button
        variant="outline"
        type="button"
        id="run-settings"
        aria-haspopup="dialog"
        onclick={() => {
          model.dialog = { kind: "settings" };
        }}><Icon name="Settings" /><span>{t("run.settings")}</span></Button
      >
    </div>
  </div>
  <Card
    as="section"
    class="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 border border-border px-3 py-2 text-sm"
    aria-label={t("run.newRunStarted")}
    hidden={!model.resetNotice}
  >
    <p id="reset-status" role="status" tabindex="-1">
      {t("run.resetDetails")}
    </p>
    <Button
      variant="outline"
      type="button"
      hidden={!model.previous}
      onclick={() => model.undoRun()}>{t("run.undo")}</Button
    >
  </Card>
  <div class="grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-1">
    <Tabs.Content
      class="grid min-h-0 min-w-0 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] grid-rows-[minmax(0,1fr)] content-stretch gap-3 overflow-clip overscroll-contain [@media(max-width:780px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:780px)]:grid-rows-[repeat(2,minmax(0,1fr))]"
      id={runPanes.rewards.id}
      value={runPanes.rewards.id}
    >
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (O painel é rolável pelo teclado.) -->
      <div
        class="run-column [container-type:size]"
        role="region"
        aria-label={t("run.roomAndRewards")}
        tabindex="0"
      >
        <Room {model} />
      </div>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (O painel é rolável pelo teclado.) -->
      <div
        class="run-column"
        role="region"
        aria-label={t("app.activeRewards")}
        tabindex="0"
      >
        <Build {model} />
      </div>
    </Tabs.Content>
    <Tabs.Content
      class="run-column"
      id={runPanes.regionBreak.id}
      value={runPanes.regionBreak.id}
    >
      <Keepsakes {model} />
    </Tabs.Content>
  </div>
</Tabs.Root>

<style lang="postcss">
  @reference "../../style.css";

  :global(.run-column) {
    @apply grid min-w-0 min-h-0 overflow-auto overscroll-contain;
    align-content: start;
    gap: 0.8rem;
    padding: 0.2rem;
    scrollbar-gutter: stable;
  }
</style>
