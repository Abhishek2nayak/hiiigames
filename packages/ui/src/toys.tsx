import type { ReactNode } from "react";

/**
 * Our characters and objects, drawn as shiny vinyl toys. Every toy fits a 200 x 200 box around
 * its middle. They stand in wherever no finished picture is in public/assets yet.
 */
export const INK = "#10225a";
const TONES = {
  coral: ["#ff9a6b", "#ff5a2b", "#c9320c"], sun: ["#fff08a", "#ffc21a", "#e08600"], sky: ["#8eeaff", "#12b5e5", "#0672b0"],
  lime: ["#e2ff7a", "#9adf1c", "#4f9e07"], pink: ["#ffb0cb", "#ff4d8d", "#c71458"], royal: ["#7fa6ff", "#2f62f0", "#1637a8"],
  mint: ["#a8ffe4", "#1fcf9f", "#078560"], white: ["#ffffff", "#eaf4fb", "#a9c3da"],
} as const;
export type Tone = keyof typeof TONES;
const tone = (name: Tone) => `url(#toy-${name})`;

/** Shared colours for every toy on the page. Rendered once, in the layout. */
export function ToyDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {Object.entries(TONES).map(([name, [light, base, dark]]) => (
          <radialGradient key={name} id={`toy-${name}`} cx=".34" cy=".22" r=".95"><stop offset="0" stopColor={light} /><stop offset=".42" stopColor={base} /><stop offset="1" stopColor={dark} /></radialGradient>
        ))}
        <linearGradient id="toy-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity=".1" /></linearGradient>
      </defs>
    </svg>
  );
}

const Shine = ({ x, y, w, h, r = 0 }: { x: number; y: number; w: number; h: number; r?: number }) => (
  <ellipse rx={w} ry={h} transform={`translate(${x} ${y}) rotate(${r})`} fill="url(#toy-shine)" />
);

export type Face = "happy" | "shades" | "wow" | "oops";
/** One of the three i's: a round head-dot above a body with a face. */
export function Pal({ color, face = "happy", arms = "down", hop = false }: { color: Tone; face?: Face; arms?: "down" | "up" | "wave"; hop?: boolean }) {
  const limb = { fill: "none", stroke: TONES[color][1], strokeWidth: 17, strokeLinecap: "round" as const };
  return (
    <>
      <ellipse cy="92" rx="48" ry="8" fill={INK} opacity=".2" />
      <path d={arms === "down" ? "M-36 14q-20 14-16 36" : "M-36 8q-28-6-30-40"} {...limb} /><path d={arms === "up" || arms === "wave" ? "M36 8q28-6 30-40" : "M36 14q20 14 16 36"} {...limb} />
      <path d="M-34 90a16 14 0 0 1 32 0zM2 90a16 14 0 0 1 32 0z" fill={INK} />
      <rect x="-42" y="-44" width="84" height="126" rx="37" fill={tone(color)} /><Shine x={-20} y={-24} w={10} h={17} r={32} />
      <path d="M32 24q2 42-26 52" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".4" />
      <g className={hop ? "toy-hop" : undefined}><circle cy="-74" r="24" fill={tone(color)} /><Shine x={-9} y={-84} w={7} h={5} r={-30} /></g>
      {face === "shades" ? (
        <><path d="M-36-10h72l-5 21q-12 9-24-3l-7-9-7 9q-12 12-24 3z" fill={INK} /><path d="M-26-5l-4 11M-18-5l-4 11M12-5 8 6" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" /></>
      ) : [-15, 15].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}><ellipse rx="12" ry={face === "wow" ? 16 : 14} fill="#fff" /><circle cx={face === "oops" ? 0 : 2} cy={face === "oops" ? 5 : 1} r="8" fill={INK} /><circle cx="5" cy="-3" r="3" fill="#fff" /></g>
      ))}
      {face === "oops" ? <path d="M-10 32q10-9 20 0" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        : face === "wow" ? <ellipse cy="31" rx="9" ry="11" fill={INK} />
        : <><path d="M-15 22h30q-2 19-15 19t-15-19z" fill={INK} /><path d="M-7 36q7-7 14 0-7 8-14 0z" fill="#ff7ba7" /></>}
      <ellipse cx="-30" cy="20" rx="6" ry="4" fill="#fff" opacity=".35" /><ellipse cx="30" cy="20" rx="6" ry="4" fill="#fff" opacity=".35" />
    </>
  );
}

