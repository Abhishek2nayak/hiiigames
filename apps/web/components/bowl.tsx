import { Toy } from "@hiii/ui/toys";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Picture } from "./picture";

/** Matches the length of the animations in globals.css. */
const ROLL_MS = 3400;

/** Three pins on a lane. The ball rolls once by itself, then on every tap. */
export function Bowl({ coral, sun, sky, ball }: Record<"coral" | "sun" | "sky" | "ball", ReactNode>) {
  const [rolling, setRolling] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    const first = setTimeout(() => { if (!touched.current) setRolling(true); }, 1600);
    return () => clearTimeout(first);
  }, []);
  useEffect(() => {
    if (!rolling) return;
    const done = setTimeout(() => setRolling(false), ROLL_MS);
    return () => clearTimeout(done);
  }, [rolling]);

  return (
    <button type="button" aria-label="Roll the ball" data-rolling={rolling || undefined} onClick={() => { touched.current = true; setRolling(true); }}
      className="bowl relative mx-auto block aspect-[5/4] w-full rounded-[40px] max-lg:mt-2 max-lg:max-w-md">
      <svg viewBox="0 0 800 640" className="absolute inset-0 size-full" aria-hidden="true">
        <defs><linearGradient id="lane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd98a" /><stop offset="1" stopColor="#fff0c9" /></linearGradient></defs>
        <path d="M112 352H688Q712 352 718 374L782 590Q790 628 752 628H48Q10 628 18 590L82 374Q88 352 112 352Z" fill="#10225a" opacity=".22" transform="translate(0 10)" />
        <path d="M112 336H688Q712 336 718 358L782 574Q790 612 752 612H48Q10 612 18 574L82 358Q88 336 112 336Z" fill="#2355dd" />
        <path d="M162 350H638L700 598H100Z" fill="url(#lane)" />
        <path d="M230 350 185 598M298 350 271 598M366 350 357 598M434 350 443 598M502 350 529 598M570 350 615 598" stroke="#e9b65a" strokeWidth="3" opacity=".7" />
        <path d="M124 356 60 580M676 356 740 580" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".35" />
        <g fill="#ff5a2b"><path d="m400 478 15 28h-30zM314 494l13 26h-28zM486 494l15 26h-28z" /></g>
      </svg>
      <Picture name="trophy" toy="trophy" first className="toy-float absolute top-[2%] right-[3%] w-[15%]" />
      <Toy name="gamepad" className="toy-float toy-late absolute top-[4%] left-[2%] w-[16%]" />
      <Toy name="star" className="toy-float toy-later absolute top-0 left-[27%] w-[8%]" />
      <Toy name="bolt" className="toy-float absolute top-[2%] right-[25%] w-[8%]" />
      <span className="pin pin-left absolute top-[20.5%] left-[6%] w-[39%]">{coral}</span>
      <span className="pin pin-right absolute top-[20.5%] right-[6%] w-[39%]">{sky}</span>
      <span className="pin pin-middle absolute top-[14%] left-[27.5%] w-[45%]">{sun}</span>
      <span className="ball absolute bottom-[4%] left-[40%] w-[20%]"><span className="ball-spin block aspect-square">{ball}</span></span>
      <span aria-hidden="true" className="strike sticker absolute inset-x-0 top-[24%] text-center font-display text-[clamp(56px,9vw,104px)] leading-none">Strike!</span>
    </button>
  );
}
