<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { onDestroy } from "svelte";
  import { Checklist } from "./checklist.svelte";
  import Sidebar from "./components/Sidebar.svelte";
  import Catalog from "./components/Catalog.svelte";
  import Run from "./components/Run.svelte";
  import Dialog from "./components/Dialog.svelte";
  import Icon from "./components/Icon.svelte";

  const model = new Checklist();
  model.onHashChange(false);
  onDestroy(() => model.dispose());
</script>

<svelte:window onhashchange={() => model.onHashChange(true)} />

<div class="layout" data-view={model.inRun ? "run" : "catalog"}>
  <Sidebar {model} />
  <main>
    <nav class="workspace-nav" aria-label="Áreas do Códice">
      <Button variant="outline" id="back-home" href="#checklist" aria-current={model.inRun ? undefined : "page"}><Icon name="BookOpen" />Códice</Button>
      <Button variant="outline" id="open-run" href="#tentativa" aria-current={model.inRun ? "page" : undefined}><Icon name="Route" />Tentativa atual <span id="run-count" aria-label="Recompensas ativas">{model.progress.run.length}</span></Button>
    </nav>
    <Catalog {model} />
    <Run {model} />
    <footer>Catálogo de Hades I com os nomes em inglês do Códice. <a href="https://hades.wiki.gg/wiki/Hades:Boon_list" target="_blank" rel="noreferrer">Referência das bênçãos</a> · <a href="https://hades.fandom.com/wiki/Daedalus_Hammer" target="_blank" rel="noreferrer">Daedalus Hammer</a></footer>
  </main>
</div>
<Dialog {model} />
<p class="toast" id="feedback" role="status" hidden={!model.notice}>{model.notice}</p>
