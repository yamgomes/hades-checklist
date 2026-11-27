# Códice das Bênçãos

Checklist de Hades I com progresso salvo localmente.

O **Códice** mostra a coleção permanente e os detalhes de cada bênção. Na **Tentativa atual**, use **Sala** para escolher portas ou comparar ofertas, **Recompensas** para acompanhar a build e a Pool of Purging e **Entre regiões** para trocar de Keepsake.

## Probabilidade no próximo encontro

Em **Tentativa atual → Sala**, escolha uma porta ou clique em **Já estou no encontro**. No painel de encontro, escolha a divindade da próxima oferta. A estimativa compara a chance de ver pelo menos uma bênção inédita antes e depois de cada escolha. A fração indica quantas inéditas estão entre as opções elegíveis sem trocas. Em **Alvo e condições da próxima oferta**, você pode escolher uma bênção específica para que sua chance individual entre no score.

Em **Recompensas → Configuração da tentativa → Probabilidades**, informe os níveis de **Gods’ Legacy**, **Dark Foresight** e **Approval Process**. Gods’ Legacy altera a rolagem de Lendárias e Duplas. Approval Process reduz as opções acessíveis após o sorteio. Dark Foresight eleva o alvo de recompensas de louro dourado, exibido antes de você marcar as portas. A chance dentro de uma oferta continua condicionada à divindade selecionada.

O modelo usa a pool elegível, os espaços ocupados, prioridades vinculadas e uma rolagem separada para Lendárias e Duplas, com o bônus do Keepsake olímpico correspondente. Na simulação de próxima oferta, marque **Trial of the Gods** para excluir Duplas e informe os bônus temporários que estarão ativos. Variações de outras salas, rerrolagens e trocas de último recurso ficam fora da estimativa. Consulte os [scripts de seleção](https://github.com/Weiqian-Ni-29/hades/blob/main/TraitScripts.lua#L1426-L1577), os [dados de prioridades](https://github.com/Weiqian-Ni-29/hades/blob/main/LootData.lua) e o [sorteio de recompensas](https://github.com/xiaoHEI-312/hades_mod/blob/master/RoomManager.lua#L4476-L4495).

## Levar o progresso para outro navegador ou para o app do Windows

1. Abra a checklist no mesmo endereço e perfil de navegador em que já está usando o app.
2. Abra **Dados locais** e clique em **Exportar progresso** para baixar o JSON.
3. Abra a checklist no destino, acesse **Dados locais**, clique em **Importar progresso** e selecione o arquivo.
4. Confira o resumo e clique em **Substituir progresso**. A importação substitui o progresso salvo no destino e inclui a checklist, as recompensas ativas e a configuração da tentativa.

## Windows com Tauri

Para gerar o instalador, use Node.js 20.19+ na linha 20, 22.12+ na linha 22 ou 24+. Siga os [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/) para Windows, incluindo Rust com a toolchain MSVC e as ferramentas de compilação C++.

```powershell
npm.cmd ci
npm.cmd run desktop:build
```

O instalador NSIS fica em `src-tauri/target/release/bundle/nsis/`. Após instalar, abra **Códice das Bênçãos** pelo menu Iniciar. O aplicativo instalado usa os arquivos empacotados e funciona offline sem iniciar o servidor web.

## Desenvolvimento

- `npm.cmd run dev` inicia o Vite em `http://127.0.0.1:4173` com atualização automática. Use `npm.cmd run desktop:dev` para desenvolver na janela do Tauri. Ambos usam a mesma porta.
- `npm.cmd run check` verifica os tipos TypeScript e os componentes Svelte. `npm.cmd test` executa os testes do planejador.
- `npm.cmd run build:web` gera os arquivos estáticos em `dist/`. `npm.cmd start` compila e serve uma prévia local desses arquivos.

O frontend usa Svelte com TypeScript estrito em `src/`. O motor de cálculo e o catálogo continuam nos módulos `planner.js` e `data.js`, com declarações de tipos para o frontend. O progresso continua na chave `hades-checklist-v1`, e os backups exportados continuam na versão 1.

Uma cópia do frontend anterior à migração está em [`legacy/`](./legacy/README.md).
