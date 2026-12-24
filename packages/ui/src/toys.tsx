import type { ReactNode } from "react";
import { PIN } from "./trio.tsx";

/**
 * Our characters and objects, drawn as shiny vinyl toys. Every toy fits a 200 x 200 box around
 * its middle. The three i's of our name are bowling pins. The drawings stand in wherever no finished picture is in public/assets yet.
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
        <clipPath id="toy-pin"><path d={PIN} /></clipPath>
        <linearGradient id="toy-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity=".1" /></linearGradient>
      </defs>
    </svg>
  );
}

const Shine = ({ x, y, w, h, r = 0 }: { x: number; y: number; w: number; h: number; r?: number }) => (
  <ellipse rx={w} ry={h} transform={`translate(${x} ${y}) rotate(${r})`} fill="url(#toy-shine)" />
);

export type Face = "happy" | "shades" | "wow" | "oops";
const Stripes = ({ color = "#fff" }: { color?: string }) => <path d="M-40-45Q0-35 40-45M-40-29Q0-19 40-29" clipPath="url(#toy-pin)" fill="none" stroke={color} strokeWidth="8" />;
/** A bowling pin without a face, for the smaller objects. */
const Pin = ({ color, stripes = "#fff" }: { color: Tone; stripes?: string }) => <><path d={PIN} fill={tone(color)} /><Stripes color={stripes} /><Shine x={-10} y={-76} w={7} h={9} r={30} /><Shine x={-22} y={18} w={8} h={17} r={18} /></>;
const Holes = () => <g fill={INK}><circle cx="12" cy="-34" r="9" /><circle cx="37" cy="-24" r="9" /><circle cx="17" cy="-8" r="10" /></g>;

