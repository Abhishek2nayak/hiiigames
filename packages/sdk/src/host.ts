import {
  HELLO,
  WELCOME,
  parseGameMessage,
  type AdKind,
  type AdResult,
  type GameMessage,
  type HostMessage,
} from "./protocol.ts";

export type GameEvent = Exclude<GameMessage, { type: "ad" }>["type"];

const MAX_MESSAGES_PER_SECOND = 50;

/**
 * Connects the page to a game iframe. The game says hello; if that hello came from this
 * exact iframe and the expected origin, it receives a private MessagePort. Everything
 * after that travels over the port.
 */
export function connectGame(options: {
  iframe: HTMLIFrameElement;
  gameOrigin: string;
  onEvent: (event: GameEvent) => void;
  showAd: (kind: AdKind) => Promise<AdResult>;
}): () => void {
  const { iframe, gameOrigin, onEvent, showAd } = options;
  let port: MessagePort | null = null;

  function onHello(event: MessageEvent) {
    if (event.source !== iframe.contentWindow) return;
    if (event.origin !== gameOrigin) return;
    if (event.data !== HELLO) return;

    port?.close();
    const channel = new MessageChannel();
    port = channel.port1;
    listen(channel.port1);
    iframe.contentWindow?.postMessage(WELCOME, gameOrigin, [channel.port2]);
  }

  function listen(current: MessagePort) {
    let windowStart = 0;
    let count = 0;
    let adOpen = false;

    current.onmessage = async ({ data }) => {
      const now = performance.now();
      if (now - windowStart > 1000) {
        windowStart = now;
        count = 0;
      }
      if (++count > MAX_MESSAGES_PER_SECOND) return;

      const message = parseGameMessage(data);
      if (!message) return;
      if (message.type !== "ad") return onEvent(message.type);

      let result: AdResult = { shown: false, rewarded: false };
      if (!adOpen) {
        adOpen = true;
        try {
          result = await showAd(message.kind);
        } catch {
          // No ad is a normal outcome. The game must always get an answer.
        } finally {
          adOpen = false;
        }
      }
      const reply: HostMessage = { type: "adResult", id: message.id, ...result };
      current.postMessage(reply);
    };
  }

  window.addEventListener("message", onHello);
  return () => {
    window.removeEventListener("message", onHello);
    port?.close();
  };
}
