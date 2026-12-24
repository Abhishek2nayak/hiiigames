import { OnePal, Toy } from "@hiii/ui/toys";
import { asset } from "@/lib/assets";
import { Bowl } from "./bowl";
import { Picture } from "./picture";

const PIECES = ["pin-coral", "pin-sun", "pin-sky", "ball"];

/** The big picture on the home page. The finished pictures are used once all four are there, so two styles never mix. */
export function BowlingLane() {
  const ready = PIECES.every((name) => asset(name));
  const picture = (name: string) => <Picture name={name} first sizes="(min-width: 1024px) 300px, 45vw" className="size-full" />;
  return (
    <Bowl
      coral={ready ? <span className="pin-idle size-full">{picture("pin-coral")}</span> : <OnePal color="coral" arms="wave" className="size-full" />}
      sun={ready ? <span className="pin-idle toy-later size-full">{picture("pin-sun")}</span> : <span className="toy-later block size-full"><OnePal color="sun" face="shades" arms="up" className="size-full" /></span>}
      sky={ready ? <span className="pin-idle toy-late size-full">{picture("pin-sky")}</span> : <span className="toy-late block size-full"><OnePal color="sky" face="wow" arms="up" className="size-full" /></span>}
      ball={ready ? picture("ball") : <Toy name="bowl" className="size-full" />}
    />
  );
}
