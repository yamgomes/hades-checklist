<script lang="ts">
  import { getLanguage, languageOptions, setLanguage, t } from "./i18n";
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { onDestroy } from "svelte";
  import { Checklist } from "./checklist.svelte";
  import Catalog from "./components/Catalog.svelte";
  import Dialog from "./components/Dialog.svelte";
  import Icon from "./components/Icon.svelte";
  import Run from "./components/Run.svelte";
  import Sidebar from "./components/Sidebar.svelte";
  import { routes } from "./navigation";

  const model = new Checklist();
  model.onHashChange(false);
  onDestroy(() => model.dispose());

  $effect(() => {
    document.querySelector('meta[name="description"]')?.setAttribute(
      "content", t("app.description"),
    );
  });
</script>

<svelte:head>
  <title>{t("app.title")}</title>
</svelte:head>

<svelte:window onhashchange={() => model.onHashChange(true)} />

<div class="layout" data-view={model.inRun ? "run" : "catalog"}>
  <Sidebar {model} />
  <main>
    <nav class="workspace-nav" aria-label={t("app.areasOfTheCodex")}>
      <Button
        variant="outline"
        id="back-home"
        href={routes.catalog}
        aria-current={model.inRun ? undefined : "page"}
        ><Icon name="BookOpen" />{t("app.codex")}</Button
      >
      <Button
        variant="outline"
        id="open-run"
        href={routes.run}
        aria-current={model.inRun ? "page" : undefined}
      >
        <Icon name="Route" />{t("app.currentRun")}
        <span
          class="rounded-full bg-[#553848] px-2 text-foreground"
          aria-label={t("app.activeRewards")}>{model.progress.run.length}</span
        >
      </Button>
      <div class="ml-auto flex flex-wrap items-center gap-[.35rem]">
        <Button
          variant="outline"
          type="button"
          id="open-backup"
          aria-haspopup="dialog"
          onclick={() => {
            model.dialog = { kind: "backup" };
          }}>{t("backup.open")}</Button
        >
        <div class="relative">
          <NativeSelect
            class="[&_select]:pl-8"
            aria-label={t("app.language")}
            value={getLanguage()}
            onchange={(event) => setLanguage(event.currentTarget.value)}
          >
            {#each languageOptions as { code, label } (code)}
              <option value={code} lang={code}>{label}</option>
            {/each}
          </NativeSelect>
          <Icon
            name="Globe"
            class="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </div>
      </div>
    </nav>
    <Catalog {model} />
    <Run {model} />
    <footer
      class="text-[.73rem] text-muted-foreground [@media(max-width:640px)]:text-[.66rem]"
    >
      {t("app.catalogNote")} <a
        class="text-primary underline underline-offset-[.2em]"
        href="https://hades.wiki.gg/wiki/Hades:Boon_list"
        target="_blank"
        rel="noreferrer">{t("app.boonReference")}</a
      >
      ·
      <a
        class="text-primary underline underline-offset-[.2em]"
        href="https://hades.fandom.com/wiki/Daedalus_Hammer"
        target="_blank"
        rel="noreferrer">{t("equipment.hammer")}</a
      >
    </footer>
  </main>
</div>
<Dialog {model} />
<p class="toast" role="status" hidden={!model.notice}>
  {model.notice}
</p>

<style lang="postcss">
  @reference "../style.css";

  .layout {
    @apply grid h-dvh;
    grid-template-columns: 13rem minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .layout[data-view="run"] {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
  .layout[data-view="run"] :global(.sidebar),
  .layout[data-view="run"] footer {
    display: none;
  }
  main {
    @apply flex flex-col min-h-0 w-full;
    gap: 0.65rem;
    max-width: 108rem;
    margin: 0 auto;
    padding: 1rem clamp(0.65rem, 1.7vw, 1.5rem) 0.6rem;
  }
  main > :global(.workspace) {
    @apply flex min-h-0 flex-1 flex-col gap-3;
  }
  .workspace-nav {
    @apply flex flex-wrap;
    gap: 0.35rem;
    border-bottom: 1px solid var(--line);
    padding-bottom: 0.55rem;
  }
  .workspace-nav :global(a[aria-current="page"]) {
    border-color: var(--coral);
    background: #402d3b;
    color: var(--coral);
  }
  .toast {
    @apply fixed text-foreground;
    z-index: 2;
    right: 1.2rem;
    bottom: 1.2rem;
    max-width: min(29rem, calc(100% - 2.4rem));
    padding: 0.65rem 0.9rem;
    border: 1px solid #90666c;
    border-radius: 0.6rem;
    background: #392932;
    box-shadow: 0 6px 24px #0007;
  }

  @media (max-width: 1000px) {
    .layout {
      grid-template-columns: 11rem minmax(0, 1fr);
    }
  }

  @media (max-width: 640px) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    main {
      gap: 0.3rem;
      padding: 0.45rem 0.55rem;
    }
    main > :global(.workspace) {
      @apply gap-2;
    }
  }
</style>