const star = (points: number, outer: number, inner: number) => Array.from({ length: points * 2 }, (_, i) => {
  const a = (i * Math.PI) / points - Math.PI / 2;
  const r = i % 2 ? inner : outer;
  return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
}).join("L");

const toys = {
  gamepad: (
    <>
      <path d="M-46-42h92q34 0 42 38l10 50q4 30-20 32-14 0-26-16L36 42h-72L-52 62q-12 16-26 16-24-2-20-32l10-50q8-38 42-38z" fill={tone("royal")} />
      <path d="M-50-32h84" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".5" />
      <path d="M-60-18h16v14h14v16h-14V26h-16V12h-14V-4h14z" fill={tone("white")} />
      <circle cx="52" cy="-14" r="11" fill={tone("sun")} /><circle cx="34" cy="6" r="11" fill={tone("lime")} /><circle cx="70" cy="6" r="11" fill={tone("coral")} /><circle cx="52" cy="26" r="11" fill={tone("pink")} />
      <rect x="-12" y="-14" width="24" height="9" rx="4.5" fill={INK} />
    </>
  ),
  bolt: <><path d="M22-90-58 14q-6 10 6 10h34l-16 58q-2 14 10 4L58-16q8-12-6-12H18l20-52q2-16-16-10z" fill={tone("sun")} strokeLinejoin="round" stroke="#e08600" strokeWidth="4" /><path d="M10-62-34-6" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity=".75" /></>,
  joystick: (
    <>
      <path d="M-74 34q0-14 16-14H58q16 0 16 14v32q0 18-18 18h-112q-18 0-18-18z" fill={tone("royal")} /><ellipse cy="24" rx="40" ry="13" fill={INK} />
      <rect x="-9" y="-40" width="18" height="64" rx="9" fill={tone("white")} /><circle cy="-52" r="36" fill={tone("coral")} /><Shine x={-13} y={-68} w={12} h={8} r={-30} />
      <ellipse cx="50" cy="42" rx="13" ry="8" fill={tone("lime")} /><path d="M-60 34h24" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".5" />
    </>
  ),
  blocks: (
    <>{([[-62, 0, "lime"], [-2, 0, "sky"], [-32, -60, "pink"]] as const).map(([x, y, c]) => <g key={c} transform={`translate(${x} ${y})`}><rect width="64" height="64" rx="15" fill={tone(c)} /><Shine x={20} y={15} w={13} h={6} r={-8} /></g>)}</>
  ),
  letter: <><g transform="rotate(-10)"><rect x="-66" y="-66" width="132" height="132" rx="30" fill={tone("white")} /><rect x="-66" y="44" width="132" height="24" rx="12" fill="#8fb0cc" /><path d="M-30 36 0-46l30 82M-19 10h38" fill="none" stroke={TONES.coral[1]} strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" /></g></>,
  ball: (
    <>
      <circle r="74" fill={tone("white")} /><path d={`M${star(5, 28, 22.6)}Z`} fill={INK} />
      <path d="M0-28v-46M27-9l43-14M17 23l27 37M-17 23l-27 37M-27-9l-43-14" stroke={INK} strokeWidth="6" />
      <path d="M-20-71 0-54l20-17q-20-7-40 0zM74-4 58-20l6-22q10 18 10 38zM52 53l-22 4-4 14q16-6 26-18zM-52 53l22 4 4 14q-16-6-26-18zM-74-4l16-16-6-22q-10 18-10 38z" fill={INK} /><Shine x={-32} y={-40} w={15} h={9} r={-38} />
    </>
  ),
  pawn: <><path d="M-46 82q-10 0-10-12t14-16q18-20 18-54h48q0 34 18 54 14 4 14 16t-10 12z" fill={tone("royal")} /><rect x="-38" y="-14" width="76" height="20" rx="10" fill={tone("sun")} /><circle cy="-46" r="38" fill={tone("royal")} /><Shine x={-14} y={-62} w={12} h={8} r={-30} /></>,
  car: (
    <>
      <path d="M-34-46h56q14 0 22 14l12 22h18q16 0 16 18v26h-178v-20q0-22 20-24h12l8-22q4-14 14-14z" fill={tone("coral")} />
      <path d="M-30-32h20v24h-30l4-16q2-8 6-8zM4-32h14q8 0 12 8l10 16H4z" fill="#c9f6ff" /><path d="M-26-26-32-14M10-26v10" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <rect x="-92" y="22" width="186" height="18" rx="9" fill={INK} /><circle cx="84" cy="8" r="8" fill={tone("sun")} />
      {[-48, 50].map((x) => <g key={x} transform={`translate(${x} 38)`}><circle r="25" fill={INK} /><circle r="13" fill={tone("white")} /></g>)}
    </>
  ),
  balloon: <><path d="M4 48q-18 18 0 36" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M0-86q58 0 58 58 0 48-52 74h-12q-52-26-52-74 0-58 58-58z" fill={tone("pink")} /><path d="M-10 44h20l6 14h-32z" fill="#c71458" /><Shine x={-24} y={-52} w={11} h={19} r={26} /></>,
  star: <><path d={`M${star(5, 78, 46)}Z`} fill={tone("sun")} stroke={TONES.sun[1]} strokeWidth="26" strokeLinejoin="round" /><path d={`M${star(5, 78, 46)}Z`} fill={tone("sun")} /><Shine x={-20} y={-36} w={9} h={18} r={28} /></>,
  trophy: (
    <>
      <path d="M-44-58h-26q-6 48 40 54M44-58h26q6 48-40 54" fill="none" stroke={TONES.sun[2]} strokeWidth="13" strokeLinecap="round" />
      <path d="M-50-76H50q6 88-34 104l-4 20h-24l-4-20Q-56 12-50-76z" fill={tone("sun")} /><rect x="-44" y="46" width="88" height="36" rx="12" fill={tone("royal")} />
      <path d={`M${star(5, 24, 11)}Z`} transform="translate(0 -26)" fill="#fff" /><path d="M-34-62q-2 30 6 50" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".7" />
    </>
  ),
  gift: (
    <>
      <rect x="-62" y="-14" width="124" height="94" rx="16" fill={tone("sky")} /><rect x="-15" y="-14" width="30" height="94" fill={tone("sun")} /><rect x="-74" y="-40" width="148" height="38" rx="13" fill={tone("sky")} /><rect x="-15" y="-40" width="30" height="38" fill={tone("sun")} />
      <path d="M0-40q-58 0-50-32 12-26 50 32 38-58 50-32 8 32-50 32z" fill="none" stroke={TONES.sun[1]} strokeWidth="14" strokeLinejoin="round" /><path d="M-60-29h32" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".6" />
    </>
  ),
  shield: <><path d="M0-84q32 22 68 22 6 104-68 146-74-42-68-146 36 0 68-22z" fill={tone("lime")} /><path d="M-30-4-8 20 34-26" fill="none" stroke="#fff" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" /><path d="M-50-46q22-2 38-12" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".6" /></>,
  cloud: <><path d="M-46 50q-40 0-40-36 0-32 34-34 6-46 50-46 38 0 48 36 40 0 40 38 0 42-42 42z" fill={tone("white")} /><path d="M0 30v-46m-20 18L0-18 20 2" fill="none" stroke={TONES.sky[1]} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" /></>,
  watch: (
    <>
      <rect x="-13" y="-90" width="26" height="24" rx="8" fill={tone("royal")} /><path d="m52-56 14 14" stroke={TONES.royal[1]} strokeWidth="16" strokeLinecap="round" /><circle cy="8" r="72" fill={tone("coral")} /><circle cy="8" r="52" fill={tone("white")} />
      <path d="M0 8V-26M0 8l22 14" stroke={INK} strokeWidth="11" strokeLinecap="round" /><circle cy="8" r="8" fill={INK} /><path d="M-54-20q10-22 28-30" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".6" />
    </>
  ),
  box: (
    <>
      <path d="M-66-14h132l-10 86q-2 12-14 12h-84q-12 0-14-12z" fill={tone("sun")} /><path d="M-66-14-88-44l62-8 26 38zM66-14l22-30-62-8L0-14z" fill={tone("sun")} stroke="#e08600" strokeWidth="3" strokeLinejoin="round" />
      <path d="M0 62V12m-20 20L0 12l20 20" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="-14" cy="-66" r="15" fill={tone("coral")} /><rect x="12" y="-88" width="28" height="28" rx="8" transform="rotate(14 26 -74)" fill={tone("sky")} />
    </>
  ),
} satisfies Record<string, ReactNode>;
export type ToyName = keyof typeof toys;

