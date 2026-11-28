<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import { reward } from "../progress";
  import BoonDetails from "./BoonDetails.svelte";
  import Icon from "./Icon.svelte";
  import Offers from "./Offers.svelte";
  import OpeningPlan from "./OpeningPlan.svelte";
  import AttemptSettings from "./AttemptSettings.svelte";

  let { model }: { model: Checklist } = $props();
  let content = $derived(model.dialog);
  let encounter = $derived(model.encounter);
  let focusAfterClose: string | undefined;
  let title = $derived(
    content?.kind === "detail"
      ? content.entry.name
      : content?.kind === "offers" && encounter
        ? "Opções " +
          (encounter === "Hammer" ? "do " : "de ") +
          reward(encounter)[0]
        : content?.kind === "plan"
          ? "Preparar nova tentativa"
          : content?.kind === "settings"
            ? "Configuração da tentativa"
            : "Como a chance é calculada",
  );

  function close() {
    if (content?.kind === "settings") focusAfterClose = "run-settings";
    model.dialog = null;
  }

  function closeAfterPlan() {
    focusAfterClose = "reset-status";
    close();
  }
</script>

<Dialog.Root
  open={Boolean(content)}
  onOpenChange={(open) => {
    if (!open) close();
  }}
>
  <Dialog.Content
    class={["codex-dialog block data-closed:hidden", {
      "offers-dialog": content?.kind === "offers",
      "plan-dialog": content?.kind === "plan",
      "settings-dialog": content?.kind === "settings",
    }]}
    overlayClass="bg-[#100d12ba]"
    showCloseButton={false}
    onInteractOutside={(event) => {
      if (content?.kind !== "settings") event.preventDefault();
    }}
    onOpenAutoFocus={(event) => {
      const id = content?.kind === "offers" ? "offer-search" : "dialog-title";
      event.preventDefault();
      void focus(id, true);
    }}
    onCloseAutoFocus={(event) => {
      if (!focusAfterClose) return;
      event.preventDefault();
      void focus(focusAfterClose);
      focusAfterClose = undefined;
    }}
  >
    <Dialog.Header class="dialog-top flex-row items-center justify-between gap-3 text-left">
      <Dialog.Title id="dialog-title" tabindex={-1}>
        {#snippet child({ props })}
          <h2 {...props}>{title}</h2>
        {/snippet}
      </Dialog.Title>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button {...props} variant="outline" size="icon" aria-label="Fechar"><Icon name="X" /></Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Header>
    <div class={["[&>p+p]:mt-2.5", {
      "flex min-h-0 flex-1 flex-col": content?.kind === "offers",
      "settings-body": content?.kind === "settings",
    }]}>
      {#if content?.kind === "detail"}
        <BoonDetails {model} entry={content.entry} />
      {:else if content?.kind === "offers" && encounter}
        <Offers {model} {encounter} {close} />
      {:else if content?.kind === "plan"}
        <OpeningPlan {model} close={closeAfterPlan} />
      {:else if content?.kind === "settings"}
        <AttemptSettings {model} />
      {:else if content?.kind === "forecast"}
        <p>
          No cálculo automático, o app simula uma oferta de cada um dos oito
          olimpianos regulares após cada escolha. Dá o mesmo peso a cada
          divindade e usa a média para ajustar a prioridade. Os percentuais
          valem para uma oferta de bênçãos. Hermes e Caos ficam fora dessa média.
        </p>
        <p>
          Ao testar uma divindade específica, a estimativa vale para uma oferta dela. A fração
          indica quantas inéditas estão entre as elegíveis sem trocas. O Pacto
          pode reduzir quantas opções ficam disponíveis depois do sorteio. Cada
          escolha recalcula a pool, e uma bênção-alvo selecionada passa a pesar no
          score pela própria chance.
        </p>
        <p>
          Core inclui Ataque, Especial, Arremesso, Esquiva e Chamado. O grupo
          prioritário do sorteio usa Ataque, Especial, Esquiva e os Arremessos
          definidos por cada divindade. Quando um espaço prioritário já está
          ocupado, o modelo reserva uma opção para os espaços prioritários livres.
          Com todos livres, pode reservar até três.
        </p>
        <p>
          Hades’ Aid ocupa o Chamado enquanto o Sigil of the Dead está equipado.
          A estimativa exclui os outros Chamados e Smoldering Air, e inclui as
          bênçãos cujos requisitos aceitam Hades’ Aid.
        </p>
        <p>
          O modelo dá prioridade a certas bênçãos vinculadas e separa o sorteio de
          Lendárias e Duplas. Gods’ Legacy, o Keepsake olímpico da divindade e os
          bônus temporários informados alteram essa rolagem. Trial of the Gods
          exclui Duplas. Dark Foresight altera o alvo de louros dourados nas
          salas.
        </p>
        <p>
          O modelo usa 10% para uma troca quando há candidata e supõe que a
          raridade permite a troca. Outras variações de raridade e sala,
          rerrolagens e trocas de último recurso ficam fora da estimativa.
        </p>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

<style lang="postcss">
  @reference "../../style.css";

  :global(.codex-dialog) { @apply max-w-none overflow-auto p-4; width: min(37rem, calc(100% - 2rem)); max-height: calc(100dvh - 2rem); }
  :global(.dialog-top) { @apply mb-3; }
  :global(.plan-dialog) { width: min(58rem, calc(100% - 1rem)); max-height: calc(100dvh - 1rem); padding: clamp(.65rem, 2vw, 1rem); }
  :global(.plan-dialog .dialog-top) { @apply mb-2.5; }
  :global(.offers-dialog[data-state="open"]) { @apply flex h-dvh max-h-dvh flex-col; }
  :global(.offers-dialog .dialog-top) { @apply shrink-0; }
  :global(.settings-dialog[data-state="open"]) { @apply flex flex-col overflow-hidden; }
  :global(.settings-dialog .dialog-top) { @apply shrink-0; }
  .settings-body { @apply min-h-0 overflow-y-auto overscroll-contain; scrollbar-gutter: stable; }

  @media (max-width: 460px) {
    :global(.plan-dialog) { @apply p-2; }
    :global(.plan-dialog) h2 { @apply text-lg; }
    :global(.plan-dialog .dialog-top) { @apply mb-2; }
  }

  @media (max-width: 460px) and (max-height: 480px) {
    :global(.plan-dialog) { width: calc(100% - .5rem); max-height: calc(100dvh - .5rem); }
    :global(.plan-dialog .dialog-top) { @apply mb-1; }
  }
</style>
