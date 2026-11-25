import fs from "fs";
import path from "path";

interface PersistJob {
  filePath: string;
  getPayload: () => unknown;
  timer: ReturnType<typeof setTimeout> | null;
  firstScheduledAt: number;
  inFlight: Promise<void> | null;
  dirtyWhileWriting: boolean;
}

declare global {
  // eslint-disable-next-line no-var
  var __COMMANDSKILL_PERSIST_JOBS__: Map<string, PersistJob> | undefined;
  // eslint-disable-next-line no-var
  var __COMMANDSKILL_PERSIST_HOOKED__: boolean | undefined;
}

const jobs: Map<string, PersistJob> =
  globalThis.__COMMANDSKILL_PERSIST_JOBS__ ?? new Map<string, PersistJob>();
if (!globalThis.__COMMANDSKILL_PERSIST_JOBS__) {
  globalThis.__COMMANDSKILL_PERSIST_JOBS__ = jobs;
}

const ensuredDirs = new Set<string>();

async function writePayloadAsync(job: PersistJob): Promise<void> {
  const dir = path.dirname(job.filePath);
  if (!ensuredDirs.has(dir)) {
    await fs.promises.mkdir(dir, { recursive: true });
    ensuredDirs.add(dir);
  }
  const serialized = JSON.stringify(job.getPayload());
  const tmpFile = `${job.filePath}.tmp`;
  await fs.promises.writeFile(tmpFile, serialized, "utf-8");
  await fs.promises.rename(tmpFile, job.filePath);
}

async function runPersistJob(key: string): Promise<void> {
  const job = jobs.get(key);
  if (!job) return;
  if (job.inFlight) {
    job.dirtyWhileWriting = true;
    return;
  }

  job.timer = null;
  job.firstScheduledAt = 0;

  const task = (async () => {
    do {
      job.dirtyWhileWriting = false;
      try {
        await writePayloadAsync(job);
      } catch (err) {
        console.error(`[DiskPersist:${key}] Error writing store:`, err);
      }
    } while (job.dirtyWhileWriting);
  })();

  job.inFlight = task;
  try {
    await task;
  } finally {
    job.inFlight = null;
  }
}

export function flushAllDiskPersistsSync(): void {
  jobs.forEach((job, key) => {
    if (job.timer) {
      clearTimeout(job.timer);
      job.timer = null;
      job.firstScheduledAt = 0;
      try {
        const dir = path.dirname(job.filePath);
        if (!ensuredDirs.has(dir)) {
          fs.mkdirSync(dir, { recursive: true });
          ensuredDirs.add(dir);
        }
        fs.writeFileSync(job.filePath, JSON.stringify(job.getPayload()), "utf-8");
      } catch (err) {
        console.error(`[DiskPersist:${key}] Sync flush error:`, err);
      }
    }
  });
}

if (!globalThis.__COMMANDSKILL_PERSIST_HOOKED__ && typeof process !== "undefined" && typeof process.once === "function") {
  globalThis.__COMMANDSKILL_PERSIST_HOOKED__ = true;
  process.once("beforeExit", flushAllDiskPersistsSync);
}

/**
 * Coalesced, non-blocking asynchronous JSON store persistence.
 * Rapid consecutive mutations collapse into a single async write within `debounceMs`
 * (capped by `maxWaitMs`) without blocking Node's event loop on request paths.
 */
export function scheduleDiskPersist(
  key: string,
  filePath: string,
  getPayload: () => unknown,
  debounceMs = 25,
  maxWaitMs = 150
): void {
  const now = Date.now();
  let job = jobs.get(key);
  if (!job) {
    job = {
      filePath,
      getPayload,
      timer: null,
      firstScheduledAt: 0,
      inFlight: null,
      dirtyWhileWriting: false,
    };
    jobs.set(key, job);
  } else {
    job.filePath = filePath;
    job.getPayload = getPayload;
  }

  if (job.inFlight) {
    job.dirtyWhileWriting = true;
    return;
  }

  if (!job.firstScheduledAt) {
    job.firstScheduledAt = now;
  }

  const elapsed = now - job.firstScheduledAt;
  const delay = elapsed >= maxWaitMs ? 0 : Math.min(debounceMs, maxWaitMs - elapsed);

  if (job.timer) {
    clearTimeout(job.timer);
  }
  job.timer = setTimeout(() => {
    void runPersistJob(key);
  }, delay);
  if (typeof job.timer.unref === "function") {
    job.timer.unref();
  }
}

