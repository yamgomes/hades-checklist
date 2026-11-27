import { runPlanningTask } from "./planner-tasks.js";

self.addEventListener("message", ({ data: { id, task, options } }) => {
  try {
    self.postMessage({ id, result: runPlanningTask(task, options) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
});