/** One of the three i's: a bowling pin with a face. */
export function Pal({ color, face = "happy", arms = "down" }: { color: Tone; face?: Face; arms?: "down" | "up" | "wave" }) {
  const limb = { fill: "none", stroke: TONES[color][1], strokeWidth: 15, strokeLinecap: "round" as const };
  return (
    <>
      <ellipse cy="95" rx="44" ry="6" fill={INK} opacity=".2" />
      <g className="toy-wobble">
        <path d={arms === "down" ? "M-34 28q-22 10-19 32" : "M-34 22q-30-4-33-38"} {...limb} /><path d={arms === "down" ? "M34 28q22 10 19 32" : "M34 22q30-4 33-38"} {...limb} />
        <path d="M-32 96a15 13 0 0 1 30 0zM2 96a15 13 0 0 1 30 0z" fill={INK} />
        <Pin color={color} /><path d="M33 34q0 26-14 42" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".4" />
        <g transform="translate(0 20) scale(.92)">
          {face === "shades" ? (
            <><path d="M-36-10h72l-5 21q-12 9-24-3l-7-9-7 9q-12 12-24 3z" fill={INK} /><path d="M-26-5l-4 11M-18-5l-4 11M12-5 8 6" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" /></>
          ) : [-15, 15].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}><ellipse rx="12" ry={face === "wow" ? 16 : 14} fill="#fff" /><circle cx={face === "oops" ? 0 : 2} cy={face === "oops" ? 5 : 1} r="8" fill={INK} /><circle cx="5" cy="-3" r="3" fill="#fff" /></g>
          ))}
          {face === "oops" ? <path d="M-10 32q10-9 20 0" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            : face === "wow" ? <ellipse cy="31" rx="9" ry="11" fill={INK} />
            : <><path d="M-15 22h30q-2 19-15 19t-15-19z" fill={INK} /><path d="M-7 36q7-7 14 0-7 8-14 0z" fill="#ff7ba7" /></>}
        </g>
      </g>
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
  bowl: <><ellipse cy="82" rx="58" ry="8" fill={INK} opacity=".2" /><circle r="80" fill={tone("royal")} /><path d="M-62 32a70 70 0 0 0 88 34" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".3" /><Holes /><Shine x={-36} y={-42} w={17} h={11} r={-40} /></>,
  bolt: <><path d="M22-90-58 14q-6 10 6 10h34l-16 58q-2 14 10 4L58-16q8-12-6-12H18l20-52q2-16-16-10z" fill={tone("sun")} strokeLinejoin="round" stroke="#e08600" strokeWidth="4" /><path d="M10-62-34-6" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity=".75" /></>,
  flame: (
    <>
      <path d="M-86-52q26 8 40 2-14-18-10-38 24 20 52 20 42 0 66 28 20 26 12 60-12 48-60 56-54 6-80-34-10-18-6-40-10-4-18-16 14 0 20-6-12-10-16-32z" fill={tone("sun")} />
      <path d="M-52-30q18 4 28-4 40-12 66 14t10 62-62 26-42-48q4-10 14-16-12-10-14-34z" fill={tone("coral")} />
      <g transform="translate(22 24) scale(.66)"><circle r="80" fill={tone("royal")} /><Holes /><Shine x={-36} y={-42} w={17} h={11} r={-40} /></g>
    </>
  ),
  joystick: (
    <>
      <path d="M-74 34q0-14 16-14H58q16 0 16 14v32q0 18-18 18h-112q-18 0-18-18z" fill={tone("royal")} /><ellipse cy="24" rx="40" ry="13" fill={INK} />
      <rect x="-9" y="-40" width="18" height="64" rx="9" fill={tone("white")} /><circle cy="-52" r="36" fill={tone("coral")} /><g transform="translate(0 -52) scale(.45)"><Holes /></g><Shine x={-15} y={-70} w={10} h={7} r={-30} />
      <ellipse cx="50" cy="42" rx="13" ry="8" fill={tone("lime")} /><path d="M-60 34h24" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".5" />
    </>
  ),
  puzzle: (
    <>
      <g clipPath="url(#toy-pin)"><path d="M-60-100H60v66H-60z" fill={tone("pink")} /><path d="M-60-34H60v62H-60z" fill={tone("sky")} /><path d="M-60 28H60v80H-60z" fill={tone("lime")} /><path d="M-60-34H60M-60 28h50q-10-20 10-20t10 20h50" fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" /></g>
      <Shine x={-10} y={-76} w={7} h={9} r={30} /><Shine x={-22} y={12} w={6} h={11} r={18} />
    </>
  ),
  word: (
    <>
      <g transform="translate(-22 2) scale(.94)"><Pin color="coral" /></g>
      <g transform="translate(34 8) rotate(18)"><path d="M-17-64h34V44L0 82-17 44z" fill="#ffe0b0" /><path d="M-17-64h34V44q-8 8-17 0-9 8-17 0z" fill={tone("sun")} /><path d="M-17-64v-12q0-12 17-12t17 12v12z" fill={tone("pink")} /><path d="M-17-66h34v12h-34z" fill={tone("white")} /><path d="M-7 66 0 84l7-18q-7-5-14 0z" fill={INK} /><path d="M-7-46v78" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".6" /></g>
    </>
  ),
  strike: (
    <>
      <g transform="translate(-46 -8) rotate(-14) scale(.78)"><Pin color="white" stripes={TONES.coral[1]} /></g><g transform="translate(46 -8) rotate(14) scale(.78)"><Pin color="white" stripes={TONES.coral[1]} /></g><g transform="translate(0 -18) scale(.82)"><Pin color="white" stripes={TONES.coral[1]} /></g>
      <g transform="translate(0 44) scale(.56)"><circle r="80" fill={tone("royal")} /><Holes /><Shine x={-36} y={-42} w={17} h={11} r={-40} /></g>
    </>
  ),
  crown: <><g transform="translate(0 14) scale(.86)"><Pin color="royal" /></g><path d="M-34-52-42-90q-1-6 5-3l18 14 14-19q5-5 10 0l14 19 18-14q6-3 5 3L34-52q-34 10-68 0z" fill={tone("sun")} stroke="#e08600" strokeWidth="3" strokeLinejoin="round" /><circle cy="-64" r="6" fill={TONES.coral[1]} /></>,
  car: (
    <>
      <g transform="translate(-8 -44) scale(.5)"><Pin color="sky" /></g>
      <path d="M-34-46h56q14 0 22 14l12 22h18q16 0 16 18v26h-178v-20q0-22 20-24h12l8-22q4-14 14-14z" fill={tone("coral")} />
      <path d="M-30-32h20v24h-30l4-16q2-8 6-8zM4-32h14q8 0 12 8l10 16H4z" fill="#c9f6ff" /><path d="M-26-26-32-14M10-26v10" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <rect x="-92" y="22" width="186" height="18" rx="9" fill={INK} /><circle cx="84" cy="8" r="8" fill={tone("sun")} />
      {[-48, 50].map((x) => <g key={x} transform={`translate(${x} 38)`}><circle r="25" fill={INK} /><circle r="13" fill={tone("white")} /></g>)}
    </>
  ),
  balloon: <><path d="M-30 18Q36 22 40-8" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" /><g transform="translate(-34 14) scale(.8)"><path d="M30 26q26 0 36-24" fill="none" stroke={TONES.sun[1]} strokeWidth="15" strokeLinecap="round" /><Pin color="sun" /></g><path d="M40-92q40 0 40 40 0 34-34 50H34Q0-18 0-52q0-40 40-40z" fill={tone("coral")} /><path d="M33-4h14l5 11H28z" fill={TONES.coral[2]} /><Shine x={24} y={-68} w={8} h={13} r={26} /></>,
  star: <><path d={`M${star(5, 78, 46)}Z`} fill={tone("sun")} stroke={TONES.sun[1]} strokeWidth="26" strokeLinejoin="round" /><path d={`M${star(5, 78, 46)}Z`} fill={tone("sun")} /><Shine x={-20} y={-36} w={9} h={18} r={28} /></>,
  trophy: (
    <>
      <path d="M-44-58h-26q-6 48 40 54M44-58h26q6 48-40 54" fill="none" stroke={TONES.sun[2]} strokeWidth="13" strokeLinecap="round" />
      <path d="M-50-76H50q6 88-34 104l-4 20h-24l-4-20Q-56 12-50-76z" fill={tone("sun")} /><rect x="-44" y="46" width="88" height="36" rx="12" fill={tone("royal")} />
      <path d={PIN} transform="translate(0 -28) scale(.36)" fill="#fff" /><path d="M-34-62q-2 30 6 50" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".7" />
    </>
  ),
  gift: (
    <>
      <rect x="-62" y="-14" width="124" height="94" rx="16" fill={tone("sky")} /><rect x="-15" y="-14" width="30" height="94" fill={tone("sun")} /><rect x="-74" y="-40" width="148" height="38" rx="13" fill={tone("sky")} /><rect x="-15" y="-40" width="30" height="38" fill={tone("sun")} />
      <path d="M0-40q-58 0-50-32 12-26 50 32 38-58 50-32 8 32-50 32z" fill="none" stroke={TONES.sun[1]} strokeWidth="14" strokeLinejoin="round" /><path d="M-60-29h32" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".6" />
    </>
  ),
  shield: <><path d="M0-84q32 22 68 22 6 104-68 146-74-42-68-146 36 0 68-22z" fill={tone("lime")} /><path d={PIN} transform="translate(0 -4) scale(.56)" fill="#fff" /><path d="M-50-46q22-2 38-12" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".6" /></>,
  bag: (
    <>
      <path d="M-34-26v-22q0-28 34-28t34 28v22" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M-58-34H58q16 0 20 18l10 74q2 22-20 22H-68q-22 0-20-22l10-74q4-18 20-18z" fill={tone("royal")} /><path d="M-84 26H84l5 32q1 22-21 22H-68q-22 0-21-22z" fill={tone("sun")} />
      <path d="M-60-16H60" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeDasharray="1 14" /><circle cy="26" r="25" fill={tone("white")} /><path d={PIN} transform="translate(0 26) scale(.2)" fill={TONES.coral[1]} /><path d="M-68-4l-5 22" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".5" />
    </>
  ),
  watch: (
    <>
      <rect x="-13" y="-90" width="26" height="24" rx="8" fill={tone("royal")} /><path d="m52-56 14 14" stroke={TONES.royal[1]} strokeWidth="16" strokeLinecap="round" /><circle cy="8" r="72" fill={tone("coral")} /><circle cy="8" r="52" fill={tone("white")} />
      <path d="M0 8V-26M0 8l22 14" stroke={INK} strokeWidth="11" strokeLinecap="round" /><circle cy="8" r="8" fill={INK} /><path d="M-54-20q10-22 28-30" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".6" />
    </>
  ),
  box: (
    <>
      <g transform="translate(-26 -36) rotate(-12) scale(.6)"><Pin color="coral" /></g><g transform="translate(28 -40) scale(.36)"><circle r="80" fill={tone("royal")} /><Holes /></g>
      <path d="M-66-14h132l-10 86q-2 12-14 12h-84q-12 0-14-12z" fill={tone("sun")} /><path d="M-66-14-88-44l62-8 26 38zM66-14l22-30-62-8L0-14z" fill={tone("sun")} stroke="#e08600" strokeWidth="3" strokeLinejoin="round" />
      <path d="M0 62V12m-20 20L0 12l20 20" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />

    </>
  ),
} satisfies Record<string, ReactNode>;
export type ToyName = keyof typeof toys;

export const Toy = ({ name, className }: { name: ToyName; className?: string }) => <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true">{toys[name]}</svg>;

const At = ({ x, children }: { x: number; children: ReactNode }) => <g transform={`translate(${x} 0)`}>{children}</g>;
export function Pals({ faces = ["happy", "shades", "wow"], className }: { faces?: [Face, Face, Face]; className?: string }) {
  return (
    <svg viewBox="-184 -104 368 208" className={className} aria-hidden="true">
      <At x={-104}><Pal color="coral" face={faces[0]} arms="wave" /></At><g className="toy-late"><At x={104}><Pal color="sky" face={faces[2]} arms="up" /></At></g><g className="toy-later"><At x={0}><Pal color="sun" face={faces[1]} /></At></g>
    </svg>
  );
}
export const OnePal = ({ className, ...pal }: Parameters<typeof Pal>[0] & { className?: string }) => <svg viewBox="-100 -100 200 204" className={className} aria-hidden="true"><Pal {...pal} /></svg>;
