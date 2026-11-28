<script lang="ts">
  import { Card } from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import type { Checklist, Pane } from "../checklist.svelte";
  import Build from "./Build.svelte";
  import Icon from "./Icon.svelte";
  import Keepsakes from "./Keepsakes.svelte";
  import Room from "./Room.svelte";

  let { model }: { model: Checklist } = $props();
  const panes = [
    { id: "run-rewards", label: "Sala e recompensas", icon: "DoorOpen" },
    { id: "run-break", label: "Entre regiões", icon: "MapPin" },
  ] satisfies { id: Pane; label: string; icon: string }[];
</script>

<div class="workspace" hidden={!model.inRun}>
  <div class="run-toolbar">
    <div class="section-switch" role="group" aria-label="Painéis da tentativa">
      {#each panes as { id, label, icon } (id)}
        <Button
          variant="outline"
          type="button"
          data-pane={id}
          aria-controls={id}
          aria-pressed={model.pane === id}
          onclick={() => {
            model.pane = id;
          }}><Icon name={icon} />{label}</Button
        >
      {/each}
    </div>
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
        }}><Icon name="Settings" /><span>Configuração da tentativa</span></Button
      >
    </div>
  </div>
  <Card as="section"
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
  <div class="run-layout">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (O painel é rolável pelo teclado.) -->
    <div
      class="run-column run-overview"
      id="run-rewards"
      role="region"
      aria-label="Sala e recompensas"
      tabindex="0"
      hidden={model.pane !== "run-rewards"}
    >
      <div class="run-panels">
        <Room {model} />
      </div>
      <div class="run-panels">
        <Build {model} />
      </div>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (O painel é rolável pelo teclado.) -->
    <div
      class="run-column"
      id="run-break"
      role="region"
      aria-label="Entre regiões"
      tabindex="0"
      hidden={model.pane !== "run-break"}
    >
      <Keepsakes {model} />
    </div>
  </div>
</div>

<style lang="postcss">
  @reference "../../style.css";

  .run-toolbar, .section-switch, .page-actions { @apply flex flex-wrap; gap: .35rem; }
  .run-toolbar { align-items: center; gap: .35rem .75rem; }
  .page-actions { justify-content: flex-end; margin-inline-start: auto; }
  .section-switch :global([aria-pressed="true"]) { color: var(--gold); border-color: var(--gold); }
  .run-layout { @apply grid flex-1 min-w-0 min-h-0; grid-template: minmax(0, 1fr) / minmax(0, 1fr); }
  .run-column { @apply grid min-w-0 min-h-0 overflow-auto overscroll-contain; align-content: start; gap: .8rem; padding: .2rem; scrollbar-gutter: stable; }
  .run-overview { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); container-type: size; }
  .run-panels { @apply grid min-w-0; align-content: start; gap: .8rem; }
  .workspace :global(.reset-run) { @apply flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 border border-border px-3 py-2 text-sm; }

  @media (max-width: 780px) {
    .run-overview { grid-template-columns: minmax(0, 1fr); }
  }

  @media (max-width: 460px) {
    .page-actions { flex-wrap: nowrap; }
    .page-actions :global(button) { @apply h-auto min-h-8 shrink whitespace-normal text-left; }
  }
</style>
