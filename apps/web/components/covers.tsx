import type { ReactNode } from "react";

/** Drawn covers for our own first games, until each has a finished picture (see design/ASSET-PROMPTS.md). */
const INK = "#17203a";
const CORAL = "#ff5a3c";
const SUN = "#ffb800";
const MINT = "#1fc7a0";
const CREAM = "#fff0d6";

const At = ({ x, y, s = 1, r = 0, children }: { x: number; y: number; s?: number; r?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>
);

function Trio({ lifts = [0, 0, 0] }: { lifts?: number[] }) {
  return [CORAL, SUN, MINT].map((color, i) => (
    <g key={color} transform={`translate(${(i - 1) * 66} 0)`}>
      <circle cy={-104 - lifts[i]!} r="20" fill={color} />
      <circle cx="-6" cy={-111 - lifts[i]!} r="5" fill="#fff" opacity=".35" />
      <rect x="-26" y="-78" width="52" height="78" rx="17" fill={color} />
      <circle cx="-9" cy="-53" r="4" fill={INK} /><circle cx="9" cy="-53" r="4" fill={INK} />
      <path d={lifts[i]! > 50 ? "M-5-38a5 6 0 0 0 10 0z" : "M-8-40q8 8 16 0"} fill={lifts[i]! > 50 ? INK : "none"} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    </g>
  ));
}

function Kite({ main, light, tail = CORAL }: { main: string; light: string; tail?: string }) {
  return (
    <>
      <path d="M0 44q-16 22 2 40t-4 42" fill="none" stroke={tail} strokeWidth="4" strokeLinecap="round" />
      <path d="M0-48 41 0 0 48-41 0z" fill={main} />
      <path d="M0-48 41 0H0zM0 48-41 0H0z" fill={light} />
      <path d="M0-48V48M-41 0Q0-26 41 0" fill="none" stroke={INK} strokeWidth="2" opacity=".55" />
      <path d="M0 46 13 62h-26z" fill={main} />
    </>
  );
}

function Runner() {
  return (
    <>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0-46-18-28l-20 8" stroke="#24345c" strokeWidth="13" />
        <path d="M0-46 20-30 14-6" stroke="#3a5194" strokeWidth="13" />
        <path d="M-40-22-46-14M14-6h12" stroke={CREAM} strokeWidth="9" />
        <path d="M-4-82-26-72-34-88" stroke="#a9693f" strokeWidth="10" />
      </g>
      <path d="M-16-92q18-10 32 2l2 44q-18 8-34 0z" fill={SUN} />
      <path d="M-17-70h34v9h-34z" fill={CORAL} />
      <path d="M8-82 28-70 40-84" fill="none" stroke="#b9764a" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6" cy="-112" r="20" fill="#b9764a" />
      <path d="M-14-112a20 20 0 0 1 38-9q-12 2-18-3-6 10-20 12z" fill={INK} />
      <circle cx="14" cy="-110" r="2.6" fill={INK} /><path d="M10-101q6 4 11-1" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </>
  );
}

function Cow() {
  return (
    <>
      <path d="M-52-14q-10-46 36-48h40q30 2 30 34V0h-94q-12 0-12-14z" fill="#f8f1e4" />
      <path d="M-6-62q26-2 28 14T2-36-6-62zM34-34q20-2 20 10v12q-20 2-20-22z" fill="#8b5e3c" />
      <rect x="-86" y="-72" width="42" height="42" rx="15" fill="#f8f1e4" />
      <rect x="-92" y="-48" width="32" height="21" rx="10" fill="#f2b8a4" />
      <circle cx="-84" cy="-38" r="2.4" fill={INK} /><circle cx="-73" cy="-38" r="2.4" fill={INK} />
      <path d="M-76-58h9M-58-58h8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M-80-70q-10-8-6-18 8 4 14 16zM-52-72q12-6 12-16-10 2-18 14z" fill="#d8c39a" />
      <path d="M-70-34q-20 20 26 14" fill="none" stroke={CORAL} strokeWidth="5" /><circle cx="-62" cy="-20" r="6" fill={SUN} />
    </>
  );
}

function Glass({ fill = "#b8692f" }: { fill?: string }) {
  return (
    <>
      <path d="M-15-44h30L11 0h-22z" fill="#e6f1f4" opacity=".9" />
      <path d="M-13.5-32h27L10.5-2h-21z" fill={fill} /><path d="M-13.5-32h27l-.5 5h-26z" fill="#e2a869" />
      <path d="M-7-40-5-6" stroke="#fff" strokeWidth="2.5" opacity=".6" strokeLinecap="round" />
    </>
  );
}

function Kettle() {
  return (
    <>
      <path d="M-24-52a26 26 0 0 1 52 0" fill="none" stroke="#5b6681" strokeWidth="7" />
      <path d="M-34 0q-10-46 20-52h32q30 6 20 52z" fill="#c4ccdb" /><path d="M-34 0q-10-46 20-52h6q-22 10-12 52z" fill="#e6ebf3" />
      <path d="M36-34 62-52l6 5L42-10z" fill="#a4aec2" /><rect x="-14" y="-60" width="32" height="9" rx="4" fill="#8a95ad" /><circle cx="2" cy="-63" r="5" fill={CORAL} />
    </>
  );
}

function Awning({ width, colors }: { width: number; colors: [string, string] }) {
  const count = Math.round(width / 26);
  const step = width / count;
  return Array.from({ length: count }, (_, i) => {
    const x = -width / 2 + i * step;
    return <path key={i} d={`M${x + (width / 2 - i * step) * 0.12} -34H${x + step + (width / 2 - (i + 1) * step) * 0.12}L${x + step} 0a${step / 2} ${step / 2} 0 0 1-${step} 0z`} fill={colors[i % 2]} />;
  });
}

function CarromBoard() {
  return (
    <>
      <rect x="-100" y="-100" width="200" height="200" rx="12" fill="#6d3a1f" /><rect x="-84" y="-84" width="168" height="168" rx="4" fill="#f0cf98" />
      {[0, 90, 180, 270].map((r) => (
        <g key={r} transform={`rotate(${r})`}>
          <path d="M-50 54H50M-50 66H50" stroke="#a9542f" strokeWidth="2" /><circle cx="-50" cy="60" r="6" fill="#d1492f" /><circle cx="50" cy="60" r="6" fill="#d1492f" />
          <circle cx="-74" cy="-74" r="11" fill="#22130b" />
        </g>
      ))}
      <circle r="24" fill="none" stroke="#a9542f" strokeWidth="2" />
    </>
  );
}
const Coin = ({ x, y, c, e }: { x: number; y: number; c: string; e: string }) => (
  <g transform={`translate(${x} ${y})`}><circle cy="2" r="10" fill="#5e3318" opacity=".4" /><circle r="10" fill={e} /><circle r="7.6" fill={c} /><circle r="4" fill="none" stroke={e} strokeWidth="1.4" /></g>
);
const COINS = (
  <>
    <Coin x={0} y={0} c={CORAL} e="#c23a21" /><Coin x={21} y={-4} c="#fdf3df" e="#d4bd90" /><Coin x={-20} y={-10} c="#2b3350" e="#161c30" />
    <Coin x={6} y={-24} c="#2b3350" e="#161c30" /><Coin x={-36} y={28} c="#fdf3df" e="#d4bd90" /><Coin x={44} y={-42} c="#fdf3df" e="#d4bd90" />
  </>
);

const Block = ({ x, y, c, s = 30 }: { x: number; y: number; c: string; s?: number }) => (
  <g transform={`translate(${x * s} ${y * s})`}><rect x="1" y="1" width={s - 2} height={s - 2} rx={s * 0.17} fill={c} /><rect x={s * 0.15} y={s * 0.14} width={s * 0.7} height={s * 0.14} rx={s * 0.07} fill="#fff" opacity=".35" /></g>
);
const SKY = "#4aa8ff";
const PINK = "#f0588a";
const STACK: [number, number, string][] = [
  [0, 3, CORAL], [1, 3, CORAL], [2, 3, SUN], [3, 3, SUN], [4, 3, MINT], [5, 3, MINT],
  [0, 2, CORAL], [1, 2, SKY], [2, 2, SKY], [3, 2, SUN], [5, 2, MINT], [1, 1, SKY], [2, 1, PINK], [3, 1, PINK], [5, 1, MINT], [2, 0, PINK],
];
const Stack = () => STACK.map(([x, y, c]) => <Block key={`${x}${y}`} x={x} y={y} c={c} />);

const Orange = ({ x, y, r = 14 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} fill="#f39a1d" /><g fill="#ffd684"><circle cx={-r * 0.4} cy={-r * 0.35} r={r * 0.15} /><circle cx={r * 0.3} cy={-r * 0.5} r={r * 0.13} /><circle cx={r * 0.45} cy={r * 0.2} r={r * 0.15} /><circle cx={-r * 0.2} cy={r * 0.4} r={r * 0.13} /></g></g>
);

function House({ w, h, color, lit = [0], door = false }: { w: number; h: number; color: string; lit?: number[]; door?: boolean }) {
  const columns = Math.floor((w - 20) / 52);
  const gap = w / columns;
  return (
    <>
      <rect x={-w / 2} y={-h} width={w} height={h} fill={color} /><rect x={-w / 2 - 6} y={-h - 10} width={w + 12} height="14" rx="3" fill="#000" opacity=".22" />
      {Array.from({ length: columns * Math.floor((h - 190) / 74 + 1) }, (_, i) => {
        const x = -w / 2 + gap * ((i % columns) + 0.5);
        const y = -h + 28 + Math.floor(i / columns) * 74;
        const on = lit.includes(i);
        return (
          <g key={i}>
            <rect x={x - 17} y={y} width="34" height="44" rx="4" fill={on ? "#ffd27a" : "#1a2444"} />
            <path d={`M${x} ${y}v44M${x - 17} ${y + 20}h34`} stroke={on ? "#d99a45" : "#2b3866"} strokeWidth="3" />
            <rect x={x - 22} y={y + 44} width="44" height="6" rx="2" fill="#000" opacity=".25" />
          </g>
        );
      })}
      {door && <><rect x="-22" y="-74" width="44" height="74" rx="4" fill="#1a2444" /><circle cx="12" cy="-36" r="3" fill={SUN} /></>}
    </>
  );
}

// ---------------------------------------------------------------- covers, 480 x 360

const covers: Record<string, ReactNode> = {
  "lane-rush": (
    <>
      <path fill="#26416f" d="M0 0h480v360H0z" /><circle cx="400" cy="66" r="30" fill="#ffe0a3" />
      <At x={70} y={300}><House w={150} h={250} color="#2f7390" lit={[1, 2]} /></At><At x={226} y={300}><House w={150} h={214} color="#a7513f" lit={[0]} /></At><At x={392} y={300}><House w={170} h={184} color="#4f7f5c" lit={[1]} /></At>
      <path fill="#3a4a6e" d="M0 292h480v68H0z" /><path stroke="#6e80a8" strokeWidth="7" strokeDasharray="54 34" d="M0 336h480" />
      <path d="M46 214h52M30 238h48M56 262h40" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".4" />
      <At x={186} y={248} s={1.35} r={-6}><Runner /></At><At x={386} y={306} s={1.05}><Cow /></At>
      {[[286, 118], [326, 100], [366, 112]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="15" fill={SUN} /><circle cx={x} cy={y} r="9" fill="#dd9300" /></g>)}
    </>
  ),
  carrom: (
    <>
      <path fill="#2b5a52" d="M0 0h480v360H0z" /><path fill="#244d46" d="M0 60h480v24H0zM0 156h480v24H0zM0 252h480v24H0z" />
      <At x={250} y={196} s={1.62} r={-14}><CarromBoard />{COINS}<path d="M12 60-4 14" stroke={INK} strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" /><Coin x={14} y={64} c={SKY} e="#1f6fbd" /></At>
    </>
  ),
  "tea-stop": (
    <>
      <path fill="#7c2c22" d="M0 0h480v360H0z" /><path fill="#ffcf73" d="M0 66h480v170H0z" /><path stroke="#d39a48" strokeWidth="8" d="M0 132h480" />
      {[24, 60, 96, 366, 402, 438].map((x, i) => <rect key={x} x={x} y="92" width="26" height="38" rx="5" fill={[CORAL, MINT, SKY, CREAM, CORAL, MINT][i]} />)}
      <path fill="#96552f" d="M0 256h480v104H0z" /><path fill="#c07a43" d="M0 238h480v22H0z" /><path d="M60 276v84M140 276v84M220 276v84M300 276v84M380 276v84" stroke="#7d4425" strokeWidth="5" />
      <At x={166} y={242} s={1.9}><Kettle /></At><At x={330} y={242} s={1.75}><Glass /></At><At x={396} y={242} s={1.75}><Glass /></At>
      <path d="M326 146q-12-14 0-28t0-28M394 146q-12-14 0-28t0-28" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".75" />
      <At x={240} y={44} s={1.35}><Awning width={400} colors={[CORAL, CREAM]} /></At>
    </>
  ),
  "kite-fight": (
    <>
      <path fill="#ff9670" d="M0 0h480v360H0z" /><path fill="#ffb27a" d="M0 130h480v230H0z" /><circle cx="150" cy="232" r="66" fill="#ffe6a9" />
      <g fill="#ffd2a2"><rect x="300" y="66" width="150" height="28" rx="14" /><rect x="336" y="48" width="70" height="34" rx="17" /><rect x="22" y="92" width="120" height="24" rx="12" /></g>
      <path d="M288 164Q240 280 90 360M112 128q-30 120-80 232M412 236q-30 70-40 124" fill="none" stroke="#fff" strokeWidth="2.4" />
      <At x={288} y={146} s={1.75} r={12}><Kite main={SUN} light="#fff0b8" /></At><At x={112} y={116} s={0.85} r={-14}><Kite main={PINK} light="#ffd0de" tail={PINK} /></At><At x={414} y={212} s={0.75} r={18}><Kite main="#2f62f0" light="#a9c4ff" tail="#2f62f0" /></At>
      <path fill="#19305f" d="M0 318h70v-26h54v26h92v-40h64v40h84v-22h60v22h56v42H0z" /><g fill="#ffc863"><path d="M16 330h14v16H16zM140 330h14v16h-14zM232 296h14v16h-14zM330 330h14v16h-14zM440 330h14v16h-14z" /></g>
    </>
  ),
  "block-party": (
    <>
      <path fill="#1c3f9e" d="M0 0h480v360H0z" /><path fill="#183589" d="M0 0h480v44H0zM0 88h480v44H0zM0 176h480v44H0zM0 264h480v44H0z" />
      <g transform="translate(96 116) scale(1.6)"><Stack /></g>
      <g transform="translate(296 66) rotate(9) scale(1.6)"><Block x={0} y={0} c={SUN} /><Block x={1} y={0} c={SUN} /><Block x={2} y={0} c={SUN} /><Block x={1} y={1} c={SUN} /></g>
      <path fill="#102766" d="M0 308h480v52H0z" />
    </>
  ),
  "five-letters": (
    <>
      <path fill="#1f2a55" d="M0 0h480v360H0z" />
      {["CHAIR", "BREAD"].map((word, row) => [...word].map((letter, i) => {
        const state = [["#141c3c", "#33406f", SUN, "#33406f", "#141c3c"], [SUN, "#141c3c", "#33406f", MINT, MINT]][row]![i]!;
        return <g key={word + i} transform={`translate(${68 + i * 86} ${66 + row * 86})`}><rect x="-38" y="-38" width="76" height="76" rx="13" fill={state} /><text y="17" textAnchor="middle" fontSize="48" fill={state === SUN ? INK : "#fff"} style={{ fontFamily: "var(--font-display)" }}>{letter}</text></g>;
      }))}
      {[..."GAMES"].map((letter, i) => (
        <g key={i} transform={`translate(${68 + i * 86} ${272 + (i % 2 ? -6 : 6)}) rotate(${i % 2 ? 4 : -4})`}><rect x="-40" y="-40" width="80" height="80" rx="15" fill={MINT} /><text y="18" textAnchor="middle" fontSize="50" fill="#fff" style={{ fontFamily: "var(--font-display)" }}>{letter}</text></g>
      ))}
    </>
  ),
  "snake-snack": (
    <>
      <path fill="#1c5140" d="M0 0h480v360H0z" />
      <g fill="#226149">{Array.from({ length: 48 }, (_, i) => (((i % 8) + Math.floor(i / 8)) % 2 ? <path key={i} d={`M${(i % 8) * 60} ${Math.floor(i / 8) * 60}h60v60h-60z`} /> : null))}</g>
      <path d="M30 330h180v-90H90v-90h180v120h120" fill="none" stroke="#3fa455" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 330h180v-90H90v-90h180v120h110" fill="none" stroke={SUN} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 29" />
      <rect x="348" y="236" width="88" height="68" rx="33" fill="#5fcb74" /><circle cx="404" cy="254" r="11" fill="#fff" /><circle cx="404" cy="286" r="11" fill="#fff" /><circle cx="408" cy="254" r="5" fill={INK} /><circle cx="408" cy="286" r="5" fill={INK} />
      <path d="M436 270h18l10-8m-10 8 10 8" fill="none" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
      <Orange x={390} y={90} r={32} /><Orange x={330} y={64} r={22} /><Orange x={90} y={62} r={22} />
    </>
  ),
  "three-dots": (
    <>
      <path fill="#1b2747" d="M0 0h480v360H0z" /><path fill="#223159" d="M0 236h480v124H0z" />
      <path d="M118 178v-34M240 222v-10M362 178V96" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 14" opacity=".4" />
      <At x={240} y={352} s={1.85}><Trio lifts={[38, 8, 62]} /></At>
    </>
  ),
};

export const hasArt = (slug: string) => slug in covers;
export const CoverArt = ({ slug, className }: { slug: string; className?: string }) => (
  <svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">{covers[slug]}</svg>
);

