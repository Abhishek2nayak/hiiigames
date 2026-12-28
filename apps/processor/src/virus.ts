import { execFile } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { createConnection } from "node:net";
import path from "node:path";

/** Looks at one ZIP. True when it holds something harmful. No clear answer is an error, never a pass. */
export type Scan = { name: string; scan: (file: string) => Promise<boolean> };

const defender = path.join(process.env.ProgramFiles ?? "C:/Program Files", "Windows Defender/MpCmdRun.exe");

/** ClamAV when its address is set, otherwise the Microsoft Defender that comes with Windows. */
export function findScanner(clamav = process.env.CLAMAV ?? ""): Scan {
  if (clamav) return { name: "ClamAV", scan: (file) => askClamav(clamav, file) };
  if (process.platform === "win32" && existsSync(defender)) return { name: "Microsoft Defender", scan: askDefender };
  throw new Error("There is no antivirus. Set CLAMAV to the host:port of a ClamAV server");
}

/** Defender looks inside ZIPs. It only reports, and leaves the file to us. */
export function askDefender(file: string): Promise<boolean> {
  return new Promise((resolve, reject) =>
    execFile(defender, ["-Scan", "-ScanType", "3", "-File", path.resolve(file), "-DisableRemediation"], { timeout: 5 * 60_000, windowsHide: true }, (error, output) => {
      const answer = readDefender(error ? error.code : 0, output);
      if (answer === null) reject(new Error(`Microsoft Defender gave no clear answer (${error?.code ?? 0}): ${output.trim().slice(-300)}`));
      else resolve(answer);
    }));
}
/** Exit code 2 means "found something", but also "could not scan". Only the text tells which. */
export function readDefender(code: unknown, output: string): boolean | null {
  if (code === 0 && /found no threats/i.test(output)) return false;
  if (code === 2 && /found [1-9]\d* threat|^\s*Threat\s*:/im.test(output)) return true;
  return null;
}

/** Sends a file to a ClamAV server (clamd). */
export async function askClamav(address: string, file: string): Promise<boolean> {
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
