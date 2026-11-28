<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import { focus, type Checklist } from "../checklist.svelte";
  import { reward } from "../progress";
  import BoonDetails from "./BoonDetails.svelte";
  import Icon from "./Icon.svelte";
  import Offers from "./Offers.svelte";
  import OpeningPlan from "./OpeningPlan.svelte";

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
          : "Como a chance é calculada",
  );

  function close() {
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
    id="dialog"
    class={["codex-dialog block data-closed:hidden", { "offers-dialog": content?.kind === "offers", "plan-dialog": content?.kind === "plan" }]}
    showCloseButton={false}
    onInteractOutside={(event) => event.preventDefault()}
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
    <Dialog.Header class="dialog-top">
      <Dialog.Title id="dialog-title" tabindex={-1}>
        {#snippet child({ props })}
          <h2 {...props}>{title}</h2>
        {/snippet}
      </Dialog.Title>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button {...props} variant="outline" size="icon" id="close-dialog" aria-label="Fechar"><Icon name="X" /></Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Header>
    <div id="dialog-content">
      {#if content?.kind === "detail"}
        <BoonDetails {model} entry={content.entry} />
      {:else if content?.kind === "offers" && encounter}
        <Offers {model} {encounter} {close} />
      {:else if content?.kind === "plan"}
        <OpeningPlan {model} close={closeAfterPlan} />
      {:else if content?.kind === "forecast"}
        <p>
          A estimativa vale para uma oferta da divindade selecionada. A fração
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
