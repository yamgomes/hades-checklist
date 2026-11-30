# Implementação e cálculo

[Voltar ao guia de uso](./README.md)

## Arquitetura e persistência

[`src/checklist.svelte.ts`](./src/checklist.svelte.ts) mantém o estado reativo da coleção e da tentativa. [`src/planning.ts`](./src/planning.ts) encaminha cálculos ao [Web Worker](./src/worker.ts), que executa as tarefas de [`planner-tasks.ts`](./planner-tasks.ts). [`src/progress.ts`](./src/progress.ts) normaliza os dados usando os IDs do catálogo, salva o progresso em `localStorage` e lê e escreve backups JSON.

## Elegibilidade e rotas

[`eligibility.ts`](./src/planner/eligibility.ts) verifica incompatibilidades e grupos de requisitos. Cada grupo exige uma quantidade mínima de alternativas e todos os grupos precisam ser satisfeitos. Simular uma escolha em um espaço ocupado substitui a bênção anterior. Sigil of the Dead ocupa o Chamado com Hades’ Aid, satisfaz requisitos compatíveis e bloqueia os outros Chamados e Smoldering Air.

Para estimar a distância até uma bênção, o motor soma as alternativas pendentes de menor custo em cada grupo. Uma escolha custa 1 mais o custo dos próprios requisitos, e conflitos e condições indisponíveis têm custo infinito. [`routes.ts`](./src/planner/routes.ts) usa busca em largura para encontrar sequências mínimas de pré-requisitos, com opção para preservar os espaços ocupados.

## Probabilidade de uma oferta

[`forecast.ts`](./src/planner/forecast.ts) estima uma oferta condicionada à divindade. A fração exibida conta as inéditas entre as elegíveis sem troca, excluindo as bênçãos já ativas. O percentual também considera um grupo separado de candidatas a troca.

1. O modelo monta até três opções. Sem troca, reserva vagas para Ataque, Especial, Esquiva e Arremessos prioritários. A reserva é de até uma vaga quando há um espaço prioritário ocupado e de até três quando estão livres.
2. Quando há candidatas a troca, o modelo atribui 10% à chance de reservar uma delas em lugar das vagas prioritárias. Se sobrar espaço e houver uma bênção vinculada elegível, como Static Discharge, o grupo tem 50% de chance de receber uma vaga.
3. Ao preencher uma vaga com candidatas comuns e especiais disponíveis, a rolagem de Lendária ou Dupla começa em 12% para os olimpianos e 1% para Hermes. Soma 1 ponto percentual por nível de Gods’ Legacy, 10 pontos para a lembrança olímpica correspondente e o bônus temporário informado, até 100%. As especiais de Caos entram no sorteio comum. Julgamento dos Deuses exclui Duplas.
4. Cada nível de Approval Process reduz em uma a quantidade de opções acessíveis. O modelo remove opções uniformemente depois de montar a oferta.

O motor enumera os resultados por quantidade de opções de cada grupo e calcula seus pesos. Em um grupo com `N` candidatas, `A` alvos e `D` escolhas, a chance de sair sem alvo é `C(N − A, D) / C(N, D)`, em que `C` representa combinações. Para cada resultado, subtrai de 1 o produto das chances de sair sem alvo em todos os grupos. A média ponderada pelos pesos dos resultados dá a chance exibida. Para um alvo específico, a chance em cada resultado é `D / N` no grupo a que pertence.

O alvo de recompensas de louro dourado em salas padrão é 55% mais 2 pontos percentuais por nível de Dark Foresight. A estimativa de bênçãos continua condicionada à divindade.

