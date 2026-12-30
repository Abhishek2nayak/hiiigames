import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";

/** Code to take along. With `file`, it can also be saved under that name. */
export function Code({ children, title, file }: { children: string; title?: string; file?: string }) {
  const [copied, setCopied] = useState(false);
  const text = children.trim();
  const copy = () => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  const save = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/html" }));
    Object.assign(document.createElement("a"), { href: url, download: file }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const tool = "flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-soft transition-colors hover:bg-white/10 hover:text-white";
  return (
    <figure className="overflow-hidden rounded-[18px] bg-[#0b0d17] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]">
      <figcaption className="flex items-center gap-1 border-b border-white/10 py-1.5 pr-1.5 pl-5 text-sm text-muted">
        <span className="mr-auto truncate font-mono text-[13px]">{title}</span>
        {file && <button type="button" className={tool} onClick={save}><Download size={15} aria-hidden />Download</button>}
        <button type="button" className={tool} onClick={copy}>{copied ? <Check size={15} className="text-good" aria-hidden /> : <Copy size={15} aria-hidden />}<span aria-live="polite">{copied ? "Copied" : "Copy"}</span></button>
      </figcaption>
      <pre tabIndex={0} className="max-h-[34rem] overflow-auto p-5 font-mono text-[13.5px] leading-[1.75]"><code>{text.split("\n").map((line, i) => <Line key={i} text={line} />)}</code></pre>
    </figure>
  );
}
/** Comments step back, and our own calls stand out. */
function Line({ text }: { text: string }) {
  const at = /(^|\s)(\/\/|<!--|#).*$/.exec(text)?.index ?? text.length;
  return <>{text.slice(0, at).split(/(\b(?:Hiii|hiii)(?:\.\w+)*)/).map((part, i) => (i % 2 ? <span key={i} className="text-sun">{part}</span> : part))}<span className="text-muted">{text.slice(at)}</span>{"\n"}</>;
}
