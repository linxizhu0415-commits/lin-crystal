"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Clipboard, Loader2, RotateCcw, Share2, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { BeadAvatar } from "@/components/BeadAvatar";
import { BraceletPreview } from "@/components/BraceletPreview";
import { OrderSummary } from "@/components/OrderSummary";
import { CATEGORIES } from "@/lib/constants";
import { formatBhd, getClientHandmadeFee } from "@/lib/money";
import { getBeadTotal } from "@/lib/pricing";
import type { Bead, Order } from "@/lib/types";

type ApiState = "idle" | "loading" | "success" | "error";

export function DiyClient() {
  const searchParams = useSearchParams();
  const restoredRef = useRef(false);
  const [beads, setBeads] = useState<Bead[]>([]);
  const [selected, setSelected] = useState<Bead[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [beadsState, setBeadsState] = useState<ApiState>("loading");
  const [message, setMessage] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [shareSlug, setShareSlug] = useState<string | null>(null);
  const [savingShare, setSavingShare] = useState(false);
  const [orderState, setOrderState] = useState<ApiState>("idle");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    notes: "",
  });

  const filteredBeads = useMemo(() => {
    if (activeCategory === "All") return beads;
    return beads.filter((bead) => bead.category === activeCategory);
  }, [activeCategory, beads]);

  const beadTotal = getBeadTotal(selected);
  const handmadeFee = getClientHandmadeFee();
  const finalTotal = beadTotal + handmadeFee;

  useEffect(() => {
    async function loadBeads() {
      setBeadsState("loading");

      try {
        const response = await fetch("/api/beads");
        const data = (await response.json()) as { beads?: Bead[]; error?: string };

        if (!response.ok) throw new Error(data.error || "Failed to load beads.");

        setBeads(data.beads || []);
        setBeadsState("success");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Failed to load beads.");
        setBeadsState("error");
      }
    }

    loadBeads();
  }, []);

  useEffect(() => {
    async function restoreDesign(slug: string) {
      try {
        const response = await fetch(`/api/designs?slug=${encodeURIComponent(slug)}`);
        const data = (await response.json()) as {
          design?: { items?: { bead_id: string; position: number }[]; share_slug: string };
          beads?: Bead[];
          error?: string;
        };

        if (!response.ok) throw new Error(data.error || "Failed to restore design.");

        const beadMap = new Map((data.beads || []).map((bead) => [bead.id, bead]));
        const restored = (data.design?.items || [])
          .sort((a, b) => a.position - b.position)
          .map((item) => beadMap.get(item.bead_id))
          .filter(Boolean) as Bead[];

        setSelected(restored);
        setShareSlug(data.design?.share_slug || slug);
        setShareLink(window.location.href);
        setMessage("Shared design restored.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Failed to restore design.");
      }
    }

    const slug = searchParams.get("design");
    if (slug && !restoredRef.current) {
      restoredRef.current = true;
      restoreDesign(slug);
    }
  }, [searchParams]);

  function addBead(bead: Bead) {
    if (bead.stock_quantity <= 0) return;
    setSelected((current) => [...current, bead]);
    setCreatedOrder(null);
    setMessage("");
  }

  function removeSelected(index: number) {
    setSelected((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function moveSelected(index: number, direction: -1 | 1) {
    setSelected((current) => {
      const next = [...current];
      const target = index + direction;

      if (target < 0 || target >= next.length) return current;

      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function generateShareLink() {
    if (selected.length === 0) {
      setMessage("Select at least one bead before sharing.");
      return;
    }

    setSavingShare(true);
    setMessage("");

    try {
      const response = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ beadIds: selected.map((bead) => bead.id) }),
      });
      const data = (await response.json()) as { design?: { share_slug: string }; error?: string };

      if (!response.ok || !data.design) throw new Error(data.error || "Failed to save design.");

      const link = `${window.location.origin}/diy?design=${data.design.share_slug}`;
      setShareSlug(data.design.share_slug);
      setShareLink(link);
      await navigator.clipboard?.writeText(link).catch(() => undefined);
      setMessage("Share link generated and copied.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to generate share link.");
    } finally {
      setSavingShare(false);
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (selected.length === 0) {
      setMessage("Please select beads before placing an order.");
      return;
    }

    setOrderState("loading");
    setMessage("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          beadIds: selected.map((bead) => bead.id),
          designShareSlug: shareSlug,
        }),
      });
      const data = (await response.json()) as { order?: Order; error?: string };

      if (!response.ok || !data.order) throw new Error(data.error || "Failed to place order.");

      setCreatedOrder(data.order);
      setOrderState("success");
      setMessage(`Order ${data.order.order_number} created.`);
    } catch (error) {
      setOrderState("error");
      setMessage(error instanceof Error ? error.message : "Failed to place order.");
    }
  }

  const whatsappText = createdOrder
    ? [
        `Order: ${createdOrder.order_number}`,
        `Name: ${createdOrder.customer_name}`,
        `Phone: ${createdOrder.customer_phone}`,
        `Design: ${shareLink || "No share link"}`,
        `Beads: ${selected.map((bead) => bead.english_name).join(", ")}`,
        `Total: ${formatBhd(createdOrder.total_bhd)}`,
        form.notes ? `Notes: ${form.notes}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";
  const whatsappPhone = (process.env.NEXT_PUBLIC_WHATSAPP_PHONE || "").replace(/[^\d]/g, "");
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <main className="min-h-screen px-3 py-4 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="focus-ring flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
            <ArrowLeft size={18} />
          </Link>
            <BrandLogo compact />
          </div>
          <Link href="/admin/beads" className="text-sm font-medium text-slate-500 hover:text-pine">
            Admin
          </Link>
        </header>

        {message ? (
          <div className="mb-4 rounded-lg border border-jade/20 bg-white px-4 py-3 text-sm text-pine shadow-sm">
            {message}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[330px_minmax(0,1fr)_360px] lg:items-start">
          <section className="glass-panel rounded-lg p-4 lg:sticky lg:top-4">
            <div className="mb-4">
              <h1 className="text-2xl font-semibold text-ink">Choose beads</h1>
              <p className="mt-1 text-sm text-slate-500">Tap a bead to add it to your bracelet.</p>
            </div>

            <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
              {["All", ...CATEGORIES].map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={
                    activeCategory === category
                      ? "focus-ring whitespace-nowrap rounded-full bg-pine px-3 py-2 text-sm font-semibold text-white"
                      : "focus-ring whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600"
                  }
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              {beadsState === "loading" ? (
                <div className="col-span-full flex items-center gap-2 rounded-lg bg-white p-4 text-sm text-slate-500">
                  <Loader2 className="animate-spin" size={18} />
                  Loading beads
                </div>
              ) : null}

              {filteredBeads.map((bead) => (
                <button
                  key={bead.id}
                  type="button"
                  onClick={() => addBead(bead)}
                  disabled={bead.stock_quantity <= 0}
                  className="focus-ring rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-pine disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex items-start gap-3">
                    <BeadAvatar bead={bead} size="md" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{bead.english_name}</p>
                      <p className="text-xs text-slate-500">{bead.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {bead.size_mm}mm · {formatBhd(bead.unit_price_bhd)}
                      </p>
                      <p className="mt-1 text-xs text-pine">Stock {bead.stock_quantity}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="glass-panel rounded-lg p-4">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-ink">Bracelet preview</h2>
                <p className="mt-1 text-sm text-slate-500">
                  The beads are arranged along an oval path.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelected([]);
                  setCreatedOrder(null);
                }}
                className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-blush hover:text-blush"
                title="Clear design"
              >
                <RotateCcw size={18} />
              </button>
            </div>

            <BraceletPreview beads={selected} />

            <div className="mt-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-ink">Selected sequence</h3>
                <span className="text-sm text-slate-500">{selected.length} items</span>
              </div>
              <div className="space-y-2">
                {selected.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-white/80 p-4 text-sm text-slate-500">
                    Your selected beads will appear here.
                  </p>
                ) : (
                  selected.map((bead, index) => (
                    <div
                      key={`${bead.id}-${index}`}
                      className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <BeadAvatar bead={bead} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">
                          {index + 1}. {bead.english_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {bead.category} · {bead.size_mm}mm
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSelected(index, -1)}
                          className="focus-ring h-8 w-8 rounded-md border border-slate-200 text-sm font-semibold text-slate-500 disabled:opacity-30"
                          disabled={index === 0}
                          title="Move left"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSelected(index, 1)}
                          className="focus-ring h-8 w-8 rounded-md border border-slate-200 text-sm font-semibold text-slate-500 disabled:opacity-30"
                          disabled={index === selected.length - 1}
                          title="Move right"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSelected(index)}
                          className="focus-ring flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-blush"
                          title="Remove bead"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-4">
            <OrderSummary selectedBeads={selected} />

            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-ink">Share design</h2>
                <button
                  type="button"
                  onClick={generateShareLink}
                  disabled={savingShare || selected.length === 0}
                  className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg bg-pine px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingShare ? <Loader2 className="animate-spin" size={16} /> : <Share2 size={16} />}
                  Generate
                </button>
              </div>
              {shareLink ? (
                <div className="flex items-center gap-2 rounded-lg bg-mist p-2">
                  <input
                    readOnly
                    value={shareLink}
                    className="min-w-0 flex-1 bg-transparent text-xs text-slate-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(shareLink)}
                    className="focus-ring flex h-9 w-9 items-center justify-center rounded-md bg-white text-pine"
                    title="Copy link"
                  >
                    <Clipboard size={16} />
                  </button>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Create a link that restores this exact bead order.</p>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="text-lg font-semibold text-ink">Place order</h2>
              <form className="mt-3 space-y-3" onSubmit={submitOrder}>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Name</span>
                  <input
                    required
                    value={form.customerName}
                    onChange={(event) => setForm((current) => ({ ...current, customerName: event.target.value }))}
                    className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                    placeholder="Your name"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Phone</span>
                  <input
                    required
                    value={form.customerPhone}
                    onChange={(event) => setForm((current) => ({ ...current, customerPhone: event.target.value }))}
                    className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                    placeholder="+973..."
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Notes</span>
                  <textarea
                    value={form.notes}
                    onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                    className="focus-ring mt-1 min-h-24 w-full rounded-lg border border-slate-200 px-3 py-3"
                    placeholder="Wrist size, preferred style, delivery notes..."
                  />
                </label>

                <div className="rounded-lg bg-mist p-3 text-sm">
                  <div className="flex justify-between">
                    <span>Final total</span>
                    <strong>{formatBhd(finalTotal)}</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={orderState === "loading" || selected.length === 0}
                  className="focus-ring inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {orderState === "loading" ? <Loader2 className="animate-spin" size={18} /> : null}
                  Save order
                </button>
              </form>

              {createdOrder ? (
                <div className="mt-4 rounded-lg border border-jade/20 bg-jade/10 p-3">
                  <p className="text-sm font-semibold text-pine">
                    Created: {createdOrder.order_number}
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#25D366] px-4 py-2 font-semibold text-white"
                  >
                    Send via WhatsApp
                  </a>
                </div>
              ) : null}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
