import { runPlanningTask } from "../planner-tasks.js";
import type { WorkerReply, WorkerRequest } from "./domain";

self.addEventListener("message", ({ data }: MessageEvent<WorkerRequest>) => {
  let reply: WorkerReply;
  try {
    reply = { id: data.id, result: runPlanningTask(data.task, data.options) };
  } catch (error) {
    reply = { id: data.id, error: String(error) };
  }
  self.postMessage(reply);
});
