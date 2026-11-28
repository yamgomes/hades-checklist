<script lang="ts">
  import { focus, type Checklist } from "../checklist.svelte";
  import { reward } from "../progress";
  import BoonDetails from "./BoonDetails.svelte";
  import Icon from "./Icon.svelte";
  import Offers from "./Offers.svelte";
  import OpeningPlan from "./OpeningPlan.svelte";

  let { model }: { model: Checklist } = $props();
  let content = $derived(model.dialog);
  let encounter = $derived(model.encounter);
  let dialog: HTMLDialogElement;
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

  $effect(() => {
    if (content && !dialog.open) {
      dialog.showModal();
      if (content.kind === "offers") void focus("offer-search");
      else if (content.kind === "plan") void focus("dialog-title");
    }
  });

  function close() {
    dialog.close();
    model.dialog = null;
  }
</script>

<dialog
  id="dialog"
  aria-labelledby="dialog-title"
  class:offers-dialog={content?.kind === "offers"}
  class:plan-dialog={content?.kind === "plan"}
  bind:this={dialog}
  onclose={() => {
    if (!dialog.open) model.dialog = null;
  }}
>
  <div class="dialog-top">
    <h2 id="dialog-title" tabindex="-1">{title}</h2>
    <button
      class="icon-button"
      id="close-dialog"
      type="button"
      aria-label="Fechar"
      onclick={close}><Icon name="X" /></button
    >
  </div>
  <div id="dialog-content">
    {#if content?.kind === "detail"}
      <BoonDetails {model} entry={content.entry} />
    {:else if content?.kind === "offers" && encounter}
      <Offers {model} {encounter} {close} />
    {:else if content?.kind === "plan"}
      <OpeningPlan {model} {close} />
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
</dialog>
