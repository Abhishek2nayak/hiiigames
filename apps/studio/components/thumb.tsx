/** Cover, or the first letters of the title while there is none. */
export function Thumb({ cover, title, className = "" }: { cover: string | null; title: string; className?: string }) {
  const shape = `aspect-[4/3] shrink-0 rounded-[14px] ${className}`;
  // eslint-disable-next-line @next/next/no-img-element -- already resized by our API
  if (cover) return <img src={`/api/v1/covers/${cover}`} alt="" className={`object-cover ${shape}`} />;
  return <span aria-hidden className={`grid place-items-center bg-sky/25 font-display text-lg text-ink ${shape}`}>{title.slice(0, 2)}</span>;
}
