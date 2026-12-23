import type { ReactNode } from "react";

/**
 * Our own artwork: the objects below are drawn once and used both on the game covers and
 * in the street on the home page. Every object stands on y = 0 and is centred on x = 0.
 */
const INK = "#17203a";
const CORAL = "#ff5a3c";
const SUN = "#ffb800";
const MINT = "#1fc7a0";
const CREAM = "#fff0d6";

const At = ({ x, y, s = 1, r = 0, children }: { x: number; y: number; s?: number; r?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>
);

export function Trio({ lifts = [0, 0, 0] }: { lifts?: number[] }) {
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

export function Kite({ main, light, tail = CORAL }: { main: string; light: string; tail?: string }) {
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

export function Runner() {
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

export function Cow() {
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

export function Glass({ fill = "#b8692f" }: { fill?: string }) {
  return (
    <>
      <path d="M-15-44h30L11 0h-22z" fill="#e6f1f4" opacity=".9" />
      <path d="M-13.5-32h27L10.5-2h-21z" fill={fill} /><path d="M-13.5-32h27l-.5 5h-26z" fill="#e2a869" />
      <path d="M-7-40-5-6" stroke="#fff" strokeWidth="2.5" opacity=".6" strokeLinecap="round" />
    </>
  );
}

export function Kettle() {
  return (
    <>
      <path d="M-24-52a26 26 0 0 1 52 0" fill="none" stroke="#5b6681" strokeWidth="7" />
      <path d="M-34 0q-10-46 20-52h32q30 6 20 52z" fill="#c4ccdb" /><path d="M-34 0q-10-46 20-52h6q-22 10-12 52z" fill="#e6ebf3" />
      <path d="M36-34 62-52l6 5L42-10z" fill="#a4aec2" /><rect x="-14" y="-60" width="32" height="9" rx="4" fill="#8a95ad" /><circle cx="2" cy="-63" r="5" fill={CORAL} />
    </>
  );
}

export function Awning({ width, colors }: { width: number; colors: [string, string] }) {
  const count = Math.round(width / 26);
  const step = width / count;
  return Array.from({ length: count }, (_, i) => {
    const x = -width / 2 + i * step;
    return <path key={i} d={`M${x + (width / 2 - i * step) * 0.12} -34H${x + step + (width / 2 - (i + 1) * step) * 0.12}L${x + step} 0a${step / 2} ${step / 2} 0 0 1-${step} 0z`} fill={colors[i % 2]} />;
  });
}

function ChaiStall() {
  return (
    <>
      <path d="M-96-168h8V0h-8zM88-168h8V0h-8z" fill="#5a3420" />
      <rect x="-88" y="-150" width="176" height="92" fill="#ffcf73" />
      <path d="M-88-112H88" stroke="#c98a3c" strokeWidth="5" />
      {[-70, -50, -30, 44, 64].map((x, i) => <rect key={x} x={x} y="-134" width="14" height="20" rx="3" fill={[CORAL, MINT, CREAM, "#4aa8ff", CORAL][i]} />)}
      <g transform="translate(6 -58)">
        <path d="M-26 0v-26q26-18 52 0V0z" fill={MINT} /><circle cy="-46" r="19" fill="#a9693f" />
        <path d="M-19-50a19 19 0 0 1 38 0q-18-6-38 0z" fill={CREAM} /><circle cx="-7" cy="-44" r="2.4" fill={INK} /><circle cx="7" cy="-44" r="2.4" fill={INK} />
        <path d="M-9-36q9-7 18 0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
      <rect x="-104" y="-60" width="208" height="60" rx="4" fill="#96552f" /><rect x="-110" y="-66" width="220" height="12" rx="4" fill="#c07a43" />
      <path d="M-70-44V0M-35-44V0M0-44V0M35-44V0M70-44V0" stroke="#7d4425" strokeWidth="3" />
      <At x={-58} y={-66} s={0.72}><Kettle /></At>
      <At x={46} y={-66} s={0.6}><Glass /></At><At x={68} y={-66} s={0.6}><Glass /></At>
      <path d="M-60-122q-8-10 0-20t0-20M-46-120q-8-10 0-20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <g transform="translate(0 -164)"><Awning width={216} colors={[CORAL, CREAM]} /></g>
    </>
  );
}

export function CarromBoard() {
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
    <Coin x={0} y={0} c={CORAL} e="#c23a21" /><Coin x={21} y={-4} c="#fdf3df" e="#d4bd90" /><Coin x={-20} y={-10} c="#423a49" e="#1f1a26" />
    <Coin x={6} y={-24} c="#423a49" e="#1f1a26" /><Coin x={-36} y={28} c="#fdf3df" e="#d4bd90" /><Coin x={44} y={-42} c="#fdf3df" e="#d4bd90" />
  </>
);

const LETTERS = [["S", MINT], ["H", "#33406f"], ["A", SUN], ["B", "#33406f"], ["D", MINT]] as const;
function Tiles({ size = 44 }: { size?: number }) {
  return LETTERS.map(([letter, color], i) => (
    <g key={i} transform={`translate(${(i - 2) * (size + 6)} 0)`}>
      <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.18} fill={color} />
      <text y={size * 0.22} textAnchor="middle" fontSize={size * 0.62} fontWeight="600" fill={color === SUN ? INK : "#fff"} style={{ fontFamily: "var(--font-display)" }}>{letter}</text>
    </g>
  ));
}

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

export function Snake() {
  return (
    <>
      <path d="M-6-30q-34-26 2-50t2-54" fill="none" stroke="#3fa455" strokeWidth="27" strokeLinecap="round" />
      <path d="M-6-30q-34-26 2-50t2-54" fill="none" stroke={SUN} strokeWidth="8" strokeLinecap="round" strokeDasharray="1 17" />
      <path d="M-26-140q-10-40 26-42t30 40q-2 22-28 22t-28-20z" fill="#5fcb74" />
      <circle cx="-10" cy="-152" r="7.5" fill="#fff" /><circle cx="14" cy="-152" r="7.5" fill="#fff" /><circle cx="-8" cy="-151" r="3.6" fill={INK} /><circle cx="16" cy="-151" r="3.6" fill={INK} />
      <path d="M-6-134q8 7 17 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" /><path d="M4-130v10l-5 7m5-7 5 7" fill="none" stroke={CORAL} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M-52-42h104L42-4q-42 10-84 0z" fill="#c98b4a" /><path d="M-48-28q48 12 96 0M-45-14q45 12 90 0" stroke="#9c6430" strokeWidth="4" fill="none" />
      <ellipse cy="-42" rx="54" ry="10" fill="#e0a764" />
    </>
  );
}
const Laddoo = ({ x, y, r = 14 }: { x: number; y: number; r?: number }) => (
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
  "gali-rush": (
    <>
      <path fill="#26416f" d="M0 0h480v360H0z" /><circle cx="400" cy="66" r="30" fill="#ffe0a3" />
      <At x={70} y={300}><House w={150} h={250} color="#2f7390" lit={[1, 2]} /></At><At x={226} y={300}><House w={150} h={214} color="#a7513f" lit={[0]} /></At><At x={392} y={300}><House w={170} h={184} color="#4f7f5c" lit={[1]} /></At>
      <path fill="#463f58" d="M0 292h480v68H0z" /><path stroke="#6d6483" strokeWidth="7" strokeDasharray="54 34" d="M0 336h480" />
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
  "chai-tapri": (
    <>
      <path fill="#7c2c22" d="M0 0h480v360H0z" /><path fill="#ffcf73" d="M0 66h480v170H0z" /><path stroke="#d39a48" strokeWidth="8" d="M0 132h480" />
      {[24, 60, 96, 366, 402, 438].map((x, i) => <rect key={x} x={x} y="92" width="26" height="38" rx="5" fill={[CORAL, MINT, SKY, CREAM, CORAL, MINT][i]} />)}
      <path fill="#96552f" d="M0 256h480v104H0z" /><path fill="#c07a43" d="M0 238h480v22H0z" /><path d="M60 276v84M140 276v84M220 276v84M300 276v84M380 276v84" stroke="#7d4425" strokeWidth="5" />
      <At x={166} y={242} s={1.9}><Kettle /></At><At x={330} y={242} s={1.75}><Glass /></At><At x={396} y={242} s={1.75}><Glass /></At>
      <path d="M326 146q-12-14 0-28t0-28M394 146q-12-14 0-28t0-28" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".75" />
      <At x={240} y={44} s={1.35}><Awning width={400} colors={[CORAL, CREAM]} /></At>
    </>
  ),
  patang: (
    <>
      <path fill="#ff9670" d="M0 0h480v360H0z" /><path fill="#ffb27a" d="M0 130h480v230H0z" /><circle cx="150" cy="232" r="66" fill="#ffe6a9" />
      <g fill="#ffd2a2"><rect x="300" y="66" width="150" height="28" rx="14" /><rect x="336" y="48" width="70" height="34" rx="17" /><rect x="22" y="92" width="120" height="24" rx="12" /></g>
      <path d="M288 164Q240 280 90 360M112 128q-30 120-80 232M412 236q-30 70-40 124" fill="none" stroke="#fff" strokeWidth="2.4" />
      <At x={288} y={146} s={1.75} r={12}><Kite main={SUN} light="#fff0b8" /></At><At x={112} y={116} s={0.85} r={-14}><Kite main={PINK} light="#ffd0de" tail={PINK} /></At><At x={414} y={212} s={0.75} r={18}><Kite main="#7b57c0" light="#dccbf5" tail="#7b57c0" /></At>
      <path fill="#69304a" d="M0 318h70v-26h54v26h92v-40h64v40h84v-22h60v22h56v42H0z" /><g fill="#ffc863"><path d="M16 330h14v16H16zM140 330h14v16h-14zM232 296h14v16h-14zM330 330h14v16h-14zM440 330h14v16h-14z" /></g>
    </>
  ),
  "block-mela": (
    <>
      <path fill="#33286a" d="M0 0h480v360H0z" /><path fill="#2a2058" d="M0 0h480v44H0zM0 88h480v44H0zM0 176h480v44H0zM0 264h480v44H0z" />
      <g transform="translate(96 116) scale(1.6)"><Stack /></g>
      <g transform="translate(296 66) rotate(9) scale(1.6)"><Block x={0} y={0} c={SUN} /><Block x={1} y={0} c={SUN} /><Block x={2} y={0} c={SUN} /><Block x={1} y={1} c={SUN} /></g>
      <path fill="#211947" d="M0 308h480v52H0z" />
    </>
  ),
  shabd: (
    <>
      <path fill="#1f2a55" d="M0 0h480v360H0z" />
      {["CHAIR", "BREAD"].map((word, row) => [...word].map((letter, i) => {
        const state = [["#141c3c", "#33406f", SUN, "#33406f", "#141c3c"], [SUN, "#141c3c", "#33406f", MINT, MINT]][row]![i]!;
        return <g key={word + i} transform={`translate(${68 + i * 86} ${66 + row * 86})`}><rect x="-38" y="-38" width="76" height="76" rx="13" fill={state} /><text y="17" textAnchor="middle" fontSize="48" fontWeight="600" fill={state === SUN ? INK : "#fff"} style={{ fontFamily: "var(--font-display)" }}>{letter}</text></g>;
      }))}
      <g transform="translate(240 272) scale(1.72) rotate(-2)"><Tiles size={46} /></g>
    </>
  ),
  saanp: (
    <>
      <path fill="#1c5140" d="M0 0h480v360H0z" />
      <g fill="#226149">{Array.from({ length: 48 }, (_, i) => (((i % 8) + Math.floor(i / 8)) % 2 ? <path key={i} d={`M${(i % 8) * 60} ${Math.floor(i / 8) * 60}h60v60h-60z`} /> : null))}</g>
      <path d="M30 330h180v-90H90v-90h180v120h120" fill="none" stroke="#3fa455" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 330h180v-90H90v-90h180v120h110" fill="none" stroke={SUN} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 29" />
      <rect x="348" y="236" width="88" height="68" rx="33" fill="#5fcb74" /><circle cx="404" cy="254" r="11" fill="#fff" /><circle cx="404" cy="286" r="11" fill="#fff" /><circle cx="408" cy="254" r="5" fill={INK} /><circle cx="408" cy="286" r="5" fill={INK} />
      <path d="M436 270h18l10-8m-10 8 10 8" fill="none" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
      <Laddoo x={390} y={90} r={32} /><Laddoo x={330} y={64} r={22} /><Laddoo x={90} y={62} r={22} />
    </>
  ),
  "teen-dot": (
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

// ---------------------------------------------------------------- the street, 1600 x 620

function Door({ slug, title, x, y, sign, width, live, children }: { slug: string; title: string; x: number; y: number; sign: number; width: number; live: Set<string>; children: ReactNode }) {
  const art = (
    <g transform={`translate(${x} ${y})`}>
      <g className="door-art">{children}</g>
      {live.has(slug) && (
        <g transform={`translate(0 ${sign})`} className="door-sign">
          <rect x={-width / 2} y="-19" width={width} height="38" rx="8" />
          <text y="7" textAnchor="middle" fontSize="21" fontWeight="600" style={{ fontFamily: "var(--font-display)" }}>{title}</text>
        </g>
      )}
    </g>
  );
  // A game that is switched off stays as scenery.
  return live.has(slug) ? <a href={`/game/${slug}`} aria-label={`Play ${title}`} className="door">{art}</a> : art;
}

export function Street({ live, className }: { live: Set<string>; className?: string }) {
  return (
    <svg viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice" className={className} role="group" aria-label="A street where every door is a game">
      <path fill="#18213f" d="M0-400h1600V620H0z" /><path fill="#1f2b52" d="M0 150q400-50 800 0t800-20v490H0z" /><path fill="#33376a" d="M0 250q420-40 800 4t800-14v380H0z" /><path fill="#69507a" d="M0 330q420-30 800 0t800-10v300H0z" /><path fill="#b9666a" d="M0 392q420-20 800 0t800-6v240H0z" />
      <g fill="#fff" opacity=".7">{[[90, 40], [210, 96], [660, 34], [770, 90], [900, 30], [1010, 116], [1130, 44], [1290, 92], [1530, 40], [1420, 130], [560, 120], [360, 20]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1.8 : 2.8} />)}</g>
      <circle cx="1480" cy="86" r="34" fill="#ffe2a8" /><circle cx="1494" cy="76" r="30" fill="#18213f" />
      <path fill="#2a2a55" d="M0 380h60v-40h70v24h90v-60h64v80h110v-46h80v30h120v-70h76v50h100v-34h90v64h110v-90h74v60h120v-30h88v56h96v-74h80v60h106v-34h106v300H0z" />
      {/* Houses behind the shops */}
      <At x={110} y={548}><House w={230} h={286} color="#2c6d88" lit={[1, 4]} /></At><At x={372} y={548}><House w={262} h={330} color="#96493a" lit={[0, 6, 7]} /></At>
      <At x={650} y={548}><House w={262} h={262} color="#467353" lit={[2]} /></At><At x={930} y={548}><House w={272} h={318} color="#7b4d7c" lit={[1, 5, 8]} /></At>
      <At x={1206} y={548}><House w={252} h={272} color="#a86f33" lit={[0, 3]} /></At><At x={1482} y={548}><House w={264} h={330} color="#336a86" lit={[2, 4, 9]} /></At>
      {/* Lights across the street */}
      <path d="M0 238q190 74 372 4t420 26 420-20 388-10" fill="none" stroke="#0f162c" strokeWidth="3" />
      {[[60, 257], [130, 270], [200, 275], [270, 269], [340, 254], [440, 233], [510, 235], [580, 243], [650, 254], [720, 263], [790, 268], [870, 268], [950, 262], [1030, 254], [1110, 248], [1190, 247], [1270, 246], [1350, 246], [1430, 245], [1510, 242]].map(([x, y], i) => <circle key={x} cx={x} cy={y! + 9} r="7" fill={[SUN, CORAL, "#fff0c4", MINT][i % 4]} />)}
      {/* Pavement and road, ending in the page color */}
      <path fill="#56506f" d="M0 540h1600v22H0z" /><path fill="#2a2d45" d="M0 560h1600v60H0z" /><path stroke="#4a4e6e" strokeWidth="5" strokeDasharray="60 44" d="M0 594h1600" />

      <Door slug="patang" title="Patang" x={1120} y={118} sign={104} width={92} live={live}>
        <path d="M0 0Q60 110 210 118" fill="none" stroke="#fff" strokeWidth="1.8" opacity=".7" />
        <At x={0} y={0} s={1.02} r={10}><Kite main={SUN} light="#fff0b8" /></At><At x={-150} y={34} s={0.6} r={-14}><Kite main={PINK} light="#ffd0de" tail={PINK} /></At>
      </Door>
      <Door slug="shabd" title="Shabd" x={116} y={548} sign={-140} width={90} live={live}>
        <rect x="-108" y="-112" width="216" height="112" rx="4" fill="#55618f" /><path d="M-108-94h216M-108-76h216M-108-58h216M-108-40h216M-108-22h216" stroke="#3f4a75" strokeWidth="4" /><g transform="translate(0 -56) scale(.8)"><Tiles /></g>
      </Door>
      <Door slug="chai-tapri" title="Chai Tapri" x={372} y={548} sign={-222} width={120} live={live}><ChaiStall /></Door>
      <Door slug="gali-rush" title="Gali Rush" x={620} y={596} sign={-170} width={112} live={live}><At x={-28} y={-2} s={1.02}><Runner /></At><At x={98} y={-2} s={0.82}><Cow /></At></Door>
      <Door slug="carrom" title="Carrom" x={828} y={548} sign={-182} width={100} live={live}>
        <path d="M-52-50-66 0M52-50 66 0" stroke="#4a2816" strokeWidth="9" strokeLinecap="round" /><g transform="translate(0 -84) scale(.86 .5)"><CarromBoard />{COINS}</g><path d="M-86-42h172v14h-172z" fill="#532b17" />
      </Door>
      <Door slug="block-mela" title="Block Mela" x={1010} y={548} sign={-204} width={126} live={live}>
        <rect x="-98" y="-134" width="196" height="134" rx="4" fill="#2a2058" /><g transform="translate(-81 -109) scale(.9)"><Stack /></g><g transform="translate(0 -136)"><Awning width={212} colors={["#7b57c0", CREAM]} /></g>
      </Door>
      <Door slug="saanp" title="Saanp" x={1212} y={572} sign={-212} width={86} live={live}><At x={0} y={0} s={0.95}><Snake /></At><Laddoo x={66} y={-13} r={13} /><Laddoo x={88} y={-11} r={11} /></Door>
      <Door slug="teen-dot" title="Teen Dot" x={1420} y={586} sign={-206} width={110} live={live}><Trio lifts={[14, 2, 34]} /></Door>
    </svg>
  );
}
