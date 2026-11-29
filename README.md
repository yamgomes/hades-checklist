# Códice das Bênçãos

Checklist de Hades I com progresso salvo localmente.

O **Códice** mostra a coleção permanente e os detalhes de cada bênção. Na **Tentativa atual**, use **Sala e recompensas** para escolher portas, comparar ofertas e acompanhar a build e a Pool of Purging. Use **Entre regiões** para trocar de Keepsake.

## Probabilidade no próximo encontro

Em **Tentativa atual → Sala e recompensas**, escolha uma porta ou clique em **Já estou no encontro**. Use **Informar opções da tela** para comparar as bênçãos da oferta atual. Se quiser explorar um cenário, abra **Simular uma oferta futura** e escolha uma divindade. A estimativa compara a chance de ver pelo menos uma bênção inédita antes e depois de cada escolha. A fração indica quantas inéditas estão entre as opções elegíveis sem trocas. Você também pode selecionar uma bênção-alvo para incluir a chance dela no cálculo da prioridade.

Em **Sala e recompensas → Configuração da tentativa → Probabilidades**, informe os níveis de **Gods’ Legacy**, **Dark Foresight** e **Approval Process**. Gods’ Legacy altera a rolagem de Lendárias e Duplas. Approval Process reduz as opções acessíveis após o sorteio. Dark Foresight eleva o alvo de recompensas de louro dourado, exibido antes de você marcar as portas. A chance dentro de uma oferta continua condicionada à divindade selecionada.

O modelo usa a pool elegível, os espaços ocupados, prioridades vinculadas e uma rolagem separada para Lendárias e Duplas, com o bônus do Keepsake olímpico correspondente. Na simulação de próxima oferta, marque **Trial of the Gods** para excluir Duplas e informe os bônus temporários que estarão ativos. Variações de outras salas, rerrolagens e trocas de último recurso ficam fora da estimativa. Consulte os [scripts de seleção](https://github.com/Weiqian-Ni-29/hades/blob/main/TraitScripts.lua#L1426-L1577), os [dados de prioridades](https://github.com/Weiqian-Ni-29/hades/blob/main/LootData.lua) e o [sorteio de recompensas](https://github.com/xiaoHEI-312/hades_mod/blob/master/RoomManager.lua#L4476-L4495).

## Levar o progresso para outro navegador ou para o app do Windows

1. Abra a checklist no mesmo endereço e perfil de navegador em que já está usando o app.
2. Abra **Dados locais** e clique em **Exportar progresso** para baixar o JSON.
3. Abra a checklist no destino, acesse **Dados locais**, clique em **Importar progresso** e selecione o arquivo.
4. Confira o resumo e clique em **Substituir progresso**. A importação substitui o progresso salvo no destino e inclui a checklist, as recompensas ativas e a configuração da tentativa.

## Windows com Wails

O aplicativo desktop usa Wails 3 e Microsoft Edge WebView2. Para compilar, use Go 1.26 ou superior e Node.js 20.19+ na linha 20, 22.12+ na linha 22 ou 24+. Deixe `wails3` no `PATH`.

```powershell
go install github.com/wailsapp/wails/v3/cmd/wails3@v3.0.0
npm.cmd ci
npm.cmd run desktop:build
```

Abra `bin/hades-checklist.exe` diretamente. O executável inclui o frontend e funciona offline em computadores Windows x64 com o WebView2 instalado.

### Migrar o progresso do Tauri

O Tauri e o Wails usam perfis e origens de armazenamento distintos. Abra a versão Tauri, exporte o JSON em **Dados locais → Exportar progresso** e importe-o pelo menu **Dados locais** da versão Wails. A instalação Wails usa uma pasta e um atalho próprios, de modo que a versão anterior continua disponível para a transferência. A configuração antiga está em [`legacy/tauri/`](./legacy/tauri/README.md).

## Desenvolvimento

- `npm.cmd run dev` inicia o Vite em `http://127.0.0.1:4173` com atualização automática. `npm.cmd run desktop:dev` abre a janela do Wails e usa a porta `4174`. Os dois podem rodar ao mesmo tempo.
- `npm.cmd run check` verifica os tipos TypeScript e os componentes Svelte. `npm.cmd test` executa os testes do planejador.
- `npm.cmd run build:web` gera os arquivos estáticos em `dist/`. `npm.cmd start` compila e serve uma prévia local no mesmo endereço do modo web. Para rodar a prévia ao mesmo tempo que o servidor de desenvolvimento, use `npm.cmd start -- --port 4175`.

O frontend usa Svelte com TypeScript estrito em `src/` e shadcn-svelte com Tailwind CSS. Os componentes shadcn-svelte ficam em `src/lib/components/ui/`, e os tokens do tema ficam em `style.css`. Para adicionar um componente, use `npx shadcn-svelte add <componente>`.

O motor de cálculo fica em `src/planner/`, com módulos de elegibilidade, previsão de ofertas, classificação de recompensas e planejamento da abertura. `planner.ts` reúne as exportações. O catálogo tipado fica em `src/catalog/`, dividido em bênçãos, melhorias do martelo e equipamento. O progresso continua na chave `hades-checklist-v1`, e os backups exportados continuam na versão 1.

As traduções da interface ficam em `src/locales/` e usam chaves estáveis, como `run.settings`. Para adicionar um idioma, copie o catálogo `pt-BR.json`, traduza os valores e registre o arquivo e seu rótulo em `src/i18n.ts`. O seletor usa os idiomas registrados. Use mensagens ICU para interpolação e plurais.

Uma cópia do frontend anterior à migração está em [`legacy/`](./legacy/README.md).
