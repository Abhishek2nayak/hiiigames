import { useSettings } from "@/lib/settings";
import { C, Doc } from "@/components/docs";

const LIMITS: [string, string][] = [
  ["ZIP", "20 MB"], ["Unpacked", "250 MB"], ["One file", "95 MB"], ["Number of files", "1,500"], ["Uploads", "20 a day"], ["All games of a studio", "1 GB"], ["Saves of one player", "200 KB"], ["Cover", "640 by 480 pixels or more, up to 5 MB"],
];

export default function RequirementsPage() {
  const { siteOrigin } = useSettings();
  return (
    <Doc id="requirements">
      <h2>Limits</h2>
      <dl className="mt-5 grid gap-px overflow-hidden rounded-[20px] bg-white/10 sm:grid-cols-2">{LIMITS.map(([name, value]) => <div key={name} className="bg-[#131624] px-5 py-4"><dt className="text-soft">{name}</dt><dd className="font-display text-2xl">{value}</dd></div>)}</dl>
      <p>Smaller is better. Many players are on a phone, and each second of loading makes some of them leave. The first screen of a good browser game needs less than 5 MB.</p>
      <h2>Files</h2>
      <ul>
        <li><C>index.html</C> at the top of the ZIP, or inside one folder that holds everything.</li>
        <li>Names with letters, numbers, spaces, dots, dashes and underscores. Large and small letters have to match exactly: <C>Hero.png</C> is not <C>hero.png</C>.</li>
        <li>Pages, code, pictures, sound, video, fonts, WebAssembly and the data files of the usual engines. Programs, PDFs and ZIPs inside the ZIP are refused.</li>
        <li>Relative addresses, such as <C>img/hero.png</C>. A slash at the start does not work.</li>
      </ul>
      <h2>What works in the game's frame</h2>
      <p>Each game runs on an address of its own, closed off from the rest of the site.</p>
      <ul>
        <li><strong>Works:</strong> WebGL, WebAssembly, web workers, sound, gamepads, fullscreen, pointer lock, <C>localStorage</C> and IndexedDB.</li>
        <li><strong>Blocked:</strong> every request to another website, pop-ups, links to other pages, service workers, and the camera, microphone and location.</li>
        <li><strong>Not yet:</strong> browser threads (<C>SharedArrayBuffer</C>) and online multiplayer over your own server.</li>
      </ul>
      <h2>What the check looks at</h2>
      <p>First an antivirus program reads the ZIP. Then these are refused:</p>
      <ul>
        <li>A damaged ZIP, one with a password, or one with links to other places</li>
        <li>File types that a browser does not use, and programs that pretend to be a picture</li>
        <li>Crypto mining</li>
      </ul>
      <p>These come back as notes, and a reviewer sees them too:</p>
      <ul>
        <li>Files that <C>index.html</C> asks for and that are missing, or start with a slash</li>
        <li>Addresses of other websites, trackers and ad networks</li>
        <li>Code that was scrambled to hide what it does. Normal minified code is fine</li>
        <li>Fields for passwords, email addresses or phone numbers</li>
        <li>More than 50 MB unpacked, or no SDK</li>
      </ul>
      <h2>Content</h2>
      <p>Children play here. Read the <a href={`${siteOrigin}/rules`}>content rules</a> before you upload: no gambling, no sexual content, no realistic gore, nothing you do not have the rights to, and no collecting of personal data.</p>
    </Doc>
  );
}
