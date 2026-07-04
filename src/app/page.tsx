import Link from "next/link";
import { ArrowRight, Sparkles, Wand2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { BRAND_NAME } from "@/lib/constants";

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-5 sm:px-6 lg:px-8">
      <section className="mx-auto flex min-h-[calc(100vh-40px)] max-w-6xl flex-col justify-between rounded-lg border border-white/70 bg-white/75 p-5 shadow-soft sm:p-8">
        <nav className="flex items-center justify-between">
          <BrandLogo compact />
          <Link href="/admin/beads" className="text-sm font-medium text-slate-500 hover:text-pine">
            Admin
          </Link>
        </nav>

        <div className="grid gap-8 py-12 lg:grid-cols-[1fr_0.86fr] lg:items-center lg:py-16">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-jade/20 bg-jade/10 px-3 py-1 text-sm font-medium text-pine">
              <Sparkles size={16} />
              Mobile-first custom crystal bracelets
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-normal text-ink sm:text-6xl">
              {BRAND_NAME} custom bracelet studio.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              Choose crystals, preview your bracelet in 2D, calculate BHD pricing, save a share link,
              and send the order to WhatsApp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/diy"
                className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-pine px-5 py-3 font-semibold text-white shadow-lg shadow-pine/20 hover:bg-jade"
              >
                Start DIY
                <ArrowRight size={18} />
              </Link>
              <Link
                href="/admin/orders"
                className="focus-ring inline-flex min-h-12 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-3 font-semibold text-ink hover:border-pine hover:text-pine"
              >
                View orders
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-mist p-4">
            <div className="rounded-lg bg-[#170326] p-4 shadow-soft">
              <div className="mb-4 overflow-hidden rounded-lg border border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/lin-logo.png" alt="LIN Crystal Jewelry" className="aspect-[16/10] w-full object-cover" />
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-white p-4 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Preview style</p>
                  <h2 className="text-xl font-semibold text-ink">2D bracelet studio</h2>
                </div>
                <Wand2 className="text-pine" size={24} />
              </div>
              <div className="relative mx-auto aspect-square max-w-[340px] rounded-full border border-dashed border-slate-300">
                {Array.from({ length: 18 }).map((_, index) => {
                  const angle = (2 * Math.PI * index) / 18 - Math.PI / 2;
                  const left = 50 + Math.cos(angle) * 39;
                  const top = 50 + Math.sin(angle) * 32;

                  return (
                    <span
                      key={index}
                      className="absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/90 bg-gradient-to-br from-white via-teal-200 to-pine shadow-md"
                      style={{ left: `${left}%`, top: `${top}%` }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
