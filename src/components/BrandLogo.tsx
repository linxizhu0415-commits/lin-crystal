import Link from "next/link";

type BrandLogoProps = {
  compact?: boolean;
};

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-3 text-ink">
      <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/70 bg-[#170326] shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/lin-logo.png" alt="LIN Crystal Jewelry logo" className="h-full w-full object-cover" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold leading-tight sm:text-base">
          LIN Crystal Jewelry
        </span>
        {!compact ? (
          <span className="block truncate text-xs font-medium uppercase tracking-[0.22em] text-slate-500">
            DIY Studio
          </span>
        ) : null}
      </span>
    </Link>
  );
}
