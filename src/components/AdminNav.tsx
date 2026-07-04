import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function AdminNav() {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <BrandLogo compact />
      <nav className="flex items-center gap-2">
        <Link
          href="/admin/beads"
          className="focus-ring rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:border-pine hover:text-pine"
        >
          Beads
        </Link>
        <Link
          href="/admin/orders"
          className="focus-ring rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:border-pine hover:text-pine"
        >
          Orders
        </Link>
        <Link
          href="/diy"
          className="focus-ring rounded-lg bg-pine px-3 py-2 text-sm font-semibold text-white"
        >
          DIY
        </Link>
      </nav>
    </header>
  );
}
