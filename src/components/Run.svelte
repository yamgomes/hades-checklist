<script lang="ts">
  import { Button, buttonVariants } from "$lib/components/ui/button/index.js";
  import { Card } from "$lib/components/ui/card/index.js";
  import { Tabs } from "bits-ui";
  import type { Checklist } from "../checklist.svelte";
  import { runPanes } from "../navigation";
  import Build from "./Build.svelte";
  import Icon from "./Icon.svelte";
  import Keepsakes from "./Keepsakes.svelte";
  import Room from "./Room.svelte";

  let { model }: { model: Checklist } = $props();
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
  <div class="run-toolbar">
    <Tabs.List
      class="flex flex-wrap gap-[.35rem]"
      aria-label="Painéis da tentativa"
    >
      {#each Object.values(runPanes) as { id, label, icon } (id)}
        <Tabs.Trigger
          value={id}
          data-pane={id}
          class={[
            buttonVariants({ variant: "outline" }),
            "data-[state=active]:border-[var(--gold)] data-[state=active]:text-[var(--gold)]",
          ]}
        >
          <Icon name={icon} />{label}
        </Tabs.Trigger>
      {/each}
    </Tabs.List>
    <div class="page-actions">
      <Button
        variant="outline"
        type="button"
        id="new-run"
        onclick={() => {
          model.dialog = { kind: "plan" };
        }}><Icon name="RotateCcw" /><span>Iniciar nova tentativa</span></Button
      >
      <Button
        variant="outline"
        type="button"
        id="run-settings"
        aria-haspopup="dialog"
        onclick={() => {
          model.dialog = { kind: "settings" };
        }}
        ><Icon name="Settings" /><span>Configuração da tentativa</span></Button
      >
    </div>
  </div>
  <Card
    as="section"
    class="reset-run"
    aria-label="Nova tentativa iniciada"
    hidden={!model.resetNotice}
  >
    <p id="reset-status" role="status" tabindex="-1">
      Nova tentativa iniciada. As recompensas ativas foram limpas e a checklist
      continua salva.
    </p>
    <Button
      variant="outline"
      type="button"
      hidden={!model.previous}
      onclick={() => model.undoRun()}>Desfazer</Button
    >
  </Card>
  <div class="grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-1">
    <Tabs.Content
      class="run-column run-overview"
      id={runPanes.rewards.id}
      value={runPanes.rewards.id}
    >
      <div class="grid min-w-0 content-start gap-[.8rem]">
        <Room {model} />
      </div>
      <div class="grid min-w-0 content-start gap-[.8rem]">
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

  .run-toolbar,
  .page-actions {
    @apply flex flex-wrap;
    gap: 0.35rem;
  }
  .run-toolbar {
    align-items: center;
    gap: 0.35rem 0.75rem;
  }
  .page-actions {
    justify-content: flex-end;
    margin-inline-start: auto;
  }
  :global(.run-column) {
    @apply grid min-w-0 min-h-0 overflow-auto overscroll-contain;
    align-content: start;
    gap: 0.8rem;
    padding: 0.2rem;
    scrollbar-gutter: stable;
  }
  :global(.run-overview) {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    container-type: size;
  }
  :global(.workspace .reset-run) {
    @apply flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 border border-border px-3 py-2 text-sm;
  }

  @media (max-width: 780px) {
    :global(.run-overview) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 460px) {
    .page-actions {
      flex-wrap: nowrap;
    }
    .page-actions :global(button) {
      @apply h-auto min-h-8 shrink whitespace-normal text-left;
    }
  }
</style>
