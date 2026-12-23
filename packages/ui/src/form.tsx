"use client";

import { createContext, type InputHTMLAttributes, type ReactNode, useContext } from "react";
import { Pals } from "./toys.tsx";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      <input {...input} className="field mt-1.5 h-12" />
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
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
      {/* eslint-disable-next-line @next/next/no-img-element -- shared with the Studio, one small picture */}
      {picture ? <img src={picture} alt="" className="mx-auto -mb-3 h-40 object-contain" /> : <Pals className="mx-auto -mb-3 h-36" />}
      <div className="panel pop-in relative sm:p-8">
      <h1 className="mb-5 text-3xl leading-tight">{title}</h1>
      {children}
      </div>
    </div>
  );
}
