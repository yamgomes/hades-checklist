import type { Task, TaskOptions, TaskResult } from "./src/domain";

export function runPlanningTask<K extends Task>(task: K, options: TaskOptions<K>): TaskResult<K>;
