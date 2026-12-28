import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { type AddressInfo, createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { askClamav, readDefender } from "../src/virus.ts";

let folder: string;
const close: (() => void)[] = [];
beforeEach(async () => { folder = await mkdtemp(path.join(tmpdir(), "hiii-scan-")); });
afterEach(async () => { close.splice(0).forEach((f) => f()); await rm(folder, { recursive: true, force: true }); });

test("ClamAV's answer is read, and silence is not a pass", async () => {
  let reply = "stream: OK\0";
  const server = createServer((socket) => {
    let seen = Buffer.alloc(0);
    socket.on("data", (data) => {
      seen = Buffer.concat([seen, data]);
      if (seen.subarray(-4).equals(Buffer.alloc(4)) && seen.length > 14) socket.end(reply);
    });
    socket.on("error", () => {});
  }).listen(0, "127.0.0.1");
  close.push(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const address = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  const file = path.join(folder, "game.zip");
  await writeFile(file, "some bytes");
  expect(await askClamav(address, file)).toBe(false);
  reply = "stream: Eicar-Test-Signature FOUND\0";
  expect(await askClamav(address, file)).toBe(true);
  reply = "";
  await expect(askClamav(address, file)).rejects.toThrow();
  await expect(askClamav("127.0.0.1:1", file)).rejects.toThrow();
});

test("Defender's answer only counts when it is clear", () => {
  expect(readDefender(0, "Scan starting...\r\nScan finished.\r\nScanning C:\\x.zip found no threats.\r\n")).toBe(false);
  expect(readDefender(2, "Scanning C:\\x.zip found 1 threats.\r\n<=====LIST OF DETECTED THREATS=====>\r\nThreat : Virus:DOS/EICAR_Test_File\r\n")).toBe(true);
  // Exit code 2 is also used when the scan itself failed.
  expect(readDefender(2, "CmdTool: Failed with hr = 0x80508023. Check C:\\Temp\\MpCmdRun.log for more information")).toBeNull();
  expect(readDefender(0, "")).toBeNull();
  expect(readDefender("ENOENT", "")).toBeNull();
});
