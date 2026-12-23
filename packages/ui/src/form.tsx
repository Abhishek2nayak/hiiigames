import type { InputHTMLAttributes, ReactNode } from "react";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      <input {...input} className="field mt-1 h-11" />
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-control bg-bad/10 px-3 py-2 text-bad">{children}</p>;
}

export function Narrow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-sm py-12">
      <h1 className="mb-6 text-3xl leading-tight">{title}</h1>
      {children}
    </div>
  );
}
