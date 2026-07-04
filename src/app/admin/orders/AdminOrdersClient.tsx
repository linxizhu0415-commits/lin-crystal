"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminNav } from "@/components/AdminNav";
import { BeadAvatar } from "@/components/BeadAvatar";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { formatBhd } from "@/lib/money";
import type { Order, OrderItem, OrderStatus } from "@/lib/types";

function groupOrderItems(items: OrderItem[]) {
  const grouped = new Map<string, OrderItem & { displayQuantity: number; subtotal: number }>();

  items.forEach((item) => {
    const key = `${item.bead_id || item.bead_name}-${item.unit_price_bhd}`;
    const existing = grouped.get(key);

    if (existing) {
      existing.displayQuantity += item.quantity;
      existing.subtotal += Number(item.unit_price_bhd) * item.quantity;
      return;
    }

    grouped.set(key, {
      ...item,
      displayQuantity: item.quantity,
      subtotal: Number(item.unit_price_bhd) * item.quantity,
    });
  });

  return Array.from(grouped.values());
}

export function AdminOrdersClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [message, setMessage] = useState("");
  const statusOptions = useMemo(() => Object.keys(ORDER_STATUS_LABELS) as OrderStatus[], []);

  async function loadOrders() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/orders");
      const data = (await response.json()) as { orders?: Order[]; error?: string };

      if (response.status === 401) {
        setRequiresLogin(true);
        return;
      }

      if (!response.ok) throw new Error(data.error || "Failed to load orders.");

      setOrders(data.orders || []);
      setRequiresLogin(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to load orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function updateStatus(orderId: string, status: OrderStatus) {
    setMessage("");

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json()) as { order?: Order; error?: string };

      if (!response.ok || !data.order) throw new Error(data.error || "Failed to update order.");

      setOrders((current) => current.map((order) => (order.id === orderId ? data.order! : order)));
      setMessage("Order status updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to update order.");
    }
  }

  if (requiresLogin) {
    return (
      <main className="min-h-screen px-4 py-5">
        <AdminNav />
        <AdminLogin onLoggedIn={loadOrders} />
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

        <section className="glass-panel rounded-lg p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-ink">Orders</h1>
              <p className="text-sm text-slate-500">Review customer details and bead selections.</p>
            </div>
            <button
              type="button"
              onClick={loadOrders}
              className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 rounded-lg bg-white p-4 text-sm text-slate-500">
              <Loader2 className="animate-spin" size={18} />
              Loading orders
            </div>
          ) : orders.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              No orders yet.
            </p>
          ) : (
            <div className="grid gap-4">
              {orders.map((order) => {
                const items = [...(order.order_items || [])].sort((a, b) => a.position - b.position);
                const groupedItems = groupOrderItems(items);

                return (
                  <article key={order.id} className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h2 className="text-lg font-semibold text-ink">{order.order_number}</h2>
                        <p className="text-sm text-slate-500">
                          {new Date(order.created_at).toLocaleString()} · {order.customer_name} ·{" "}
                          {order.customer_phone}
                        </p>
                        {order.notes ? <p className="mt-2 text-sm text-slate-600">{order.notes}</p> : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          onChange={(event) => updateStatus(order.id, event.target.value as OrderStatus)}
                          className="focus-ring rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status}>
                              {ORDER_STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
                      <div className="rounded-lg bg-mist p-3">
                        <p className="mb-2 text-sm font-semibold text-ink">Bead details</p>
                        <div className="space-y-2">
                          {groupedItems.map((item) => (
                            <div key={`${item.bead_id}-${item.unit_price_bhd}`} className="flex items-center gap-3">
                              <BeadAvatar
                                bead={{
                                  english_name: item.bead_english_name,
                                  image_url: item.bead_image_url,
                                  category: item.category,
                                }}
                                size="sm"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-ink">
                                  {item.bead_english_name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {item.displayQuantity} × {formatBhd(item.unit_price_bhd)}
                                </p>
                              </div>
                              <strong className="text-sm">{formatBhd(item.subtotal)}</strong>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 p-3 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Beads</span>
                          <strong>{formatBhd(order.bead_total_bhd)}</strong>
                        </div>
                        <div className="mt-2 flex justify-between">
                          <span className="text-slate-500">Handmade fee</span>
                          <strong>{formatBhd(order.handmade_fee_bhd)}</strong>
                        </div>
                        <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-base">
                          <span className="font-semibold">Total</span>
                          <strong className="text-pine">{formatBhd(order.total_bhd)}</strong>
                        </div>
                        {order.design_share_slug ? (
                          <a
                            href={`/diy?design=${order.design_share_slug}`}
                            className="mt-3 block rounded-lg bg-pine px-3 py-2 text-center text-sm font-semibold text-white"
                          >
                            Open design
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
