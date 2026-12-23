import { createReadStream } from "node:fs";
import { createConnection } from "node:net";

/** Sends a file to a ClamAV server (clamd). True when it recognises something harmful. */
export async function scanForViruses(address: string, file: string): Promise<boolean> {
  const [host = "", port] = address.split(":");
  const socket = createConnection({ host, port: Number(port ?? 3310) });
  socket.setTimeout(120_000, () => socket.destroy(new Error("ClamAV did not answer in time")));
  const answer = new Promise<string>((resolve, reject) => {
    let text = "";
    socket.on("data", (data) => (text += data.toString()));
    socket.on("close", () => resolve(text));
    socket.on("error", reject);
  });
  answer.catch(() => {}); // Handled below, once everything has been sent.
  const send = (data: Uint8Array | string) => new Promise<void>((resolve, reject) => socket.write(data, (error) => (error ? reject(error) : resolve())));
  try {
    await send("zINSTREAM\0");
    for await (const chunk of createReadStream(file) as AsyncIterable<Buffer>) {
      const length = Buffer.alloc(4);
      length.writeUInt32BE(chunk.length);
      await send(Buffer.concat([length, chunk]));
    }
    await send(Buffer.alloc(4));
    const text = await answer;
    if (/\bFOUND\b/.test(text)) return true;
    if (/\bOK\b/.test(text)) return false;
    throw new Error(`ClamAV answered "${text.trim()}"`);
  } finally {
    socket.destroy();
  }
}