export const Toy = ({ name, className }: { name: ToyName; className?: string }) => <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true">{toys[name]}</svg>;

const At = ({ x, y, s, r = 0, className, children }: { x: number; y: number; s: number; r?: number; className?: string; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><g className={className}>{children}</g></g>
);
export function Pals({ faces = ["happy", "shades", "wow"], className }: { faces?: [Face, Face, Face]; className?: string }) {
  return (
    <svg viewBox="-170 -104 340 208" className={className} aria-hidden="true">
      <At x={-104} y={0} s={1}><Pal color="coral" face={faces[0]} arms="wave" hop /></At><At x={104} y={0} s={1}><Pal color="sky" face={faces[2]} hop /></At><At x={0} y={0} s={1}><Pal color="sun" face={faces[1]} hop /></At>
    </svg>
  );
}

/** The big picture on the home page: the three of them on a winners' stand, with toys in the air. */
export function PartyScene({ className }: { className?: string }) {
  return (
    <svg viewBox="-400 -330 800 640" className={className} aria-hidden="true">
      <ellipse cy="284" rx="370" ry="24" fill={INK} opacity=".16" />
      <rect x="-330" y="170" width="236" height="116" rx="30" fill={tone("pink")} /><rect x="94" y="200" width="236" height="86" rx="30" fill={tone("lime")} /><rect x="-124" y="112" width="248" height="174" rx="34" fill={tone("royal")} />
      <path d="M-300 190h120M-92 134H40M126 220h110" stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity=".45" />
      <g fill="#fff" fontSize="84" textAnchor="middle" style={{ fontFamily: "var(--font-display)" }}><text y="236">1</text><text x="-212" y="260" fontSize="68">2</text><text x="212" y="268" fontSize="56">3</text></g>
      <At x={-212} y={32} s={1.5} className="toy-bob"><Pal color="coral" arms="wave" hop /></At><At x={212} y={62} s={1.5} className="toy-bob toy-late"><Pal color="sky" face="wow" arms="up" hop /></At>
      <At x={0} y={-52} s={1.78} className="toy-bob toy-later"><Pal color="sun" face="shades" arms="up" hop /></At>
      <At x={-318} y={-168} s={0.72} r={-14} className="toy-float"><g>{toys.gamepad}</g></At><At x={296} y={-196} s={0.62} r={14} className="toy-float toy-late">{toys.trophy}</At>
      <At x={-170} y={-256} s={0.4} r={-12} className="toy-float toy-later">{toys.star}</At><At x={352} y={-20} s={0.4} r={10} className="toy-float toy-later">{toys.bolt}</At><At x={-372} y={36} s={0.36} r={12} className="toy-float toy-late">{toys.blocks}</At><At x={158} y={-280} s={0.34} r={12} className="toy-float">{toys.balloon}</At>
    </svg>
  );
}
