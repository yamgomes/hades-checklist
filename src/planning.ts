import { runPlanningTask } from "../planner-tasks.ts";
import type {
  PlanningContext,
  RankedRoom,
  Reward,
  Task,
  TaskOptions,
  TaskResult,
  WorkerReply,
} from "./domain";

interface Pending {
  receive: (reply: WorkerReply) => void;
  retry: () => void;
}

export class Planner {
  private worker: Worker | null | undefined;
  private readonly requests = new Map<number, Pending>();
  private requestId = 0;

  private stop(retry: boolean) {
    this.worker?.terminate();
    this.worker = null;
    if (retry) for (const request of this.requests.values()) request.retry();
    this.requests.clear();
  }

  private getWorker() {
    if (this.worker !== undefined) return this.worker;
    try {
      this.worker = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });
      this.worker.addEventListener(
        "message",
        ({ data }: MessageEvent<WorkerReply>) => {
          const request = this.requests.get(data.id);
          this.requests.delete(data.id);
          request?.receive(data);
        },
      );
      this.worker.addEventListener("error", (event) => {
        event.preventDefault();
        this.stop(true);
      });
    } catch {
      this.worker = null;
    }
    return this.worker;
  }

  calculate<K extends Task>(
    task: K,
    options: TaskOptions<K>,
  ): Promise<TaskResult<K>> {
    return new Promise((resolve, reject) => {
      const retry = () =>
        requestAnimationFrame(() =>
          setTimeout(() => {
            try {
              resolve(runPlanningTask(task, options));
            } catch (error) {
              reject(error);
            }
          }, 0),
        );

      const worker = this.getWorker();
      if (!worker) {
        retry();
        return;
      }

      const id = ++this.requestId;
      this.requests.set(id, {
        retry,
        receive: (reply) => {
          if ("error" in reply) reject(new Error(reply.error));
          else resolve(reply.result as TaskResult<K>); // The request ID links the reply to its task.
        },
      });
      try {
        worker.postMessage({ id, task, options });
      } catch {
        this.stop(true);
      }
    });
  }

  dispose() {
    this.stop(false);
  }
}

export type PanelResult<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; value: T };

export function startPlanning<K extends Task>(
  planner: Planner,
  task: K,
  options: TaskOptions<K>,
  publish: (result: PanelResult<TaskResult<K>>) => void,
) {
  let current = true;
  publish({ status: "loading" });
  void planner.calculate(task, options).then(
    (value) => {
      if (current) publish({ status: "ready", value });
    },
    (error) => {
      if (!current) return;
      console.error(error);
      publish({ status: "error" });
    },
  );
  return () => {
    current = false;
  };
}

export function planRewardChoices(
  planner: Planner,
  context: PlanningContext,
  choices: Reward[] | null,
  publish: (result: PanelResult<RankedRoom[]>) => void,
) {
  if (choices === null) {
    publish({ status: "ready", value: [] });
    return;
  }
  return startPlanning(planner, "rewards", { ...context, choices }, publish);
}
