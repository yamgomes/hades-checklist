<script lang="ts">
  import type { Checklist, Pane } from "../checklist.svelte";
  import Build from "./Build.svelte";
  import Keepsakes from "./Keepsakes.svelte";
  import Room from "./Room.svelte";

  let { model }: { model: Checklist } = $props();
  const panes = [
    { id: "run-rewards", label: "Sala e recompensas" },
    { id: "run-break", label: "Entre regiões" },
  ] satisfies { id: Pane; label: string }[];
</script>

<div id="run-view" hidden={!model.inRun}>
  <div class="run-toolbar">
    <div class="section-switch" role="group" aria-label="Painéis da tentativa">
      {#each panes as { id, label } (id)}
        <button
          class="button"
          type="button"
          data-pane={id}
          aria-controls={id}
          aria-pressed={model.pane === id}
          onclick={() => {
            model.pane = id;
          }}>{label}</button
        >
      {/each}
    </div>
    <div class="page-actions">
      <button
        class="button"
        type="button"
        id="new-run"
        onclick={() => {
          model.dialog = { kind: "plan" };
        }}>Iniciar nova tentativa</button
      >
    </div>
  </div>
  <section
    class="reset-run"
    id="reset-run"
    aria-label="Nova tentativa iniciada"
    hidden={!model.resetNotice}
  >
    <p id="reset-status" role="status" tabindex="-1">
      Nova tentativa iniciada. As recompensas ativas foram limpas e a checklist
      continua salva.
    </p>
    <button
      class="button"
      type="button"
      id="undo-reset"
      hidden={!model.previous}
      onclick={() => model.undoRun()}>Desfazer</button
    >
  </section>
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
