<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { NativeSelect } from "$lib/components/ui/native-select/index.js";
  import { onDestroy } from "svelte";
  import { Checklist } from "./checklist.svelte";
  import Catalog from "./components/Catalog.svelte";
  import Dialog from "./components/Dialog.svelte";
  import Icon from "./components/Icon.svelte";
  import Run from "./components/Run.svelte";
  import Sidebar from "./components/Sidebar.svelte";
  import { getLanguage, languageOptions, setLanguage, t } from "./i18n";
  import { routes } from "./navigation";
  import { applyTheme, readTheme, storeTheme, themeOptions } from "./theme";

  const model = new Checklist();
  let theme = $state(readTheme());
  model.onHashChange(false);
  onDestroy(() => model.dispose());

  $effect(() => {
    if (theme !== "system") {
      applyTheme(theme === "dark");
      return;
    }

    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyTheme(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  });

  function selectTheme(value: string) {
    const selected = themeOptions.find((option) => option === value);
    if (!selected) return;
    theme = selected;
    storeTheme(selected);
  }

  $effect(() => {
    document.documentElement.lang = getLanguage();
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t("app.description"));
  });
</script>

<svelte:head>
  <title>{t("app.title")}</title>
</svelte:head>

<svelte:window onhashchange={() => model.onHashChange(true)} />

<div
  class="grid h-dvh grid-cols-[13rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] [@media(max-width:1000px)]:grid-cols-[11rem_minmax(0,1fr)] [@media(max-width:640px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:640px)]:grid-rows-[auto_minmax(0,1fr)] data-[view=run]:grid-cols-[minmax(0,1fr)] data-[view=run]:grid-rows-[minmax(0,1fr)] [&[data-view=run]>aside]:hidden [&[data-view=run]_footer]:hidden"
  data-view={model.inRun ? "run" : "catalog"}
>
  <Sidebar {model} />
  <main
    class="mx-auto flex min-h-0 w-full max-w-432 flex-col gap-3 px-[clamp(.65rem,1.7vw,1.5rem)] pt-4 pb-2 [&>.workspace]:flex [&>.workspace]:min-h-0 [&>.workspace]:flex-1 [&>.workspace]:flex-col [&>.workspace]:gap-3 [@media(max-width:640px)]:gap-1 [@media(max-width:640px)]:px-2 [@media(max-width:640px)]:py-2 [@media(max-width:640px)]:[&>.workspace]:gap-2"
  >
    <nav
      class="flex flex-wrap gap-1 border-b border-brand-line pb-2"
      aria-label={t("app.areasOfTheCodex")}
    >
      <Button
        variant="outline"
        class="font-heading aria-[current=page]:border-brand-line aria-[current=page]:bg-accent aria-[current=page]:text-gold"
        id="back-home"
        href={routes.catalog}
        aria-current={model.inRun ? undefined : "page"}
        ><Icon name="BookOpen" />{t("app.codex")}</Button
      >
      <Button
        variant="outline"
        class="font-heading aria-[current=page]:border-brand-line aria-[current=page]:bg-accent aria-[current=page]:text-gold"
        id="open-run"
        href={routes.run}
        aria-current={model.inRun ? "page" : undefined}
      >
        <Icon name="Route" />{t("app.currentRun")}
        <span
          class="rounded-sm bg-counter px-2 font-sans tabular-nums text-foreground"
          aria-label={t("app.activeRewards")}>{model.progress.run.length}</span
        >
      </Button>
      <div class="ml-auto flex flex-wrap items-center gap-1">
        <Button
          variant="outline"
          type="button"
          id="open-unlock-history"
          aria-haspopup="dialog"
          onclick={() => {
            model.dialog = { kind: "history" };
          }}><Icon name="History" />{t("unlockHistory.open")}</Button
        >
        <Button
          variant="outline"
          type="button"
          id="open-backup"
          aria-haspopup="dialog"
          onclick={() => {
            model.dialog = { kind: "backup" };
          }}>{t("backup.open")}</Button
        >
        <div class="flex min-w-0 items-center gap-1">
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
          <div class="relative">
            <NativeSelect
              class="[&_select]:pl-8"
              aria-label={t("app.theme")}
              value={theme}
              onchange={(event) => selectTheme(event.currentTarget.value)}
            >
              {#each themeOptions as option (option)}
                <option value={option}>{t(`theme.${option}`)}</option>
              {/each}
            </NativeSelect>
            <Icon
              name="SunMoon"
              class="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>
        </div>
      </div>
    </nav>
    <Catalog {model} />
    <Run {model} />
    <footer class="text-xs text-muted-foreground">
      {t("app.catalogNote")}
      <a
        class="text-primary underline underline-offset-[.2em]"
        href="https://hades.wiki.gg/wiki/Hades:Boon_list"
        target="_blank"
        rel="noreferrer">{t("app.boonReference")}</a
      >
      -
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
<p
  class="fixed right-5 bottom-5 z-2 max-w-[min(29rem,calc(100%-2.4rem))] rounded-lg border border-notice-line bg-notice px-4 py-3 text-foreground shadow-[0_6px_24px_#0007]"
  role="status"
  hidden={!model.notice}
>
  {model.notice}
</p>
