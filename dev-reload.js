const events = new EventSource("/__dev/events");
let serverId;

events.addEventListener("ready", ({ data }) => {
  if (serverId && serverId !== data) location.reload();
  serverId = data;
});

events.addEventListener("reload", () => location.reload());

events.addEventListener("css", ({ data }) => {
  const stylesheet = document.querySelector('link[rel="stylesheet"]');
  if (!stylesheet) {
    location.reload();
    return;
  }

  const url = new URL(stylesheet.href);
  url.searchParams.set("dev", data);
  stylesheet.href = url.href;
});
