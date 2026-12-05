import Link from "next/link";
import { cn } from "cn";
import { initials } from "@/lib/format";

const tones = [
  "from-brand-500 to-brand-700",
  "from-cyan-500 to-brand-600",
  "from-ink-700 to-brand-600",
  "from-teal-500 to-cyan-700",
  "from-indigo-500 to-ink-800",
];

/** Stable colour per person, so the same initials always look the same. */
function toneFor(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return tones[hash % tones.length];
}

export function Avatar({ name, seed, className }: { name: string; seed?: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-linear-to-br text-xs font-bold text-white",
        toneFor(seed ?? name),
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

export function PersonCell({ name, email, href, seed }: { name: string; email: string; href?: string; seed?: string }) {
  const label = <span className="block truncate text-[13.5px] font-semibold text-ink-900">{name}</span>;
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={name} seed={seed} />
      <span className="min-w-0">
        {href ? (
          <Link href={href} className="rounded outline-none hover:text-brand-700 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
            {label}
          </Link>
        ) : (
          label
        )}
        <span className="block truncate text-xs text-muted-foreground">{email}</span>
      </span>
    </span>
  );
}
