import { boons, conditions, gods, hammerUpgrades, keepsakeGods, setupOptions, weapons } from "./data.js";
import { blocked, byId, comparePurgePriority, goldLaurelTarget, groupPicksByPriority, nameOf, rankPurges, recommendHammerSetup, recommendSetup, targetChance, unmet, withBoon } from "./planner.js";
import { runPlanningTask } from "./planner-tasks.js";

const storageKey = "hades-checklist-v1";
const backupFormat = "hades-checklist";
const backupVersion = 1;
const defaults = { god: "Zeus", collected: [], run: [], spentKeepsakes: [], shop: null, sortOffers: false, aspect: "Other_Aspect",
  cast: "Infernal_Soul", presence: "Shadow_Presence", keepsake: "", weapon: "", hammerEncounter: false, catalogGod: "",
  godsLegacy: "0", darkForesight: "0", approvalProcess: "0" };
const types = { normal: "Comum", legendary: "Lendária", duo: "Dupla", hammer: "Martelo" };
const slots = { Attack: "Ataque", Special: "Especial", Cast: "Arremesso",
  Dash: "Esquiva", Call: "Chamado" };
const shopDoor = "Charon";
const randomOffer = "Random";
const hammer = "Hammer";
const hammerLabel = "Daedalus Hammer";
const reward = id => id === hammer ? [hammerLabel, "Hammer", "#f2ca8c"] : gods[id];
const shopGods = Object.keys(gods).filter(god => god !== "Chaos");
const shopOffers = [...shopGods, hammer, randomOffer];
const weaponIds = Object.keys(weapons);
const allAspects = [...new Set(Object.values(weapons).flatMap(({ aspects }) => aspects))];
const equipmentName = id => weapons[id]?.name ?? conditions[id] ?? "Outra ou nenhuma";
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

