<script lang="ts">
  import DialogFrame from "./DialogFrame.svelte";
</script>

<DialogFrame title="Como a chance é calculada">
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
</DialogFrame>
