import { Eye, EyeOff } from "lucide-react";
import { createContext, type InputHTMLAttributes, type ReactNode, useContext, useState } from "react";
import { Pals } from "./toys.tsx";

export function Field({ label, hint, type, ...input }: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <div className="relative">
      <label className="block">
        <span className="font-semibold">{label}</span>
        <input {...input} type={secret && shown ? "text" : type} className={`field mt-1.5 h-12 ${secret ? "pr-13" : ""}`} />
        {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      </label>
      {secret && <button type="button" aria-label={shown ? "Hide the characters" : "Show the characters"} onClick={() => setShown(!shown)} className="absolute top-[31px] right-0.5 grid size-11 place-items-center rounded-control text-muted transition-colors hover:text-text">{shown ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}</button>}
    </div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-control bg-bad/10 px-3 py-2 text-bad">{children}</p>;
}

const Greeting = createContext<string | null>(null);
/** Shows this picture above the sign-in forms. Without one, the characters are drawn. */
export const Welcome = ({ picture, children }: { picture: string | null; children: ReactNode }) => <Greeting value={picture}>{children}</Greeting>;

export function Narrow({ title, children }: { title: string; children: ReactNode }) {
  const picture = useContext(Greeting);
  return (
    <div className="mx-auto w-full max-w-[27rem] pt-6 pb-16">
      {picture ? <img src={picture} alt="" className="narrow-picture mx-auto -mb-3 h-40 object-contain" /> : <Pals className="narrow-picture mx-auto -mb-3 h-36" />}
      <div className="panel pop-in relative sm:p-8">
      <h1 className="poster mb-6 text-[40px]">{title}</h1>
      {children}
      </div>
    </div>
  );
}
