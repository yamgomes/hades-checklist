# Códice das Bênçãos

Checklist de Hades I com progresso salvo localmente.

## Probabilidade no próximo encontro

No painel de encontro, escolha a divindade que quer encontrar em seguida. A estimativa compara a chance atual de ver pelo menos uma bênção inédita em três opções com a chance após cada escolha. A fração indica quantas inéditas estão entre as opções elegíveis sem trocas. Abra **Chances por bênção core** em uma escolha para ver as probabilidades individuais que mudam.

O modelo usa os pré-requisitos do catálogo, os espaços já ocupados e a prioridade do jogo para os espaços livres. O sorteio restante usa pesos iguais e estima uma chance de troca de 10% quando há candidata. A estimativa simplifica raridades e regras de encontros especiais. Consulte os [scripts de seleção de bênçãos de Hades I](https://github.com/xiaoHEI-312/hades_mod/blob/master/UpgradeChoice.lua) e a [lista de prioridades por divindade](https://github.com/xiaoHEI-312/hades_mod/blob/master/LootData.lua).

## Levar o progresso para outro navegador ou para o app do Windows

1. Abra a checklist no mesmo endereço e perfil de navegador em que já está usando o app.
2. Abra **Dados locais** e clique em **Exportar progresso** para baixar o JSON.
3. Abra a checklist no destino, acesse **Dados locais**, clique em **Importar progresso** e selecione o arquivo.
4. Confira o resumo e clique em **Substituir progresso**. A importação substitui o progresso salvo no destino e inclui a checklist, as recompensas ativas e a configuração da tentativa.

## Windows com Tauri

Para gerar o instalador, instale o Node.js e siga os [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/) para Windows, incluindo Rust com a toolchain MSVC e as ferramentas de compilação C++.

```powershell
npm.cmd ci
npm.cmd run desktop:build
```

O instalador NSIS fica em `src-tauri/target/release/bundle/nsis/`. Após instalar, abra **Códice das Bênçãos** pelo menu Iniciar. O aplicativo instalado usa os arquivos empacotados e funciona offline sem iniciar o servidor web.

Para desenvolver no navegador, use `npm.cmd run dev`. Para desenvolver na janela desktop com hot reload, use `npm.cmd run desktop:dev`, que inicia o servidor local na porta 4173. Encerre uma instância de desenvolvimento que já esteja nessa porta antes de executar o segundo comando.
