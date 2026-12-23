import {
  HELLO,
  WELCOME,
  type AdKind,
  type AdResult,
  type GameMessage,
  type HostMessage,
  type SaveData,
  type Welcome,
} from "./protocol.ts";

const HANDSHAKE_TIMEOUT_MS = 5000;
const AD_TIMEOUT_MS = 120_000;
const NO_AD: AdResult = { shown: false, rewarded: false };
const STORAGE_PREFIX = "hiii:";

let port: MessagePort | null = null;
let ready: Promise<{ connected: boolean }> | null = null;
let nextAdId = 1;
let cloud = false;
const pendingAds = new Map<number, (result: AdResult) => void>();

function init(): Promise<{ connected: boolean }> {
  ready ??= new Promise((resolve) => {
    // Opened directly (for example while developing): work without the platform.
    if (window.parent === window) return resolve({ connected: false });

    const timer = setTimeout(() => finish(false), HANDSHAKE_TIMEOUT_MS);

    function finish(connected: boolean) {
      clearTimeout(timer);
      window.removeEventListener("message", onWelcome);
      if (connected) send({ type: "loaded" });
      resolve({ connected });
    }

    function onWelcome(event: MessageEvent<Partial<Welcome> | null>) {
      if (event.source !== window.parent || event.data?.type !== WELCOME) return;
      port = event.ports[0] ?? null;
      if (!port) return;
      port.onmessage = ({ data }: MessageEvent<HostMessage>) => {
        if (data.type !== "adResult") return;
        pendingAds.get(data.id)?.({ shown: data.shown, rewarded: data.rewarded });
      };
      cloud = event.data.cloud === true;
      if (cloud && event.data.data) replaceLocal(event.data.data);
      else if (cloud) syncToCloud(); // First sign-in: keep what was played as a guest.
      finish(true);
    }

    window.addEventListener("message", onWelcome);
    // The hello holds no data, and frame-ancestors already limits who the parent can be.
    window.parent.postMessage(HELLO, "*");
  });
  return ready;
}

function send(message: GameMessage) {
  port?.postMessage(message);
}

function requestAd(kind: AdKind): Promise<AdResult> {
  if (!port) return Promise.resolve(NO_AD);
  return new Promise((resolve) => {
    const id = nextAdId++;
    const done = (result: AdResult) => {
      clearTimeout(timer);
      pendingAds.delete(id);
      resolve(result);
    };
    const timer = setTimeout(() => done(NO_AD), AD_TIMEOUT_MS);
    pendingAds.set(id, done);
    send({ type: "ad", id, kind });
  });
}

function readLocal(): SaveData {
  const data: SaveData = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (key.startsWith(STORAGE_PREFIX)) data[key.slice(STORAGE_PREFIX.length)] = JSON.parse(localStorage.getItem(key)!);
  }
  return data;
}

/** The account's save wins over whatever another player left on this device. */
function replaceLocal(data: SaveData) {
  try {
    for (const key of Object.keys(readLocal())) if (!(key in data)) localStorage.removeItem(STORAGE_PREFIX + key);
    for (const [key, value] of Object.entries(data)) localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is unavailable: the game still runs, without saves.
  }
}

function syncToCloud() {
  try {
    const data = readLocal();
    if (Object.keys(data).length) send({ type: "save", data });
  } catch {
    // Same as above.
  }
}

const storage = {
  async get(key: string): Promise<unknown> {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  },
  /** Resolves to false when the browser refuses to save, such as in private mode. */
  async set(key: string, value: unknown): Promise<boolean> {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      if (cloud) syncToCloud();
      return true;
    } catch {
      return false;
    }
  },
};

const Hiii = {
  init,
  gameplayStart: () => send({ type: "gameplayStart" }),
  gameplayStop: () => send({ type: "gameplayStop" }),
  ads: {
    interstitial: () => requestAd("interstitial"),
    rewarded: () => requestAd("rewarded"),
  },
  storage,
};

(window as unknown as { Hiii: typeof Hiii }).Hiii = Hiii;
