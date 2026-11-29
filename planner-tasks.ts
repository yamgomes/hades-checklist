import type { Task, TaskOptions, TaskResult } from "./src/domain";
import { estimateOffer } from "./src/planner/forecast";
import {
  rankBoons,
  rankHammers,
  rankKeepsakeSwaps,
} from "./src/planner/ranking";
import { rankRewards } from "./src/planner/rewards";

const handlers: { [K in Task]: (options: TaskOptions<K>) => TaskResult<K> } = {
  rewards: rankRewards,
  keepsakes: rankKeepsakeSwaps,
  encounter({
    god,
    forecastGod,
    offered,
    target,
    language,
    weapon,
    aspect,
    held,
    collected,
    modifiers,
  }) {
    if (god === "Hammer")
      return {
        ranked: rankHammers({
          weapon,
          aspect,
          held,
          collected,
          offered,
          language,
        }),
      };
    const forecast =
      forecastGod && estimateOffer(forecastGod, held, collected, modifiers);
    const ranked = rankBoons({
      god,
      held,
      collected,
      offered,
      forecastGod,
      forecast,
      modifiers,
      target,
      language,
      automaticForecast: true,
    });
    return { forecast, ranked };
  },
};

export function runPlanningTask<K extends Task>(
  task: K,
  options: TaskOptions<K>,
): TaskResult<K> {
  return handlers[task](options);
}
