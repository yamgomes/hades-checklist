<script lang="ts">
  import { t } from "../../i18n";
  import type { Snippet } from "svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import { focus } from "../../checklist.svelte";
  import Icon from "../Icon.svelte";

  let {
    title,
    children,
    initialFocus = "dialog-title",
    returnFocus,
    dismissOutside = false,
    class: className = "",
    headerClass = "mb-3",
    bodyClass = "",
  }: {
    title: string;
    children: Snippet;
    initialFocus?: string;
    returnFocus?: string;
    dismissOutside?: boolean;
    class?: string;
    headerClass?: string;
    bodyClass?: string;
  } = $props();
</script>

<Dialog.Content
  class={[
    "block w-[min(37rem,calc(100%-2rem))] max-w-none sm:max-w-none max-h-[calc(100dvh-2rem)] overflow-auto data-closed:hidden",
    className,
  ]}
  overlayClass="bg-dialog-overlay"
  showCloseButton={false}
  onInteractOutside={(event) => {
    if (!dismissOutside) event.preventDefault();
  }}
  onOpenAutoFocus={(event) => {
    event.preventDefault();
    void focus(initialFocus, true);
  }}
  onCloseAutoFocus={(event) => {
    if (returnFocus) {
      event.preventDefault();
      void focus(returnFocus);
    }
  }}
>
  <Dialog.Header
    class={[
      "flex-row items-center justify-between gap-3 border-b border-border pb-2 text-left",
      headerClass,
    ]}
  >
    <Dialog.Title id="dialog-title" tabindex={-1}>
      {#snippet child({ props })}
        <h2 {...props} class="font-bold text-gold">{title}</h2>
      {/snippet}
    </Dialog.Title>
    <Dialog.Close>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="outline"
          size="icon"
          aria-label={t("common.close")}><Icon name="X" /></Button
        >
      {/snippet}
    </Dialog.Close>
  </Dialog.Header>
  <div class={["[&>p+p]:mt-2.5", bodyClass]}>
    {@render children()}
  </div>
</Dialog.Content>
