/** The way to the API. The processor only ever asks; nothing connects to this computer. */

/** The API gave the job to somebody else, for example because this computer slept. */
export class LostJob extends Error {}
export type Job = { id: string; token: string; slug: string; number: number; previewId: string; attempt: number };
type Options = { method?: string; body?: BodyInit; json?: unknown; job?: { token: string }; signal?: AbortSignal | undefined };

export function connect({ origin, key, worker, send = fetch, pause = 2000 }: { origin: string; key: string; worker: string; send?: (request: Request) => Promise<Response>; pause?: number }) {
  /** Tries again when the connection or the server has a bad moment. No harm is done when a request arrives twice. */
  async function call(path: string, { method = "POST", body, json, job, signal }: Options = {}): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
      signal?.throwIfAborted();
      let problem: string;
      try {
        const response = await send(new Request(`${origin}/api/v1/jobs${path}`, {
          method, body: json === undefined ? (body ?? null) : JSON.stringify(json),
          headers: { Authorization: `Bearer ${key}`, ...(json === undefined ? {} : { "Content-Type": "application/json" }), ...(job ? { "x-hiii-job": job.token } : {}) },
          signal: AbortSignal.any([AbortSignal.timeout(5 * 60_000), ...(signal ? [signal] : [])]),
        }));
        if (response.ok) return response;
        const { error } = (await response.json().catch(() => ({}))) as { error?: { code: string; message: string } };
        if (error?.code === "lost") throw new LostJob(error.message);
        problem = `The API answered ${response.status}${error ? `: ${error.message}` : ""}`;
        if (response.status === 404) problem += ". Is PROCESSOR_KEY the same on both sides?";
        if (response.status < 500 && response.status !== 429) throw new Refused(problem);
      } catch (error) {
        if (error instanceof LostJob || error instanceof Refused || signal?.aborted) throw error;
        problem = error instanceof Error ? `The API could not be reached: ${error.message}` : String(error);
      }
      if (attempt === 4) throw new Error(problem);
      await new Promise((resolve) => setTimeout(resolve, pause * attempt ** 2));
    }
  }
  return {
    worker,
    call,
    claim: async () => ((await (await call("/claim", { json: { worker } })).json()) as { job: Job | null }).job,
  };
}
export type Api = ReturnType<typeof connect>;
/** An answer that would be the same the next time. */
class Refused extends Error {}
