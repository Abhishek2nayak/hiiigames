import path from "node:path";
/** One line of the report that the developer and the reviewer read. */
export type Finding = { level: "error" | "warning" | "pass"; message: string };

const MINERS = /coinhive|coin-?imp|cryptonight|cryptoloot|webminerpool|stratum\+tcp/i;
const URLS = /https?:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi;
/** Addresses that appear in almost every engine build without being requested. */
const HARMLESS = /(^|\.)(w3\.org|github\.com|mozilla\.org|unity3d\.com|unity\.com|godotengine\.org|opensource\.org|example\.com|npmjs\.com|apache\.org)$/i;
const TRACKERS = /google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|doubleclick\.net|googlesyndication\.com|hotjar\.com|mixpanel\.com/i;
/** Code run through a tool whose only purpose is to make it unreadable. Normal minified code does not match. */
const PACKED = /eval\(function\(p,a,c,k,e|eval\(\s*(?:window\.)?atob\(|new Function\(\s*(?:window\.)?atob\(/;
const SCRAMBLED = /\b_0x[a-f0-9]{4,6}\b/g;
const ASKS_FOR_DATA = /type\s*=\s*["']?(?:password|email|tel)\b/i;

const PROGRAMS: [name: string, start: number[]][] = [
  ["Windows program", [0x4d, 0x5a, 0x90]], ["Linux program", [0x7f, 0x45, 0x4c, 0x46]],
  ["Mac program", [0xcf, 0xfa, 0xed, 0xfe]], ["Mac program", [0xce, 0xfa, 0xed, 0xfe]], ["script for a computer", [0x23, 0x21, 0x2f]],
];
const MEDIA = new Set("png jpg jpeg gif webp avif ico mp3 ogg wav m4a mp4 webm woff woff2 ttf otf".split(" "));

/** Set by the first bytes, because a file's name says nothing about what is in it. */
export function disguise(name: string, start: Buffer): string | null {
  const program = PROGRAMS.find(([, bytes]) => bytes.every((b, i) => start[i] === b));
  if (program) return `"${name}" is a ${program[0]}. Only files a browser needs are allowed.`;
  const text = start.subarray(0, 64).toString("latin1").trimStart().toLowerCase();
  if (MEDIA.has(path.extname(name).slice(1).toLowerCase()) && /^<(!doctype|html|script|svg|\?xml)/.test(text)) {
    return `"${name}" is a web page pretending to be a media file.`;
  }
  return null;
}

/** Reads the code of one upload, file by file, and sums it up for the developer and the reviewer. */
export function createInspector() {
  const hosts = new Set<string>();
  const scrambled: string[] = [];
  const asks: string[] = [];
  let tracking = false;
  let usesSdk = false;
  let index = "";

  return {
    /** Returns a reason to refuse the upload, or null. */
    read(name: string, source: string): string | null {
      if (MINERS.test(source)) return `"${name}" contains crypto mining code.`;
      if (name === "index.html") index = source;
      if (source.includes("/_hiii/sdk/")) usesSdk = true;
      if (TRACKERS.test(source)) tracking = true;
      if (PACKED.test(source) || (source.match(SCRAMBLED)?.length ?? 0) > 100) scrambled.push(name);
      if (ASKS_FOR_DATA.test(source)) asks.push(name);
      for (const [, host] of source.matchAll(URLS)) if (host && !HARMLESS.test(host) && hosts.size < 12) hosts.add(host.toLowerCase());
      return null;
    },
    summary(files: Set<string>, bytes: number): Finding[] {
      const wanted = [...index.matchAll(/<(?:script|link|img|audio|video|source)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"'?#]+)/gi)].map((m) => m[1]!)
        .filter((url) => !/^(?:[a-z]+:|\/\/|\/_hiii\/)/i.test(url));
      const absolute = wanted.filter((url) => url.startsWith("/"));
      const missing = wanted.filter((url) => !url.startsWith("/") && !files.has(path.posix.normalize(url.replaceAll("%20", " ")).toLowerCase()));
      const check = (problem: string | false, fine: string): Finding => (problem ? { level: "warning", message: problem } : { level: "pass", message: fine });
      const list = (names: string[]) => names.slice(0, 5).join(", ");
      return [
        { level: "pass", message: "Every file is a type that browsers use, and none is a hidden program" },
        { level: "pass", message: "No crypto mining code" },
        check(absolute.length > 0 && `index.html asks for files from the top of the site, which will not load. Remove the first slash: ${list(absolute)}`, "Files are addressed relative to index.html"),
        check(missing.length > 0 && `index.html asks for files that are not in the ZIP: ${list(missing)}`, "Everything index.html asks for is in the ZIP"),
        check(hosts.size > 0 && `The code mentions other websites, and requests to them are blocked: ${[...hosts].join(", ")}`, "No other websites in the code"),
        check(tracking && "The code contains a tracker or an ad network. The rules do not allow those, so please remove it", "No trackers or ad networks"),
        check(scrambled.length > 0 && `Some code is scrambled so that nobody can read it. A reviewer will ask for the readable version: ${list(scrambled)}`, "The code is not scrambled"),
        check(asks.length > 0 && `There is a field for a password, email or phone number. Games may not ask players for those: ${list(asks)}`, "Does not ask players for personal details"),
        check(bytes > 50 * 1024 ** 2 && "Larger than 50 MB. Many players on phones will leave before it has loaded", "Small enough to open on a phone"),
        check(!usesSdk && "The hiiigames SDK was not found. Without it, saves stay on one device and we cannot tell when your game has loaded", "The hiiigames SDK is connected"),
      ];
    },
  };
}
