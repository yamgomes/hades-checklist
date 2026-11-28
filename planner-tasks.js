import { estimateOffer, rankBoons, rankHammers, rankKeepsakeSwaps, rankRooms } from "./planner.js";

export function runPlanningTask(task, { weapon, aspect, held, collected, modifiers, ...options }) {
  if (task === "encounter") {
    const { god, forecastGod, offered, target } = options;
    if (god === "Hammer") return { ranked: rankHammers({ weapon, aspect, held, collected, offered }) };
    const forecast = forecastGod ? estimateOffer(forecastGod, held, collected, modifiers) : undefined;
    return { forecast, ranked: rankBoons({
      god, held, collected, offered, forecastGod, forecast, modifiers, target, automaticForecast: true
    }) };
  }
  if (task === "keepsakes") {
    return rankKeepsakeSwaps({ held, collected, current: options.current, spent: options.spent, modifiers });
  }
  const { choices } = options;
  const deityChoices = choices.filter(id => id !== "Hammer");
  const ranked = deityChoices.length || !choices.length
    ? rankRooms({ choices: deityChoices, held, collected, modifiers }) : [];
  if (!choices.includes("Hammer")) return ranked;

  const picks = rankHammers({ weapon, aspect, held, collected });
  const freshCount = picks.filter(pick => pick.fresh).length;
  const best = picks[0];
  const score = freshCount ? 3 + 2 * freshCount / picks.length : 0;
  return [...ranked, { god: "Hammer", best: best && { ...best, score, unlocks: [], advances: [] }, freshCount, score }]
    .sort((a, b) => b.score - a.score || b.freshCount - a.freshCount);
}