O modelo presume que a raridade permite a troca quando há candidatas. Variações de raridade e de sala, rerrolagens e trocas de último recurso ficam fora da estimativa. Referências do modelo incluem os [scripts de seleção](https://github.com/Weiqian-Ni-29/hades/blob/main/TraitScripts.lua#L1426-L1577), os [dados de prioridades](https://github.com/Weiqian-Ni-29/hades/blob/main/LootData.lua) e o [sorteio de recompensas](https://github.com/xiaoHEI-312/hades_mod/blob/master/RoomManager.lua#L4476-L4495).

## Pontuação das sugestões

[`ranking.ts`](./src/planner/ranking.ts) começa com 3 pontos para uma bênção comum inédita ou 8 para uma Lendária ou Dupla inédita. Para cada alvo pendente, compara a distância antes e depois da escolha. Se a distância diminui, soma `peso / (distância nova + 1)`. Se aumenta, subtrai `peso / (distância anterior + 1)`. O peso é 1 para uma comum e 3 para uma Lendária ou Dupla.

A previsão posterior considera a bênção escolhida como coletada. A diferença entre as probabilidades posterior e inicial, em escala de 0 a 1, ajusta a pontuação conforme os pesos abaixo.

| Modo                             | Qualquer inédita | Core inédita | Lendária ou Dupla inédita | Bênção-alvo |
| -------------------------------- | ---------------: | -----------: | ------------------------: | ----------: |
| Oferta de uma divindade          |                2 |          0,5 |                         - |           - |
| Oferta de uma divindade com alvo |             1,25 |         0,25 |                         - |           1 |
| Estimativa automática            |                2 |            - |                         2 |           - |

A estimativa automática usa a média dos oito olimpianos regulares com pesos iguais. Hermes e Caos ficam fora dessa média. A pontuação de uma porta de divindade combina a melhor bênção, 35% da soma das pontuações positivas das duas melhores alternativas e três vezes a chance de pelo menos uma inédita.

O martelo prioriza melhorias inéditas e, em seguida, as que bloqueiam menos melhorias. A Fonte de Purificação (Pool of Purging) compara o impacto de remover cada bênção sobre os pré-requisitos. [`rewards.ts`](./src/planner/rewards.ts) reúne as recomendações de portas e loja. [`opening.ts`](./src/planner/opening.ts) usa o catálogo e as rotas para sugerir a configuração inicial.

## Windows com Wails

O aplicativo desktop usa Wails 3 e Microsoft Edge WebView2. Para compilar, use Go 1.26 ou superior e Node.js 20.19+ na linha 20, 22.12+ na linha 22 ou 24+. Deixe `wails3` no `PATH`.

```powershell
go install github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0
npm.cmd ci
npm.cmd run desktop:build
```

Abra `bin/hades-checklist.exe` diretamente. O executável inclui o frontend e funciona offline em computadores Windows x64 com o WebView2 instalado.

## Desenvolvimento

- Em um clone novo, execute `git config --local core.hooksPath .githooks` uma vez. Os hooks incrementam a versão patch nos commits locais com alterações e incluem no próprio commit a versão sincronizada no pacote npm e nos metadados do Windows.
- `npm.cmd run dev` inicia o Vite em `http://127.0.0.1:4173` com atualização automática. `npm.cmd run desktop:dev` abre a janela do Wails e usa a porta `4174`. Os dois podem rodar ao mesmo tempo.
- `npm.cmd run check` verifica os tipos TypeScript e os componentes Svelte. `npm.cmd test` executa os testes do planejador.
- `npm.cmd run build:web` gera os arquivos estáticos em `dist/`. `npm.cmd start` compila e serve uma prévia local no mesmo endereço do modo web. Para rodar a prévia ao mesmo tempo que o servidor de desenvolvimento, use `npm.cmd start -- --port 4175`.

O frontend usa Svelte com TypeScript estrito em `src/` e shadcn-svelte com Tailwind CSS. Os componentes shadcn-svelte ficam em `src/lib/components/ui/`, e os tokens do tema ficam em `style.css`. Para adicionar um componente, use `npx shadcn-svelte add <componente>`.

O motor de cálculo fica em `src/planner/`, com módulos de elegibilidade, previsão de ofertas, classificação de recompensas e planejamento da abertura. `planner.ts` reúne as exportações. O catálogo tipado fica em `src/catalog/`, dividido em bênçãos, melhorias do martelo e equipamento. O progresso continua na chave `hades-checklist-v1`, e os backups exportados continuam na versão 1.

As traduções da interface ficam em `src/locales/` e usam chaves estáveis, como `run.settings`. Para adicionar um idioma, copie o catálogo `pt-BR.json`, traduza os valores e registre o arquivo e seu rótulo em `src/i18n.ts`. O seletor usa os idiomas registrados. Use mensagens ICU para interpolação e plurais.
