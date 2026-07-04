"use client";

import { FormEvent, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminNav } from "@/components/AdminNav";
import { BeadAvatar } from "@/components/BeadAvatar";
import { CATEGORIES } from "@/lib/constants";
import { formatBhd } from "@/lib/money";
import type { Bead, BeadCategory } from "@/lib/types";

type BeadForm = {
  name: string;
  english_name: string;
  size_mm: string;
  unit_price_bhd: string;
  stock_quantity: string;
  category: BeadCategory;
  effects: string;
  active: boolean;
};

const emptyForm: BeadForm = {
  name: "",
  english_name: "",
  size_mm: "8",
  unit_price_bhd: "0.500",
  stock_quantity: "10",
  category: "Rose Quartz",
  effects: "",
  active: true,
};

export function AdminBeadsClient() {
  const [beads, setBeads] = useState<Bead[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<Bead | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [form, setForm] = useState<BeadForm>(emptyForm);

  async function loadBeads() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/beads?admin=true");
      const data = (await response.json()) as { beads?: Bead[]; error?: string };

      if (response.status === 401) {
        setRequiresLogin(true);
        return;
      }

      if (!response.ok) throw new Error(data.error || "Failed to load beads.");

      setBeads(data.beads || []);
      setRequiresLogin(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to load beads.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBeads();
  }, []);

  function startEdit(bead: Bead) {
    setEditing(bead);
    setImageFile(null);
    setForm({
      name: bead.name,
      english_name: bead.english_name,
      size_mm: String(bead.size_mm),
      unit_price_bhd: String(bead.unit_price_bhd),
      stock_quantity: String(bead.stock_quantity),
      category: bead.category,
      effects: bead.effects || "",
      active: bead.active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditing(null);
    setImageFile(null);
    setForm(emptyForm);
  }

  async function saveBead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      formData.append(key, String(value));
    });
    if (imageFile) formData.append("image", imageFile);

    try {
      const response = await fetch(editing ? `/api/beads/${editing.id}` : "/api/beads", {
        method: editing ? "PUT" : "POST",
        body: formData,
      });
      const data = (await response.json()) as { error?: string };

      if (response.status === 401) {
        setRequiresLogin(true);
        return;
      }

      if (!response.ok) throw new Error(data.error || "Failed to save bead.");

      setMessage(editing ? "Bead updated." : "Bead created.");
      resetForm();
      await loadBeads();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to save bead.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteBead(bead: Bead) {
    if (!window.confirm(`Delete ${bead.english_name}?`)) return;

    setMessage("");

    try {
      const response = await fetch(`/api/beads/${bead.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) throw new Error(data.error || "Failed to delete bead.");

      setMessage("Bead deleted.");
      await loadBeads();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to delete bead.");
    }
  }

  if (requiresLogin) {
    return (
      <main className="min-h-screen px-4 py-5">
        <AdminNav />
        <AdminLogin onLoggedIn={loadBeads} />
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <AdminNav />

        {message ? (
          <div className="mb-4 rounded-lg border border-jade/20 bg-white px-4 py-3 text-sm text-pine shadow-sm">
            {message}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[390px_minmax(0,1fr)] lg:items-start">
          <section className="glass-panel rounded-lg p-4 lg:sticky lg:top-4">
            <div className="mb-4 flex items-center gap-2">
              <Plus className="text-pine" size={20} />
              <h1 className="text-xl font-semibold text-ink">
                {editing ? "Edit bead" : "Add bead"}
              </h1>
            </div>

            <form className="space-y-3" onSubmit={saveBead}>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Chinese name</span>
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">English name</span>
                <input
                  required
                  value={form.english_name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, english_name: event.target.value }))
                  }
                  className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Size mm</span>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.1"
                    value={form.size_mm}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, size_mm: event.target.value }))
                    }
                    className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Price BHD</span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.unit_price_bhd}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, unit_price_bhd: event.target.value }))
                    }
                    className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Stock</span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock_quantity}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, stock_quantity: event.target.value }))
                    }
                    className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Category</span>
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, category: event.target.value as BeadCategory }))
                    }
                    className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Effects</span>
                <textarea
                  value={form.effects}
                  onChange={(event) => setForm((current) => ({ ...current, effects: event.target.value }))}
                  className="focus-ring mt-1 min-h-24 w-full rounded-lg border border-slate-200 px-3 py-3"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => setImageFile(event.target.files?.[0] || null)}
                  className="focus-ring mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-3">
                <span className="text-sm font-medium text-slate-700">Active on storefront</span>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                  className="h-5 w-5 accent-pine"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-pine px-4 py-2 font-semibold text-white disabled:opacity-60"
                >
                  {saving ? <Loader2 className="animate-spin" size={18} /> : null}
                  {editing ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="focus-ring min-h-11 rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600"
                >
                  Reset
                </button>
              </div>
            </form>
          </section>

          <section className="glass-panel rounded-lg p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-ink">Bead inventory</h2>
                <p className="text-sm text-slate-500">{beads.length} records</p>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 rounded-lg bg-white p-4 text-sm text-slate-500">
                <Loader2 className="animate-spin" size={18} />
                Loading inventory
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {beads.map((bead) => (
                  <article key={bead.id} className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex gap-3">
                      <BeadAvatar bead={bead} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate font-semibold text-ink">{bead.english_name}</h3>
                            <p className="text-sm text-slate-500">{bead.name}</p>
                          </div>
                          <span className="rounded-full bg-mist px-2 py-1 text-xs font-semibold text-slate-600">
                            {bead.active ? "Active" : "Hidden"}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">
                          {bead.category} · {bead.size_mm}mm · {formatBhd(bead.unit_price_bhd)}
                        </p>
                        <p className="text-sm text-slate-500">Stock {bead.stock_quantity}</p>
                        {bead.effects ? (
                          <p className="mt-2 line-clamp-2 text-sm text-slate-500">{bead.effects}</p>
                        ) : null}
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(bead)}
                            className="focus-ring inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:border-pine hover:text-pine"
                          >
                            <Pencil size={15} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBead(bead)}
                            className="focus-ring inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold text-blush"
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