function renderIcon(name, className = "") {
  return `<svg class="icon ${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
}
const weaponOptions = ["", ...weaponIds];
const settings = [
  {
    heading: "Mirror of Night",
    place: "No quarto de Zagreus",
    instructions: "Selecione aqui o talento que aparece em cada linha do Espelho. Para trocar de lado no jogo, use o botão à esquerda da linha após desbloquear os talentos alternativos com Nyx.",
    fields: [
      {
        key: "presence",
        label: "1ª linha do Espelho",
        options: setupOptions.presence,
        help: "Shadow Presence aumenta o dano pelas costas. Fiery Presence aumenta o dano contra inimigos que ainda estão com a vida cheia."
      },
      {
        key: "cast",
        label: "6ª linha do Espelho · Cast",
        options: setupOptions.cast,
        help: "Infernal Soul aumenta a quantidade de Bloodstones. Com Stygian Soul, a munição do Cast se regenera com o tempo."
      }
    ]
  },
  {
    heading: "Courtyard",
    place: "No pátio de treino, onde fica Skelly",
    fields: [
      {
        key: "weapon",
        label: "Arma equipada",
        options: weaponOptions,
        help: "Selecione a arma para ver as melhorias do Daedalus Hammer disponíveis para ela."
      },
      {
        key: "aspect",
        label: "Weapon Aspect",
        options: ["Other_Aspect", ...allAspects],
        help: "Interaja de novo com a arma equipada para ver seus aspectos. Beowulf é do escudo e Hera é do arco."
      },
      {
        key: "keepsake",
        label: "Keepsake",
        options: setupOptions.keepsake,
        help: "Confira a lembrança equipada no mostruário do pátio. Se ela não estiver nesta lista, selecione Outra ou nenhuma."
      }
    ]
  }
];
const ranks = max => Array.from({ length: max + 1 }, (_, rank) => String(rank));
const probabilityFields = [
  { key: "godsLegacy", label: "Gods’ Legacy", options: ranks(10),
    help: "Cada nível soma 1 ponto percentual à rolagem de Lendárias e Duplas elegíveis." },
  { key: "darkForesight", label: "Dark Foresight", options: ranks(10),
    help: "Cada nível soma 2 pontos percentuais ao alvo de recompensas de louro dourado." },
  { key: "approvalProcess", label: "Approval Process", options: ranks(2),
    help: "Cada nível bloqueia uma das três opções sorteadas." }
];
const settingsGroups = [...settings, { heading: "Probabilidades", place: "Espelho da Noite e Pacto de Punição", fields: probabilityFields }];
const settingFields = settings.flatMap(group => group.fields);
const savedSettings = settingsGroups.flatMap(group => group.fields);
const $ = id => document.getElementById(id);
const dialog = $("dialog");
let storageAvailable = true;
let state = load();
let offered = [];
let draftOffers = new Set();
let comparingEncounter = false;
const doorChoices = new Set();
let previousAttempt;
let dialogMode = "";
let toastTimer;
let pendingBackup;
const planningPanels = new Map();
const planningRequests = new Map();
let planningWorker;
let planningRequestId = 0;

function load() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(storageKey)) ?? {});
  } catch {
    return normalizeState({});
  }
}

function normalizeState(saved) {
  const clean = { ...defaults, ...saved };
  clean.god = Object.hasOwn(gods, clean.god) ? clean.god : defaults.god;
  clean.sortOffers = saved.sortOffers === true;
  clean.hammerEncounter = saved.hammerEncounter === true;
  clean.catalogGod = saved.catalogGod === hammer || Object.hasOwn(gods, saved.catalogGod)
    ? saved.catalogGod : clean.hammerEncounter ? hammer : clean.god;
  clean.weapon = weaponIds.includes(clean.weapon) ? clean.weapon : "";
  if (!clean.weapon && clean.aspect !== "Zagreus") {
    clean.weapon = weaponIds.find(id => weapons[id].aspects.includes(clean.aspect)) ?? "";
  }
  for (const key of ["collected", "run"]) {
    clean[key] = Array.isArray(clean[key])
      ? [...new Set(clean[key].filter(id => Object.hasOwn(byId, id)))] : [];
  }
  clean.spentKeepsakes = Array.isArray(clean.spentKeepsakes)
    ? [...new Set(clean.spentKeepsakes.filter(id => Object.hasOwn(keepsakeGods, id)))] : [];
  if (Array.isArray(clean.shop?.stock)) {
    const stock = [...new Set(clean.shop.stock.filter(id => shopOffers.includes(id)))];
    clean.shop = {
      stock,
      pending: stock.includes(clean.shop.pending) ? clean.shop.pending : "",
      revealed: shopGods.includes(clean.shop.revealed) ? clean.shop.revealed : ""
    };
  } else clean.shop = null;
  for (const { key, options } of savedSettings) {
    if (!options.includes(clean[key])) clean[key] = defaults[key];
  }
  if (clean.weapon && !weapons[clean.weapon].aspects.includes(clean.aspect)) clean.aspect = "Other_Aspect";
  return clean;
}

function save({ keepResetNotice = false } = {}) {
  if (!keepResetNotice) {
    previousAttempt = undefined;
    $("reset-run").hidden = true;
  }
  persist(state);
}

function persist(progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return storageAvailable;
}

function showBackupError(message) {
  $("backup-error").textContent = message;
  $("backup-error").hidden = !message;
}

function closeBackupPreview() {
  pendingBackup = undefined;
  $("backup-preview").hidden = true;
}

function exportProgress() {
  const json = JSON.stringify({ format: backupFormat, version: backupVersion, state }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "hades-checklist-progresso.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseBackup(json) {
  const backup = JSON.parse(json);
  if (backup?.format !== backupFormat || backup.version !== backupVersion) throw new Error("Formato inválido");
  const progress = backup.state;
  const validIds = (ids, index) => Array.isArray(ids) && ids.every(id => typeof id === "string" && Object.hasOwn(index, id));
  if (!validIds(progress?.collected, byId) || !validIds(progress.run, byId) ||
    !validIds(progress.spentKeepsakes, keepsakeGods)) throw new Error("Progresso inválido");
  return normalizeState(Object.fromEntries(Object.keys(defaults).map(key => [key, progress[key] ?? defaults[key]])));
}

async function previewBackup(event) {
  const input = event.target;
  const [file] = input.files;
  input.value = "";
  if (!file) return;
  closeBackupPreview();
  showBackupError("");
  $("choose-backup").disabled = true;
  try {
    pendingBackup = parseBackup(await file.text());
    $("backup-summary").textContent = `O arquivo contém ${pendingBackup.collected.length} itens coletados e ${pendingBackup.run.length} recompensas ativas. Substituir o progresso neste dispositivo?`;
    $("backup-preview").hidden = false;
  } catch {
    showBackupError("Não foi possível ler este backup. Selecione um JSON exportado pelo app.");
  } finally {
    $("choose-backup").disabled = false;
    (pendingBackup ? $("confirm-backup") : $("choose-backup")).focus();
  }
}

function importProgress() {
  if (!pendingBackup) return;
  if (!persist(pendingBackup)) {
    showBackupError("Não foi possível gravar o backup. O progresso atual foi preservado.");
    return;
  }
  state = pendingBackup;
  closeBackupPreview();
  showBackupError("");
  previousAttempt = undefined;
  $("reset-run").hidden = true;
  offered = [];
  draftOffers.clear();
  comparingEncounter = false;
  clearDoors();
  $("purge-options-list").replaceChildren();
  $("purge-options").open = false;
  $("run-search").value = "";
  update();
  $("choose-backup").focus();
  notify("Progresso importado.");
}

function runSetup() {
  return settingFields.map(({ key }) => state[key]).filter(Boolean);
}

function held() {
  return new Set([...state.run, ...runSetup()]);
}

function planningInputs() {
  return [state.run, state.collected, runSetup(), state.godsLegacy, state.darkForesight, state.approvalProcess];
}

function offerModifiers() {
  return { godsLegacy: Number(state.godsLegacy), approvalProcess: Number(state.approvalProcess) };
}

function runAfterPaint(task, options) {
  return new Promise((resolve, reject) => {
    requestAnimationFrame(() => setTimeout(() => {
      try { resolve(runPlanningTask(task, options)); }
      catch (error) { reject(error); }
    }, 0));
  });
}

function stopPlanningWorker() {
  planningWorker.terminate();
  planningWorker = null;
  for (const { task, options, resolve, reject } of planningRequests.values()) {
    runAfterPaint(task, options).then(resolve, reject);
  }
  planningRequests.clear();
}

function calculateInBackground(task, options) {
  if (planningWorker === undefined) {
    try {
      planningWorker = new Worker(new URL("./planner-worker.js", import.meta.url), { type: "module" });
      planningWorker.addEventListener("message", ({ data: { id, result, error } }) => {
        const request = planningRequests.get(id);
        planningRequests.delete(id);
        if (error) request?.reject(new Error(error));
        else request?.resolve(result);
      });
      planningWorker.addEventListener("error", event => {
        event.preventDefault();
        if (planningWorker) stopPlanningWorker();
      });
    } catch {
      planningWorker = null;
    }
  }
  if (!planningWorker) return runAfterPaint(task, options);
  return new Promise((resolve, reject) => {
    const id = ++planningRequestId;
    planningRequests.set(id, { task, options, resolve, reject });
    try { planningWorker.postMessage({ id, task, options }); }
    catch { stopPlanningWorker(); }
  });
}

async function renderPlanning(panel, inputs, task, options, render) {
  const job = { inputs };
  planningPanels.set(panel, job);
  const list = $(panel);
  if (task) {
    list.setAttribute("aria-busy", "true");
    list.innerHTML = '<p class="muted">Calculando sugestões…</p>';
  }
  try {
    const result = task ? await calculateInBackground(task, {
      weapon: state.weapon, aspect: state.aspect, held: held(), collected: new Set(state.collected),
      modifiers: offerModifiers(), ...options
    }) : [];
    if (planningPanels.get(panel) !== job) return;
    render(result);
  } catch (error) {
    if (planningPanels.get(panel) !== job) return;
    planningPanels.delete(panel);
    list.innerHTML = '<p class="empty" role="status">Não foi possível calcular as sugestões.</p>';
    console.error(error);
  }
  list.removeAttribute("aria-busy");
}

function inShop() {
  return location.hash === "#tentativa" && state.shop !== null;
}

function encounterGod() {
  if (!inShop()) return state.hammerEncounter ? hammer : state.god;
  return state.shop.pending === randomOffer ? state.shop.revealed : state.shop.pending;
}

function notify(message) {
  $("feedback").hidden = false;
  $("feedback").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("feedback").hidden = true; }, 4100);
}

function onRun(id) {
  return state.run.includes(id);
}

function isCollected(id) {
  return state.collected.includes(id);
}

function godNames(boon) {
  return boon.type === "hammer" ? weapons[boon.weapon].name : boon.gods.map(god => gods[god][0]).join(" · ");
}

function matches(boon, query) {
  return `${boon.name} ${godNames(boon)}`.normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .replaceAll("’", "'").toLowerCase()
    .includes(query.normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("’", "'").trim().toLowerCase());
}

function badge(boon) {
  return `<span class="badge ${boon.type}">${types[boon.type]}</span>`;
}

function renderEquipment() {
  const options = ["Other_Aspect", ...(weapons[state.weapon]?.aspects ?? [])];
  for (const id of ["setting-aspect", "hammer-aspect"]) {
    const select = $(id);
    if (select.dataset.weapon !== state.weapon) {
      select.innerHTML = options.map(key => `<option value="${key}">${equipmentName(key)}</option>`).join("");
      select.dataset.weapon = state.weapon;
    }
    select.value = state.aspect;
  }
  $("hammer-weapon").value = state.weapon;
}

function updateEquipment(weapon, aspect) {
  if (weapon !== state.weapon) {
    state.run = state.run.filter(id => byId[id].type !== "hammer" || byId[id].weapon === weapon);
    offered = [];
  }
  state.weapon = weapon;
  state.aspect = aspect;
}

function update() {
  const total = boons.length;
  const done = boons.filter(boon => isCollected(boon.id)).length;
  $("progress-count").innerHTML = `<strong>${done}</strong> <span>/ ${total}</span> <span class="percent">${Math.round(done / total * 100)}%</span>`;
  $("progress").max = total;
  $("progress").value = done;
  $("storage").textContent = storageAvailable ? "Progresso salvo no navegador" : "Armazenamento indisponível nesta sessão";
  $("run-count").textContent = state.run.length;
  for (const button of $("gods").children) {
    const god = button.dataset.god;
    const list = god === hammer ? hammerUpgrades : boons.filter(boon => boon.gods.includes(god));
    button.querySelector(".god-count").textContent = `${list.filter(boon => isCollected(boon.id)).length}/${list.length}`;
  }
  renderCatalog();
  renderEquipment();
  for (const { key } of savedSettings) $(`setting-${key}`).value = state[key];
  renderRunPane();
}

function summarizeBoons(items) {
  const visible = items.slice().sort((a, b) => Number(a.type === "normal") - Number(b.type === "normal"))
    .slice(0, 3).map(boon => boon.name);
  const remaining = items.length - visible.length;
  return `${visible.join(", ")}${remaining ? ` e mais ${remaining}` : ""}`;
}

function reason(label, items) {
  return items.length ? `<li><strong>${label}</strong> ${summarizeBoons(items)}</li>` : "";
}

function offerStats({ fresh, eligible, chance, coreChance, specialChance, options }, showCore = coreChance > 0) {
  return `<strong>${percent.format(chance)}</strong> de ao menos uma inédita disponível em ${options} ${options === 1 ? "opção" : "opções"}
    <span class="forecast-pool">· ${fresh}/${eligible} no grupo sem trocas</span>${
      showCore ? ` <span class="forecast-core">· <strong>${percent.format(coreChance)}</strong> de core inédita</span>` : ""}${
      specialChance ? ` <span class="forecast-core">· <strong>${percent.format(specialChance)}</strong> de Lendária/Dupla inédita</span>` : ""}`;
}

function renderPickForecast(before, after, target) {
  const changed = [...new Set([...before.targets, ...after.targets].map(({ boon }) => boon))].filter(boon =>
    boon.slot && boon.id !== target && percent.format(targetChance(before, boon.id)) !== percent.format(targetChance(after, boon.id)));
  return `<div class="pick-forecast">
      <p><span class="muted">Se pegar esta</span> ${offerStats(after, before.coreChance > 0 || after.coreChance > 0)}</p>
      ${target ? `<p>${nameOf(target)} · ${percent.format(targetChance(before, target))} → <strong>${percent.format(targetChance(after, target))}</strong></p>` : ""}
      ${changed.length ? `<details class="forecast-targets">
        <summary>Chances por bênção core</summary>
        <ul>${changed.map(boon => `<li>${boon.name} · ${percent.format(targetChance(before, boon.id))} → <strong>${percent.format(targetChance(after, boon.id))}</strong></li>`).join("")}</ul>
      </details>` : ""}
    </div>`;
}

function renderRank() {
  const god = encounterGod();
  $("encounter").hidden = !god;
  if (!god) return;
  const isHammer = god === hammer;
  const forecastGod = isHammer ? undefined : $("forecast-god").value || god;
  const modifiers = { ...offerModifiers(), trial: $("forecast-type").value === "trial", rarityBonus: Number($("forecast-bonus").value) };
  const targetSelect = $("forecast-target");
  const selected = targetSelect.value;
  const targetOptions = boons.filter(boon => boon.gods.includes(forecastGod) && !isCollected(boon.id))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  const target = targetOptions.some(boon => boon.id === selected) ? selected : "";
  const fromShop = inShop();
  const inputs = JSON.stringify([god, fromShop, forecastGod, offered, target, modifiers, ...planningInputs()]);
  if (inputs === planningPanels.get("recommendations")?.inputs) return;
  targetSelect.innerHTML = '<option value="">Qualquer inédita</option>' +
    targetOptions.map(boon => `<option value="${boon.id}">${boon.name}</option>`).join("");
  targetSelect.value = target;
  const [godName, icon, accent] = reward(god);
  $("encounter-heading").textContent = godName;
  $("encounter-icon").innerHTML = renderIcon(icon);
  $("encounter-icon").style.setProperty("--god", accent);
  $("encounter-context").textContent = fromShop ? "Recompensa comprada" : "Encontro atual";
  $("hammer-setup").hidden = !isHammer;
  $("open-offers").hidden = isHammer && !state.weapon;
  $("offer-forecast").hidden = isHammer;
  $("forecast-summary").textContent = "";
  $("clear-offers").hidden = !offered.length;
  $("rank-heading").textContent = "Lista de prioridade";
  $("rank-hint").textContent = isHammer
    ? state.weapon ? "Priorize melhorias faltantes que preservam outras opções para esta tentativa."
      : "Selecione sua arma para consultar as melhorias do martelo."
    : offered.length
    ? "Compare o avanço na coleção, os pré-requisitos e o efeito de cada escolha nos espaços ocupados."
    : "Informe as opções do jogo para restringir a comparação.";
  if (isHammer && !state.weapon) {
    planningPanels.delete("recommendations");
    $("recommendations").replaceChildren();
    $("recommendations").removeAttribute("aria-busy");
    return;
  }
  renderPlanning("recommendations", inputs, "encounter", { god, forecastGod, offered, modifiers, target }, result =>
    showRankResults(result, isHammer, target));
}

function showRankResults({ ranked, forecast }, isHammer, target) {
  if (forecast) $("forecast-summary").innerHTML = `<span class="muted">Estimativa atual</span> ${offerStats(forecast)}${
    target ? `<br>${nameOf(target)} · <strong>${percent.format(targetChance(forecast, target))}</strong>` : ""}`;
  const groups = groupPicksByPriority(ranked);
  const first = ranked[0];
  const highlightLeading = first && (isHammer
    ? first.fresh || ranked.some(pick => pick.loses.length > first.loses.length)
    : first.score > 0);
  $("recommendations").innerHTML = groups.map((group, index) => `
    <section class="priority-group ${index === 0 && highlightLeading ? "leading" : ""}" aria-labelledby="priority-heading-${index + 1}">
      <header class="priority-group-heading">
        <h4 id="priority-heading-${index + 1}">Prioridade ${index + 1}</h4>
        ${group.length > 1 ? `<span class="muted">${group.length} opções empatadas</span>` : ""}
      </header>
      <div class="priority-entries">${group.map(pick => renderPick(pick, isHammer, forecast, target)).join("")}</div>
    </section>`).join("") ||
    '<p class="empty">Nenhuma sugestão com a configuração registrada. Você pode informar as opções que aparecem no jogo.</p>';
}

function renderPick({ boon, fresh, unlocks = [], advances = [], loses, delays = [], blockedPaths = [], replaces, needsSwap = [], nextOffer }, isHammer, forecast, target) {
  const blocked = [...loses, ...blockedPaths];
  const blockerLabel = isHammer
    ? `Bloqueia ${blocked.length} ${blocked.length === 1 ? "melhoria" : "melhorias"}`
    : `Bloqueia ${blocked.length} ${blocked.length === 1 ? "bênção" : "bênçãos"} agora`;
  const reasons = reason("Libera", unlocks) +
    reason("Aproxima", advances.filter(target => !needsSwap.includes(target))) +
    reason(blockerLabel, blocked) +
    reason(`Atrasa ${delays.length} ${delays.length === 1 ? "bênção" : "bênçãos"}`, delays) +
    reason("Pode exigir troca para buscar", needsSwap);
  return `<article class="pick">
    <div class="pick-copy">
      <div class="pick-top">
        <h5><button class="title-button" type="button" data-detail="${boon.id}">${boon.name}</button></h5>
        ${badge(boon)}
        <span class="fresh ${fresh ? "is-new" : ""}">${fresh ? "Falta na coleção" : onRun(boon.id) ? "Já está na tentativa" : "Já coletada"}</span>
      </div>
      ${replaces ? `<p class="slot-impact">${renderIcon("Repeat2")} Substituiria “${replaces.name}” em ${boon.slot}.</p>`
        : needsSwap.length ? `<p class="slot-impact"><strong>Ocupa ${boon.slot}</strong></p>` : ""}
      ${reasons ? `<ul class="reasons">${reasons}</ul>`
        : fresh ? "" : '<p class="fresh">Sem avanço na checklist com as recompensas ativas.</p>'}
      ${nextOffer ? renderPickForecast(forecast, nextOffer, target) : ""}
    </div>
    <button class="button pick-button" type="button" data-pick="${boon.id}">${onRun(boon.id) ? "Confirmar escolha" : "Peguei esta"}</button>
  </article>`;
}

function renderCatalog() {
  const god = state.catalogGod;
  for (const button of $("gods").children) button.setAttribute("aria-pressed", String(button.dataset.god === god));
  const isHammer = god === hammer;
  const all = $("all-gods").checked;
  const category = isHammer ? "" : $("category").value;
  const weapon = $("catalog-weapon").value;
  const status = $("status").value;
  const query = $("search").value;
  $("search").setAttribute("aria-label", isHammer ? "Buscar melhoria do martelo" : "Buscar bênção");
  $("search").placeholder = isHammer ? "Buscar melhoria pelo nome" : "Buscar bênção pelo nome";
  $("god-filter").hidden = isHammer;
  $("category").hidden = isHammer;
  $("catalog-weapon").hidden = !isHammer;
  const scoped = (isHammer ? hammerUpgrades : boons).filter(boon =>
    (isHammer ? !weapon || boon.weapon === weapon : all || boon.gods.includes(god)) &&
    (!category || boon.type === category));
  const list = scoped.filter(boon => (!status || (status === "done") === isCollected(boon.id)) && matches(boon, query));
  const progressList = isHammer ? scoped : list;
  const count = progressList.filter(boon => isCollected(boon.id)).length;
  const scope = isHammer ? weapon ? weapons[weapon].name : "Todas as armas" : all ? "Todas as divindades" : gods[god][0];
  $("catalog-count").textContent = `${scope} · ${count} de ${progressList.length} coletadas`;
  if (isHammer && list.length) {
    $("catalog-list").innerHTML = weaponIds.map(id => {
      const visible = list.filter(upgrade => upgrade.weapon === id);
      if (!visible.length) return "";
      const group = hammerUpgrades.filter(upgrade => upgrade.weapon === id);
      const done = group.filter(upgrade => isCollected(upgrade.id)).length;
      return `<section class="weapon-checklist" aria-labelledby="weapon-${id}">
        <div class="weapon-checklist-heading">
          <h3 id="weapon-${id}">${weapons[id].name}</h3>
          <span class="muted">${done}/${group.length} coletadas</span>
        </div>
        <div>${visible.map(catalogRow).join("")}</div>
      </section>`;
    }).join("");
  } else {
    const item = isHammer ? "melhoria" : "bênção";
    $("catalog-list").innerHTML = list.map(catalogRow).join("") ||
      `<p class="empty">Nenhuma ${item} corresponde a esses filtros.</p>`;
  }
}

function catalogRow(boon) {
  return `
    <div class="boon-row ${isCollected(boon.id) ? "collected" : ""}">
      <label class="check-control boon-label"><input type="checkbox" data-collected="${boon.id}" ${isCollected(boon.id) ? "checked" : ""}>
        <span><strong>${boon.name}</strong><small>${godNames(boon)}${boon.slot ? ` · ${slots[boon.slot]}` : ""}</small></span>
      </label>
      ${badge(boon)}
      <button type="button" class="text-button detail-button" data-detail="${boon.id}" aria-label="Detalhes de ${boon.name}">Detalhes</button>
    </div>`;
}

function openDialog(mode, title, content) {
  dialogMode = mode;
  dialog.classList.toggle("offers-dialog", mode === "offers");
  $("dialog-title").textContent = title;
  $("dialog-content").innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function showDetails(boon) {
  const current = held();
  const conflicts = blocked(boon, current);
  const groups = unmet(boon, current);
  const relevantIds = [...boon.requires.flatMap(group => group.choices), ...(boon.blocks ?? [])];
  const locations = settings.map(group => ({
    ...group,
    fields: group.fields.filter(field => field.options.some(id => relevantIds.includes(id)))
  })).filter(group => group.fields.length);
  openDialog("detail", boon.name, `
    <p class="detail-meta">${godNames(boon)} ${badge(boon)}</p>
    <h3>Pré-requisitos</h3>
    ${groups.length ? `<ul class="requirements">${groups.map(group => `<li>
      <strong>${group.missing ? `Falta escolher ${group.missing}` : "Cumprido"} · ${group.count} ${group.choices.length === 1 ? "requisito" : "entre as opções"}</strong>
      <div>${group.choices.map(id => `<span class="requirement ${current.has(id) ? "met" : ""}">${nameOf(id)}${current.has(id) ? renderIcon("Check") : ""}</span>`).join("")}</div>
    </li>`).join("")}</ul>` : '<p class="muted">Sem pré-requisitos de bênçãos ou talentos.</p>'}
    ${conflicts.length ? `<p class="conflicts">Incompatível com ${conflicts.map(nameOf).join(", ")}.</p>` : ""}
    ${boon.type === "hammer" && boon.blocks.length ? `<p class="muted">Não combina com ${boon.blocks.map(nameOf).join(", ")}.</p>` : ""}
    ${boon.note ? `<p class="muted">${boon.note}</p>` : ""}
    ${locations.map(group => `<p class="location-note"><strong>${group.heading}</strong> · ${group.place} · ${group.fields.map(field => field.label).join(" e ")}</p>`).join("")}
    ${$("run-view").hidden ? "" : `<div class="dialog-actions">
      <button class="button" type="button" data-run-toggle="${boon.id}">${onRun(boon.id) ? "Retirar da tentativa" : "Marcar na tentativa"}</button>
    </div>`}`);
}

function showOffers() {
  const id = encounterGod();
  const isHammer = id === hammer;
  draftOffers = new Set(offered);
  openDialog("offers", isHammer ? `Opções do ${hammerLabel}` : `Opções de ${gods[id][0]}`, `
    <p class="muted">Marque ${isHammer ? "as melhorias" : "as bênçãos"} oferecidas no jogo para comparar só essas opções.</p>
    <div class="offer-controls">
      <input type="search" id="offer-search" aria-label="Buscar nas opções" placeholder="Buscar pelo nome">
      <button type="button" class="button" id="sort-offers" aria-pressed="${state.sortOffers}">Ordem alfabética</button>
    </div>
    <div class="option-list" id="offer-list"></div>
    <div class="dialog-actions">
      <button type="button" class="button" id="uncheck-offers">Desmarcar todas</button>
      <button type="button" class="button primary" id="apply-offers">Comparar opções</button>
    </div>`);
  renderOfferList();
  $("offer-search").focus();
}

function renderOfferList() {
  const id = encounterGod();
  const visible = (id === hammer ? hammerUpgrades : boons).filter(boon =>
    (id === hammer ? boon.weapon === state.weapon : boon.gods.includes(id)) && matches(boon, $("offer-search").value));
  if (state.sortOffers) visible.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  $("offer-list").innerHTML = visible.map(boon => `
    <label class="option check-control"><input type="checkbox" data-offer="${boon.id}" ${draftOffers.has(boon.id) ? "checked" : ""}>
      <span>${boon.name}</span>${badge(boon)}</label>`).join("") || '<p class="empty">Nenhum resultado.</p>';
  showDraftCount();
}

function showDraftCount() {
  $("apply-offers").textContent = draftOffers.size ? `Comparar ${draftOffers.size} ${draftOffers.size === 1 ? "opção" : "opções"}` : "Usar sugestões";
  $("uncheck-offers").disabled = !draftOffers.size;
}

function showView(focusId) {
  const inRun = location.hash === "#tentativa";
  $("home-view").hidden = inRun;
  $("run-view").hidden = !inRun;
  document.querySelector(".layout").dataset.view = inRun ? "run" : "catalog";
  $(inRun ? "open-run" : "back-home").setAttribute("aria-current", "page");
  $(inRun ? "back-home" : "open-run").removeAttribute("aria-current");
  if (location.hash === "#martelo") selectCatalogGod(hammer);
  if (location.hash === "#bencaos" && state.catalogGod === hammer) selectCatalogGod(state.god);
  if (focusId === "setting-presence") selectPane("run-build");
  else renderRunPane();
  if (focusId) $(focusId).focus({ preventScroll: focusId === "run-title" || focusId === "home-title" });
}

function renderRunPane() {
  if ($("run-view").hidden) return;
  const pane = $("run-layout").dataset.activePane;
  if (pane === "run-build") {
    renderActive();
    renderRunSearch();
  } else if (pane === "run-break") {
    renderKeepsakeSwaps();
  } else {
    const shop = inShop();
    const encounter = shop ? Boolean(encounterGod()) : comparingEncounter;
    $("door-panel").hidden = shop || encounter;
    $("shop-panel").hidden = !shop || encounter;
    $("encounter").hidden = !encounter;
    if (encounter) {
      $("back-room").textContent = shop ? "Voltar às ofertas" : "Voltar às portas";
      $("encounter-source-control").hidden = shop;
      $("encounter-source").value = encounterGod();
      renderRank();
    } else if (shop) renderShop();
    else renderDoors();
  }
}

function selectPane(id) {
  const layout = $(id).parentElement;
  layout.dataset.activePane = id;
  for (const button of layout.previousElementSibling.querySelectorAll("[data-pane]")) {
    button.setAttribute("aria-pressed", String(button.dataset.pane === id));
  }
  for (const pane of layout.children) pane.hidden = pane.id !== id;
  renderRunPane();
}

function renderDoors() {
  if (inShop()) return;
  const inputs = JSON.stringify([[...doorChoices], ...planningInputs()]);
  if (inputs === planningPanels.get("door-results")?.inputs) return;
  const choices = [...doorChoices].filter(id => id !== shopDoor);
  const shopMarked = doorChoices.has(shopDoor);
  const count = doorChoices.size;
  $("door-forecast-context").hidden = count !== 0;
  $("door-forecast-context").textContent = `Alvo de louros dourados em salas padrão · ${percent.format(goldLaurelTarget(Number(state.darkForesight)))}`;
  $("clear-doors").hidden = !count;
  $("door-status").textContent = "";
  const task = shopMarked && !choices.length ? null : "rewards";
  renderPlanning("door-results", inputs, task, { choices }, rooms => showDoorResults(rooms, shopMarked, count));
}

function showDoorResults(rooms, shopMarked, count) {
  const leader = rooms[0];
  const leaders = rooms.filter(room => room.score > 0 && room.score === leader.score && room.freshCount === leader.freshCount);
  if (leaders.length) {
    const names = new Intl.ListFormat("pt-BR").format(leaders.map(room => reward(room.god)[0]));
    $("door-status").textContent = leaders.length === 1
      ? `Priorize ${names}${shopMarked ? " entre as recompensas conhecidas" : count ? " entre as portas marcadas" : " se essa opção aparecer"}.`
      : `${names} ${leaders.length === 2 ? "são as duas melhores opções" : "empatam entre as melhores opções"}.`;
  } else {
    $("door-status").textContent = shopMarked && count === 1 ? "Entre na loja para conferir as ofertas."
      : state.collected.length === boons.length + hammerUpgrades.length ? "Sua coleção está completa."
      : "Nenhuma dessas portas avança a checklist com as bênçãos registradas.";
  }
  $("door-results").innerHTML = rooms.slice(0, count || 3).map(({ god, best: pick, freshCount, forecast }) => {
    const [name, icon, accent] = reward(god);
    const isHammer = god === hammer;
    const fresh = isHammer ? hammerAvailability(freshCount) : `Estimativa · ${offerStats(forecast)}`;
    const preferred = leaders.some(room => room.god === god);
    return `<article class="door-result ${preferred ? "best" : ""}" style="--god:${accent}">
      <div class="door-name">${renderIcon(icon, "god-icon")}
        <h3>${name}</h3>${preferred ? `<span class="priority">${renderIcon("Sparkles")} ${leaders.length === 1 ? "Melhor porta" : "Entre as melhores"}</span>` : ""}</div>
      <p class="muted">${fresh}</p>
      ${pick?.score > 0 ? `<p>Se aparecer, procure <strong>${pick.boon.name}</strong>.</p>
        <ul class="reasons">${reason("Libera", pick.unlocks)}${reason("Aproxima", pick.advances)}</ul>` : ""}
      <button class="button" type="button" data-room-god="${god}">${isHammer ? "Entrei na sala do martelo" : `Entrei na sala de ${name}`}</button>
    </article>`;
  }).join("") + (shopMarked ? `
    <article class="door-result shop-result">
      <div class="door-name">${renderIcon("Store", "god-icon")}<h3>Loja de Charon</h3></div>
      <p class="muted">As ofertas ficam visíveis depois que você entra.</p>
      <button class="button" type="button" id="enter-shop">Entrei na loja</button>
    </article>` : "");
}

function hammerAvailability(count) {
  if (!state.weapon) return "Selecione a arma para avaliar as melhorias.";
  if (!count) return "Sem melhorias faltantes compatíveis nesta tentativa.";
  return count === 1 ? "1 melhoria faltante pode aparecer" : `${count} melhorias faltantes podem aparecer`;
}

function clearDoors() {
  doorChoices.clear();
  for (const input of $("door-choices").querySelectorAll("input")) input.checked = false;
}

function renderShop() {
  const inputs = JSON.stringify([state.shop, ...planningInputs()]);
  if (inputs === planningPanels.get("shop-results")?.inputs) return;
  const { stock, pending, revealed } = state.shop;
  $("shop-fieldset").hidden = Boolean(pending);
  $("shop-purchase").hidden = !pending;
  $("shop-reveal-control").hidden = pending !== randomOffer;
  $("shop-reveal").value = revealed;
  for (const input of $("shop-stock").querySelectorAll("input")) {
    input.checked = stock.includes(input.dataset.shopStock);
  }
  if (pending) {
    const god = encounterGod();
    $("shop-purchase-title").textContent = god
      ? `Compra de ${reward(god)[0]}. Registre a opção que você pegou no painel abaixo.`
      : "Oferta aleatória comprada. Informe quem apareceu para comparar as bênçãos.";
    renderPlanning("shop-results", inputs, null, {}, () => $("shop-results").replaceChildren());
    return;
  }

  const known = stock.filter(id => id !== randomOffer);
  const includesRandom = stock.includes(randomOffer);
  renderPlanning("shop-results", inputs, known.length ? "rewards" : null, { choices: known }, ranked =>
    showShopResults(ranked, includesRandom));
}

function showShopResults(ranked, includesRandom) {
  const recommended = ranked[0]?.score > 0 ? ranked[0].score : null;
  const options = ranked.map(({ god, best, freshCount, score, forecast }) => {
    const [name, icon, accent] = reward(god);
    const preferred = score === recommended;
    return `<article class="door-result ${preferred ? "best" : ""}" style="--god:${accent}">
      <div class="door-name">${renderIcon(icon, "god-icon")}
        <h3>${name}</h3>${preferred ? `<span class="priority">${renderIcon("Sparkles")} Compra sugerida</span>` : ""}</div>
      <p class="muted">${god === hammer ? hammerAvailability(freshCount) : `Estimativa · ${offerStats(forecast)}`}</p>
      ${best?.score > 0 ? `<p>Se aparecer, procure <strong>${best.boon.name}</strong>.</p>
        <ul class="reasons">${reason("Libera", best.unlocks)}${reason("Aproxima", best.advances)}</ul>` : ""}
      <button class="button" type="button" data-buy="${god}">Comprei a oferta de ${name}</button>
    </article>`;
  });
  if (includesRandom) options.push(`
    <article class="door-result shop-result">
      <div class="door-name">${renderIcon("Shuffle", "god-icon")}<h3>Oferta aleatória</h3></div>
      <p class="muted">A divindade aparece após a compra.</p>
      <button class="button" type="button" data-buy="${randomOffer}">Comprei a oferta aleatória</button>
    </article>`);
  $("shop-results").innerHTML = options.join("") || '<p class="muted">Marque uma ou mais ofertas para ver as sugestões.</p>';
}

function updateShop(shop, focusId) {
  state.shop = shop;
  offered = [];
  save();
  update();
  $(focusId).focus();
}

function renderKeepsakeSwaps() {
  const inputs = JSON.stringify([state.spentKeepsakes, ...planningInputs()]);
  if (inputs === planningPanels.get("keepsake-swaps")?.inputs) return;
  const spent = new Set(state.spentKeepsakes);
  const current = state.keepsake;
  $("keepsake-current").textContent = `Equipado no app: ${conditions[current] ?? "Outra ou nenhuma"}${spent.has(current) ? " · garantia já usada" : ""}`;
  const guaranteeButton = $("use-current-guarantee");
  guaranteeButton.hidden = !Object.hasOwn(keepsakeGods, current) || spent.has(current);
  guaranteeButton.dataset.useGuarantee = guaranteeButton.hidden ? "" : current;
  for (const input of $("keepsake-history-list").querySelectorAll("input")) {
    input.checked = spent.has(input.dataset.spentKeepsake);
  }
  renderPlanning("keepsake-swaps", inputs, "keepsakes", { current, spent }, showKeepsakeResults);
}

function showKeepsakeResults(ranked) {
  $("keepsake-swaps").innerHTML = ranked.slice(0, 3).map(({ keepsake, god, best }, index) => `
    <article class="keepsake-swap ${index === 0 ? "best" : ""}">
      <h4>${conditions[keepsake]} <span class="muted">· ${gods[god][0]}</span></h4>
      <p class="muted">Equipe para atrair ${gods[god][0]} e procure <strong>${best.boon.name}</strong>.</p>
      <ul class="reasons">${reason("Libera", best.unlocks)}${reason("Aproxima", best.advances)}</ul>
      <button class="button" type="button" data-equip-keepsake="${keepsake}">Equipei ${conditions[keepsake]}</button>
    </article>`).join("") || '<p class="muted">Nenhuma troca disponível ajuda a avançar a checklist agora.</p>';
}

function recordKeepsakeSwap(keepsake) {
  if (keepsake === state.keepsake || state.spentKeepsakes.includes(keepsake)) return;
  if (Object.hasOwn(keepsakeGods, state.keepsake) && !state.spentKeepsakes.includes(state.keepsake)) {
    state.spentKeepsakes.push(state.keepsake);
  }
  state.keepsake = keepsake;
  save();
  update();
  $("keepsake-current").focus();
}

function startNewRun() {
  const { run, spentKeepsakes, shop, hammerEncounter } = state;
  if (run.length || spentKeepsakes.length || shop || hammerEncounter || comparingEncounter || offered.length || doorChoices.size) {
    previousAttempt = {
      run, spentKeepsakes, shop, hammerEncounter,
      comparingEncounter, offered, doors: [...doorChoices], search: $("run-search").value,
      purgeOffers: [...$("purge-options-list").querySelectorAll(":checked")].map(input => input.value)
    };
  }

  Object.assign(state, { run: [], spentKeepsakes: [], shop: null, hammerEncounter: false });
  offered = [];
  draftOffers.clear();
  comparingEncounter = false;
  clearDoors();
  $("purge-options-list").replaceChildren();
  $("purge-options").open = false;
  $("run-search").value = "";
  save({ keepResetNotice: true });
  selectPane("run-rewards");
  update();
  $("reset-run").hidden = false;
  $("undo-reset").hidden = !previousAttempt;
  $("reset-status").focus();
}

function undoRunReset() {
  if (!previousAttempt) return;
  const { offered: previousOffers, comparingEncounter: previousEncounter, doors, search, purgeOffers, ...runState } = previousAttempt;
  Object.assign(state, runState);
  offered = previousOffers;
  comparingEncounter = previousEncounter;
  renderActive({ shown: new Set(purgeOffers) });
  clearDoors();
  for (const input of $("door-choices").querySelectorAll("input")) {
    input.checked = doors.includes(input.dataset.door);
    if (input.checked) doorChoices.add(input.dataset.door);
  }
  $("run-search").value = search;
  save();
  update();
  $("new-run").focus();
  notify("Tentativa anterior restaurada.");
}

$("run-settings").innerHTML = settingsGroups.map(({ heading, place, instructions, fields }) => `
      <div class="setting-group">
        <h3>${heading}</h3>
        <p class="setting-place">${place}</p>
        ${instructions ? `<p class="setting-help">${instructions}</p>` : ""}
        <div class="settings">${fields.map(({ key, label, options, help }) => `<div>
          <label for="setting-${key}">${label}</label>
          <select id="setting-${key}" data-setting="${key}" aria-describedby="setting-help-${key}">
            ${options.map(option => `<option value="${option}">${probabilityFields.some(field => field.key === key)
              ? option === "0" ? "0 · Inativo" : option
              : key === "weapon" && !option ? "Selecione a arma" : equipmentName(option)}</option>`).join("")}
          </select>
          <p class="setting-help" id="setting-help-${key}">${help}</p>
        </div>`).join("")}</div>
      </div>`).join("");

function choiceChip(id, name, icon, accent, attr) {
  return `
  <label class="door-choice" style="--god:${accent}">
    <input type="checkbox" data-${attr}="${id}">
    ${renderIcon(icon, "god-icon")}<span>${name}</span>
  </label>`;
}

$("door-choices").innerHTML = Object.entries(gods).map(([id, [name, icon, accent]]) =>
  choiceChip(id, name, icon, accent, "door")).join("") +
  choiceChip(hammer, ...reward(hammer), "door") +
  choiceChip(shopDoor, "Loja de Charon", "Store", "#edd09a", "door");
$("shop-stock").innerHTML = shopGods.map(id => choiceChip(id, ...gods[id], "shop-stock")).join("") +
  choiceChip(hammer, ...reward(hammer), "shop-stock") +
  choiceChip(randomOffer, "Oferta aleatória", "Shuffle", "#edd09a", "shop-stock");
$("hammer-weapon").innerHTML = $("setting-weapon").innerHTML;
$("catalog-weapon").innerHTML = '<option value="">Todas as armas</option>' +
  weaponIds.map(id => `<option value="${id}">${weapons[id].name}</option>`).join("");
$("shop-reveal").innerHTML = '<option value="">Escolha a divindade</option>' +
  shopGods.map(id => `<option value="${id}">${gods[id][0]}</option>`).join("");

$("keepsake-history-list").innerHTML = Object.keys(keepsakeGods).map(id => `
  <label class="check-control"><input type="checkbox" data-spent-keepsake="${id}"> ${conditions[id]}</label>`).join("");

function showPlan() {
  const recommendation = recommendSetup({ collected: new Set(state.collected), current: state });
  const { config, ranked } = recommendation ?? { config: state, ranked: [] };
  const hammerPlan = recommendHammerSetup({ collected: new Set(state.collected),
    currentWeapon: state.weapon, currentAspect: state.aspect });
  const useAspect = config.aspect === "Other_Aspect" && !["Beowulf", "Hera"].includes(state.aspect)
    ? state.aspect : config.aspect;
  const useWeapon = config.aspect === "Beowulf" ? "Shield" : config.aspect === "Hera" ? "Bow" : state.weapon;
  const changes = useWeapon !== state.weapon || useAspect !== state.aspect ||
    config.presence !== state.presence || config.cast !== state.cast || config.keepsake !== state.keepsake;
  const [mirror] = settings;
  const mirrorPairs = mirror.fields.map(({ key, options }) => {
    const choices = options.map(id => config[key] === id
      ? `<strong>[${conditions[id]}]</strong>` : conditions[id]);
    return `<span class="mirror-pair">${choices.join(" / ")}</span>`;
  });
  const keepsakeGod = keepsakeGods[config.keepsake];
  const keepsakeHint = keepsakeGod ? `Atrai ${gods[keepsakeGod][0]} na próxima oferta olímpica elegível.`
    : config.keepsake === "Cosmic_Egg" ? "Facilita a entrada nos Chaos Gates e favorece bênçãos de Caos mais raras." : "";
  const aspect = config.aspect === "Other_Aspect" ? "Qualquer um, exceto Aspect of Beowulf ou Aspect of Hera"
    : conditions[config.aspect];
  const distinctGods = new Set();
  const starts = ranked.filter(({ opening }) => {
    const god = opening.gods[0];
    if (distinctGods.has(god)) return false;
    distinctGods.add(god);
    return true;
  }).slice(0, 3);

  const cards = starts.map(({ opening, routes }, index) => {
    const [god] = opening.gods;
    const [godName, icon, accent] = gods[god];
    const [path, ...otherPaths] = routes.filter(route => route.steps.length > 1);
    return `<article class="opening-card ${index === 0 ? "best" : ""}" style="--god:${accent}">
      <div class="opening-header">
        ${renderIcon(icon, "god-icon")}
        <div><p class="eyebrow">${index === 0 ? "Priorize este início" : "Outra opção de início"} · ${godName}</p>
          <h3>${opening.name}</h3></div>
      </div>
      <p class="fresh ${isCollected(opening.id) ? "" : "is-new"}">${isCollected(opening.id) ? "Já coletada, mas abre caminho para bênçãos faltantes" : "Falta na coleção"}</p>
      ${path ? `<ol class="opening-path" start="2">${path.steps.slice(1).map(step => `
        <li><strong>${step.name}</strong> <small>${godNames(step)}</small></li>`).join("")}</ol>` : ""}
      ${otherPaths.length ? `<p class="muted opening-alternatives"><strong>Também ajuda a buscar</strong> ${otherPaths.slice(0, 3).map(route => route.target.name).join(", ")}${otherPaths.length > 3 ? ` e mais ${otherPaths.length - 3}` : ""}.</p>` : ""}
      <button class="button" type="button" data-plan-god="${god}">Selecionar ${godName}</button>
    </article>`;
  }).join("");

  const empty = boons.every(boon => isCollected(boon.id)) ? "Você já coletou todas as bênçãos."
    : "Nenhuma combinação abre caminho para as bênçãos faltantes.";
  openDialog("plan", "Plano da próxima tentativa", `
    ${recommendation ? `<div class="plan-setup">
      <h3>Configuração recomendada</h3>
      <p class="setting-help">Equipe no jogo o que estiver disponível antes de sair. No Espelho, escolha os lados entre colchetes.</p>
      <p><b>Espelho:</b> ${mirrorPairs.join(" e ")}</p>
      <p><b>Keepsake:</b> ${conditions[config.keepsake] ?? "À sua escolha"}${keepsakeHint ? ` · ${keepsakeHint}` : ""}</p>
      <p><b>Weapon Aspect:</b> ${aspect}</p>
      <div class="plan-actions">
        ${changes && !state.run.length ? '<button class="button" type="button" id="apply-plan">Usar configuração no app</button>' : ""}
        <button class="text-button" type="button" id="plan-setup">Onde equipar e editar</button>
      </div>
    </div>` : ""}
    ${hammerPlan ? `<div class="plan-setup">
      <h3>Para buscar melhorias do martelo</h3>
      <p><b>Arma:</b> ${weapons[hammerPlan.weapon].name}</p>
      <p><b>Weapon Aspect:</b> ${conditions[hammerPlan.aspect]}</p>
      <p class="muted">${hammerPlan.missing.length} ${hammerPlan.missing.length === 1 ? "melhoria faltante compatível" : "melhorias faltantes compatíveis"}. Procure ${hammerPlan.missing.slice(0, 3).map(({ boon }) => boon.name).join(", ")}.</p>
      ${state.run.length ? "" : '<div class="plan-actions"><button class="button" type="button" id="apply-hammer-plan">Usar arma e aspecto no app</button></div>'}
    </div>` : ""}
    <div class="opening-list">${cards || `<p class="empty">${empty}</p>`}</div>`);
  $("dialog-title").focus();
  $("apply-plan")?.addEventListener("click", () => {
    updateEquipment(useWeapon, useAspect);
    Object.assign(state, { presence: config.presence, cast: config.cast, keepsake: config.keepsake });
    save();
    update();
    $("apply-plan").hidden = true;
    $("plan-setup").focus();
    notify("Configuração aplicada no app.");
  });
  $("apply-hammer-plan")?.addEventListener("click", () => {
    updateEquipment(hammerPlan.weapon, hammerPlan.aspect);
    save();
    update();
    $("dialog-title").focus();
    notify("Arma e aspecto atualizados no app.");
  });
}

function purgeImpact({ affected, activeDependencies }) {
  const checklistImpact = affected.length ? `Dificulta conseguir ${summarizeBoons(affected)}.`
    : "Preserva os pré-requisitos das bênçãos que faltam na checklist.";
  const buildImpact = activeDependencies.length ? ` É pré-requisito de ${summarizeBoons(activeDependencies)} na tentativa.` : "";
  return checklistImpact + buildImpact;
}

function renderActive({ refreshOptions = true, shown } = {}) {
  const options = $("purge-options-list");
  shown ??= new Set([...options.querySelectorAll(":checked")].map(input => input.value));
  const ranked = rankPurges({ held: held(), collected: new Set(state.collected) });
  const visible = ranked.filter(({ boon }) => shown.has(boon.id));
  const candidates = visible.length ? visible : ranked;
  const recommendation = candidates[0];
  const leaders = candidates.filter(pick => comparePurgePriority(pick, recommendation) === 0);
  const suggestions = new Map(leaders.map(pick => [pick.boon.id, pick]));

  const active = state.run.map(id => byId[id]).sort((a, b) => a.name.localeCompare(b.name, "en"));
  $("active-list").innerHTML = active.map(({ id, name }) => {
    const suggestion = suggestions.get(id);
    const impact = suggestion && purgeImpact(suggestion);
    return `<div class="active-reward${suggestion ? " purge-suggestion" : ""}">
      <button class="token" type="button" data-remove="${id}" aria-label="Retirar ${name} da tentativa">
        ${name} ${renderIcon("X")}
      </button>
      ${suggestion ? `<button class="purge-info" type="button" aria-label="Justificativa de venda para ${name}"
        title="${impact}" aria-describedby="purge-impact-${id}" popovertarget="purge-impact-${id}">${renderIcon("Coins")}</button>
        <div class="purge-tooltip" popover="auto" role="tooltip" id="purge-impact-${id}">${impact}</div>` : ""}
    </div>`;
  }).join("") ||
    '<p class="muted">Nenhuma recompensa registrada nesta tentativa.</p>';

  $("purge-panel").hidden = !recommendation;
  if (refreshOptions) {
    options.innerHTML = ranked.map(({ boon }) => boon).sort((a, b) => a.name.localeCompare(b.name, "en"))
      .map(boon => `<label><input type="checkbox" value="${boon.id}" ${shown.has(boon.id) ? "checked" : ""}>${boon.name}</label>`).join("");
    if (!recommendation) $("purge-options").open = false;
  }
  const summary = leaders.length > 1 ? `${leaders.length} sugestões empatadas` : "Venda sugerida";
  $("purge-reason").textContent = recommendation ?
    `${summary} · ${visible.length ? "entre as opções marcadas" : "se disponível na Pool"}` : "";
}

function renderRunSearch() {
  const query = $("run-search").value.trim();
  const entries = [...boons, ...hammerUpgrades.filter(upgrade => upgrade.weapon === state.weapon)];
  $("run-results").innerHTML = query ? entries.filter(boon => !onRun(boon.id) && matches(boon, query)).slice(0, 12)
    .map(boon => `<button class="option token" type="button" data-run-toggle="${boon.id}"><span>${boon.name}<small>${godNames(boon)}</small></span>${badge(boon)}</button>`)
    .join("") || '<p class="empty">Nenhuma recompensa disponível com esse nome.</p>' : "";
}

function register(boon, collect) {
  if (boon.type === "hammer" && boon.weapon !== state.weapon) updateEquipment(boon.weapon, "Other_Aspect");
  const previous = state.run;
  state.run = [...withBoon(new Set(previous), boon)];
  if (collect && !isCollected(boon.id)) state.collected.push(boon.id);
  const removed = previous.find(id => !state.run.includes(id));
  notify(removed ? `${boon.name} substituiu ${nameOf(removed)} nesta tentativa.`
    : `${boon.name} registrada na tentativa.`);
}

$("gods").innerHTML = [...Object.keys(gods), hammer].map(id => {
  const [name, icon, accent] = reward(id);
  return `
  <button type="button" class="god-button" data-god="${id}" style="--god:${accent}">
    ${renderIcon(icon, "god-icon")}<span>${name}</span><span class="god-count"></span>
  </button>`;
}).join("");
$("forecast-god").innerHTML = '<option value="">Mesma divindade</option>' +
  Object.entries(gods).map(([id, [name]]) => `<option value="${id}">${name}</option>`).join("");
$("encounter-source").innerHTML = [...Object.keys(gods), hammer]
  .map(id => `<option value="${id}">${reward(id)[0]}</option>`).join("");

function selectCatalogGod(god) {
  if (state.catalogGod === god) return;
  if ((state.catalogGod === hammer) !== (god === hammer)) {
    $("search").value = "";
    $("status").value = "";
  }
  state.catalogGod = god;
  if ((location.hash === "#martelo" && god !== hammer) || (location.hash === "#bencaos" && god === hammer)) {
    history.replaceState(null, "", "#checklist");
  }
  persist(state);
  renderCatalog();
  $("catalog-list").scrollTop = 0;
}

function enterEncounter(god) {
  comparingEncounter = true;
  offered = [];
  state.hammerEncounter = god === hammer;
  if (!state.hammerEncounter) state.god = god;
  save();
  update();
}

$("gods").addEventListener("click", event => {
  const button = event.target.closest("[data-god]");
  if (button) selectCatalogGod(button.dataset.god);
});
$("open-encounter").addEventListener("click", () => {
  comparingEncounter = true;
  renderRunPane();
  $("encounter-source").focus();
});
$("encounter-source").addEventListener("change", event => enterEncounter(event.target.value));
$("back-room").addEventListener("click", () => {
  if (inShop()) {
    updateShop({ ...state.shop, pending: "", revealed: "" }, "shop-heading");
  } else {
    comparingEncounter = false;
    renderRunPane();
    $("doors-heading").focus();
  }
});
$("export-progress").addEventListener("click", exportProgress);
$("choose-backup").addEventListener("click", () => $("backup-file").click());
$("backup-file").addEventListener("change", previewBackup);
$("confirm-backup").addEventListener("click", importProgress);
$("cancel-backup").addEventListener("click", () => {
  closeBackupPreview();
  showBackupError("");
  $("choose-backup").focus();
});
$("run-plan").addEventListener("click", showPlan);
for (const control of ["forecast-god", "forecast-target", "forecast-type", "forecast-bonus"]) {
  $(control).addEventListener("change", () => {
    renderRank();
    $("recommendations").scrollTop = 0;
  });
}
$("forecast-help").addEventListener("click", () => openDialog("forecast", "Como a chance é calculada", `
  <p>A estimativa vale para uma oferta da divindade selecionada. A fração indica quantas inéditas estão entre as elegíveis sem trocas. O Pacto pode reduzir quantas opções ficam disponíveis depois do sorteio. Cada escolha recalcula a pool, e uma bênção-alvo selecionada passa a pesar no score pela própria chance.</p>
  <p>Core inclui Ataque, Especial, Arremesso, Esquiva e Chamado. O grupo prioritário do sorteio usa Ataque, Especial, Esquiva e os Arremessos definidos por cada divindade. Quando um espaço prioritário já está ocupado, o modelo reserva uma opção para os espaços prioritários livres. Com todos livres, pode reservar até três.</p>
  <p>O modelo dá prioridade a certas bênçãos vinculadas e separa o sorteio de Lendárias e Duplas. Gods’ Legacy, o Keepsake olímpico da divindade e os bônus temporários informados alteram essa rolagem. Trial of the Gods exclui Duplas. Dark Foresight altera o alvo de louros dourados nas salas.</p>
  <p>O modelo usa 10% para uma troca quando há candidata e supõe que a raridade permite a troca. Outras variações de raridade e sala, rerrolagens e trocas de último recurso ficam fora da estimativa.</p>
`));
$("run-search").addEventListener("input", renderRunSearch);
$("purge-options-list").addEventListener("change", () => renderActive({ refreshOptions: false }));
$("clear-doors").addEventListener("click", () => {
  clearDoors();
  renderDoors();
  $("door-choices").querySelector("input").focus();
});
window.addEventListener("hashchange", () => {
  const hash = location.hash;
  showView(hash === "#tentativa" ? "run-title"
    : ["#martelo", "#bencaos", "#catalog-heading"].includes(hash) ? "catalog-heading" : "home-title");
});
$("open-offers").addEventListener("click", showOffers);
$("clear-offers").addEventListener("click", () => {
  offered = [];
  renderRank();
  $("open-offers").focus();
});
$("close-dialog").addEventListener("click", () => dialog.close());
for (const control of ["search", "category", "status", "all-gods", "catalog-weapon"]) {
  $(control).addEventListener("input", renderCatalog);
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { detail, pick, runToggle, remove, planGod, roomGod, equipKeepsake, useGuarantee, buy } = button.dataset;
  if (button.dataset.pane) selectPane(button.dataset.pane);
  if (button.classList.contains("purge-info")) {
    const tooltip = $(button.getAttribute("popovertarget"));
    const bounds = button.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    tooltip.style.left = `${Math.min(Math.max(12, bounds.left), window.innerWidth - width - 12)}px`;
    tooltip.style.top = bounds.bottom + 120 < window.innerHeight ? `${bounds.bottom + 6}px` : "auto";
    tooltip.style.bottom = tooltip.style.top === "auto" ? `${window.innerHeight - bounds.top + 6}px` : "auto";
  }
  if (button.id === "enter-shop") {
    clearDoors();
    state.hammerEncounter = false;
    comparingEncounter = false;
    updateShop({ stock: [], pending: "", revealed: "" }, "shop-heading");
  }
  if (button.id === "leave-shop") updateShop(null, "doors-heading");
  if (button.id === "cancel-purchase") {
    updateShop({ ...state.shop, pending: "", revealed: "" }, "shop-heading");
  }
  if (buy) {
    updateShop({ ...state.shop, pending: buy, revealed: "" }, buy === randomOffer ? "shop-reveal" : "encounter-heading");
  }
  if (equipKeepsake) recordKeepsakeSwap(equipKeepsake);
  if (useGuarantee) {
    state.spentKeepsakes.push(useGuarantee);
    save();
    update();
    $("keepsake-history").open = true;
    $("keepsake-history-list").querySelector(`[data-spent-keepsake="${useGuarantee}"]`).focus();
  }
  if (roomGod) {
    clearDoors();
    enterEncounter(roomGod);
    $(roomGod === hammer && !state.weapon ? "hammer-weapon" : "encounter-heading").focus();
  }
  if (planGod) {
    dialog.close();
    if (location.hash !== "#tentativa") history.pushState(null, "", "#tentativa");
    if (!inShop()) enterEncounter(planGod);
    showView();
    selectPane("run-rewards");
    (inShop() && !encounterGod() ? $("shop-heading") : $("open-offers")).focus();
  }
  if (detail) showDetails(byId[detail]);
  if (pick) {
    register(byId[pick], true);
    if (inShop()) {
      const stock = state.shop.stock.filter(id => id !== state.shop.pending);
      updateShop({ stock, pending: "", revealed: "" }, "shop-heading");
    } else {
      offered = [];
      comparingEncounter = false;
      clearDoors();
      save();
      update();
      $("doors-heading").focus();
    }
  }
  if (runToggle || remove) {
    const id = runToggle ?? remove;
    if (onRun(id)) {
      state.run = state.run.filter(boonId => boonId !== id);
      notify(`${nameOf(id)} retirada da tentativa.`);
    } else register(byId[id], false);
    save();
    update();
    if (dialog.open && dialogMode === "detail") {
      showDetails(byId[id]);
      dialog.querySelector("[data-run-toggle]").focus();
    } else {
      $("run-search").focus();
    }
  }
  if (button.id === "apply-offers") {
    offered = [...draftOffers];
    dialog.close();
    renderRank();
  }
  if (button.id === "sort-offers") {
    state.sortOffers = !state.sortOffers;
    button.setAttribute("aria-pressed", String(state.sortOffers));
    save();
    renderOfferList();
    $("offer-list").scrollTop = 0;
  }
  if (button.id === "uncheck-offers") {
    draftOffers.clear();
    renderOfferList();
    $("offer-search").focus();
  }
  if (button.id === "new-run") startNewRun();
  if (button.id === "undo-reset") undoRunReset();
  if (button.id === "plan-setup") {
    dialog.close();
    if (location.hash !== "#tentativa") history.pushState(null, "", "#tentativa");
    $("run-setup").open = true;
    showView("setting-presence");
  }
});

document.addEventListener("change", event => {
  const control = event.target;
  const { collected, setting, offer, door, spentKeepsake, shopStock } = control.dataset;
  if (shopStock) {
    state.shop.stock = control.checked ? [...state.shop.stock, shopStock]
      : state.shop.stock.filter(id => id !== shopStock);
    save();
    renderShop();
  }
  if (control.id === "shop-reveal") {
    updateShop({ ...state.shop, revealed: control.value }, control.value ? "encounter-heading" : "shop-reveal");
  }
  if (spentKeepsake) {
    state.spentKeepsakes = control.checked ? [...state.spentKeepsakes, spentKeepsake]
      : state.spentKeepsakes.filter(id => id !== spentKeepsake);
    save();
    update();
  }
  if (door) {
    if (control.checked) doorChoices.add(door);
    else doorChoices.delete(door);
    renderDoors();
  }
  if (collected) {
    state.collected = control.checked ? [...state.collected, collected] : state.collected.filter(id => id !== collected);
    save();
    update();
    ($("catalog-list").querySelector(`[data-collected="${collected}"]`) ?? $("status")).focus();
  }
  if (setting) {
    if (setting === "weapon") updateEquipment(control.value, control.value ? "Zagreus" : "Other_Aspect");
    else state[setting] = control.value;
    save();
    update();
  }
  if (offer) {
    if (control.checked) draftOffers.add(offer);
    else draftOffers.delete(offer);
    showDraftCount();
  }
});

dialog.addEventListener("input", event => {
  if (event.target.id === "offer-search") renderOfferList();
});

try { localStorage.getItem(storageKey); } catch { storageAvailable = false; }
update();
showView(["#martelo", "#bencaos", "#catalog-heading"].includes(location.hash) ? "catalog-heading" : undefined);
