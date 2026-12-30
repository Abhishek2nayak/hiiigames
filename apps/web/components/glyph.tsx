import { CarFront, CaseSensitive, Code, Gamepad2, Heart, House, Joystick, type LucideIcon, Puzzle, Smile, Sparkles, Swords, Trophy, Volleyball, Zap } from "lucide-react";

const GLYPHS: Record<string, [LucideIcon, string]> = {
  home: [House, "#3d7dff"], latest: [Sparkles, "#16b8d9"], most: [Trophy, "#ffb01f"], all: [Gamepad2, "#12b8a6"], library: [Heart, "#ff4d7d"], developers: [Code, "#6b7894"],
  action: [Zap, "#ff6437"], arcade: [Joystick, "#16a9ee"], puzzle: [Puzzle, "#f2a516"], word: [CaseSensitive, "#17b98a"],
  sports: [Volleyball, "#6cb924"], strategy: [Swords, "#5b7cff"], racing: [CarFront, "#f0503f"], casual: [Smile, "#f25fa0"],
};

/** A small glossy key in its own colour, with a two-tone sign on it. */
export function Glyph({ name, className = "" }: { name: string; className?: string }) {
  const [Icon, color] = GLYPHS[name] ?? GLYPHS.all!;
  return <span aria-hidden className={`glyph grid shrink-0 place-items-center ${className}`} style={{ "--key": color } as React.CSSProperties}><Icon strokeWidth={2.4} fill="currentColor" fillOpacity={name === "word" || name === "developers" ? 0 : 0.32} className="size-[58%]" /></span>;
}
export const glyphColor = (name: string) => GLYPHS[name]?.[1] ?? "#3d7dff";
