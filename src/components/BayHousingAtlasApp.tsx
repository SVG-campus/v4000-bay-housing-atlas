"use client";

import React, { useEffect, useMemo, useState } from "react";
import rawData from "@/data/bay_housing_data.json";

type TabKey = "listings" | "calculator" | "commute" | "shortlist";

interface CustomEntry {
  id: string;
  domain: string;
  title: string;
  tier: string;
  notes: string;
  createdAt: string;
}

const STORAGE_KEY = "aw_v4000_bay_housing_v1";

export default function BayHousingAtlasApp() {
  const [tab, setTab] = useState<TabKey>("listings");
  const [maxRent, setMaxRent] = useState<number>(2250);
  const [targetHub, setTargetHub] = useState<"all" | "apple" | "meta">("all");
  const [simRent, setSimRent] = useState<number>(1899);
  const [simUtils, setSimUtils] = useState<number>(150);
  const [simLiving, setSimLiving] = useState<number>(1150);
  const [shortlisted, setShortlisted] = useState<Record<string, boolean>>({});
  const [customEntries, setCustomEntries] = useState<CustomEntry[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newTier, setNewTier] = useState("Tour Scheduled");
  const [newNotes, setNewNotes] = useState("");
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setCustomEntries(d.customEntries || []);
          const map: Record<string, boolean> = {};
          Object.entries(d.domainNotes || {}).forEach(([k, v]) => {
            if (v === "SHORTLIST") map[k] = true;
          });
          setShortlisted(map);
          return;
        }
      } catch {
        // fallback localStorage
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          setCustomEntries(p.customEntries || []);
          setShortlisted(p.shortlisted || {});
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  async function persist(nextEntries: CustomEntry[], nextShort: Record<string, boolean>) {
    setCustomEntries(nextEntries);
    setShortlisted(nextShort);
    const domainNotes: Record<string, string> = {};
    Object.entries(nextShort).forEach(([k, v]) => {
      if (v) domainNotes[k] = "SHORTLIST";
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ customEntries: nextEntries, shortlisted: nextShort }));
    } catch {
      // ignore
    }
    try {
      const res = await fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customEntries: nextEntries, domainNotes }),
      });
      setSaveMsg(res.ok ? "Synced to Vercel Blob" : "Saved locally");
    } catch {
      setSaveMsg("Saved locally");
    }
  }

  function toggleShortlist(id: string) {
    persist(customEntries, { ...shortlisted, [id]: !shortlisted[id] });
  }

  function addTourNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const entry: CustomEntry = {
      id: `APT-${Date.now()}`,
      domain: "Bay Area Housing",
      title: newTitle.trim(),
      tier: newTier,
      notes: newNotes.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    persist([entry, ...customEntries], shortlisted);
    setNewTitle("");
    setNewNotes("");
  }

  const pockets = rawData.housing_pockets_ranked || [];
  const filteredPockets = useMemo(() => {
    return pockets.filter((p) => {
      if (p.rent_usd > maxRent) return false;
      if (targetHub === "apple" && p.commute_apple_min > 15) return false;
      if (targetHub === "meta" && p.commute_meta_min > 20) return false;
      return true;
    });
  }, [pockets, maxRent, targetHub]);

  const monthlyAprInflow = 8660;
  const simTotalOutflow = simRent + simUtils + simLiving;
  const simMonthlyNet = monthlyAprInflow - simTotalOutflow;
  const simNineMonthNet = simMonthlyNet * 9;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "listings", label: `Verified Cheap Studios (${pockets.length})` },
    { key: "calculator", label: "Apr Move Savings & Cashflow Simulator" },
    { key: "commute", label: "Apple / Meta / Amazon Commute Matrix" },
    { key: "shortlist", label: "Saved Tour Shortlist & Checklist" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                {rawData.meta?.system_tag || "AW-V4000-BAY-HOUSING-ATLAS"}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                Palo Alto &ndash; Cupertino Solo Studio &amp; April 2027 Relocation Atlas
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Ranked on {rawData.meta?.gpu_receipt?.gpu_hardware || "RunPod RTX 4090"} &bull; Cupertino Avg: $
                {rawData.meta?.cupertino_studio_avg_usd}/mo &bull; Palo Alto Avg: $
                {rawData.meta?.palo_alto_studio_avg_usd}/mo &bull; {saveMsg || "Blob Ready"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                Cheapest Live Solo Floor: $1,800&ndash;$1,899/mo
              </div>
              <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300">
                Age 55+/62+ Senior Units Excluded
              </div>
            </div>
          </div>

          <nav className="mt-5 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  tab === t.key
                    ? "bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/20"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {tab === "listings" && (
          <div className="space-y-6">
            <section className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {(rawData.bay_neighborhood_guidance || []).map((g, i) => (
                <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <p className="text-xs font-bold text-cyan-300">{g.zone}</p>
                  <p className="mt-1.5 text-xs text-slate-300">{g.why}</p>
                </div>
              ))}
            </section>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-300">Max Rent: ${maxRent}/mo</span>
                <input
                  type="range"
                  min={1800}
                  max={2400}
                  step={50}
                  value={maxRent}
                  onChange={(e) => setMaxRent(Number(e.target.value))}
                  className="accent-cyan-400"
                />
              </div>
              <div className="flex gap-2">
                {(
                  [
                    ["all", "All South Bay / Peninsula"],
                    ["apple", "<=15m Apple Park"],
                    ["meta", "<=20m Meta MPK"],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setTargetHub(k)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      targetHub === k ? "bg-cyan-400 text-slate-950" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filteredPockets.map((p) => {
                const isSaved = !!shortlisted[p.id];
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col justify-between rounded-xl border p-5 ${
                      isSaved ? "border-emerald-500/60 bg-emerald-950/20" : "border-slate-800 bg-slate-900/70"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded bg-cyan-400/15 px-2 py-0.5 text-xs font-bold text-cyan-300">
                            v4000 Rank #{p.v4000_rank} &bull; {p.v4000_score}
                          </span>
                          <h3 className="mt-2 text-lg font-bold text-white">{p.property}</h3>
                          <p className="text-xs font-semibold text-emerald-300">{p.pocket}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-extrabold text-white">${p.rent_usd.toLocaleString()}</p>
                          <p className="text-[11px] text-slate-400">{p.unit_type}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-slate-300">{p.notes}</p>
                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-center text-xs">
                        <div>
                          <p className="text-slate-400">Apple Park</p>
                          <p className="font-bold text-white">{p.commute_apple_min} min</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Meta MPK</p>
                          <p className="font-bold text-white">{p.commute_meta_min} min</p>
                        </div>
                        <div>
                          <p className="text-slate-400">vs Cupertino Avg</p>
                          <p className="font-bold text-emerald-400">+${p.savings_vs_cupertino_avg}/mo</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                      <button
                        onClick={() => toggleShortlist(p.id)}
                        className={`rounded px-2.5 py-1 font-semibold ${
                          isSaved
                            ? "bg-emerald-500 text-slate-950"
                            : "border border-slate-700 text-slate-300 hover:border-emerald-400"
                        }`}
                      >
                        {isSaved ? "Shortlisted" : "Shortlist Tour"}
                      </button>
                      <span className="text-slate-500">{p.verification}</span>
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-cyan-400 hover:underline"
                      >
                        Open Listing &rarr;
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "calculator" && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h2 className="text-lg font-bold text-white">
                Interactive Apr&ndash;Dec 2027 Solo Rent &amp; Savings Calculator ($2k/wk Run-Rate)
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                  <label className="text-xs font-semibold text-slate-400">Target Studio Rent: ${simRent}/mo</label>
                  <input
                    type="range"
                    min={1750}
                    max={3200}
                    step={25}
                    value={simRent}
                    onChange={(e) => setSimRent(Number(e.target.value))}
                    className="mt-2 w-full accent-cyan-400"
                  />
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                  <label className="text-xs font-semibold text-slate-400">Utilities + Internet: ${simUtils}/mo</label>
                  <input
                    type="range"
                    min={80}
                    max={300}
                    step={10}
                    value={simUtils}
                    onChange={(e) => setSimUtils(Number(e.target.value))}
                    className="mt-2 w-full accent-cyan-400"
                  />
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                  <label className="text-xs font-semibold text-slate-400">Food + Transit + Misc: ${simLiving}/mo</label>
                  <input
                    type="range"
                    min={700}
                    max={2200}
                    step={50}
                    value={simLiving}
                    onChange={(e) => setSimLiving(Number(e.target.value))}
                    className="mt-2 w-full accent-cyan-400"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-400">Apr+ Gross Monthly Inflow (~$2k/wk)</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-400">${monthlyAprInflow.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-400">Projected Monthly Pretax Surplus</p>
                  <p className="mt-1 text-2xl font-extrabold text-cyan-300">${simMonthlyNet.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-400">Apr&ndash;Dec (9-Month) Cumulative Surplus</p>
                  <p className="mt-1 text-2xl font-extrabold text-white">${simNineMonthNet.toLocaleString()}</p>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="text-lg font-bold text-white">Full 2027 Monthly Cashflow Baseline</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-3">Month</th>
                      <th className="py-2 pr-3">Inflow</th>
                      <th className="py-2 pr-3">Rent</th>
                      <th className="py-2 pr-3">Living</th>
                      <th className="py-2 pr-3">Wardrobe</th>
                      <th className="py-2 pr-3">Net Pretax</th>
                      <th className="py-2">Cum Pretax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(rawData.cashflow_budget_2027 || []).map((m, i) => (
                      <tr key={i} className="border-b border-slate-800/60">
                        <td className="py-2 pr-3 font-semibold text-white">{m.month}</td>
                        <td className="py-2 pr-3 text-emerald-400">${m.gross_inflow.toLocaleString()}</td>
                        <td className="py-2 pr-3">${m.rent.toLocaleString()}</td>
                        <td className="py-2 pr-3">${m.living_base.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-amber-300">${m.wardrobe_tranche.toLocaleString()}</td>
                        <td className="py-2 pr-3 font-semibold text-cyan-300">
                          ${m.net_pretax_savings.toLocaleString()}
                        </td>
                        <td className="py-2 font-bold text-white">${m.cum_pretax_cash.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {tab === "commute" && (
          <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="text-lg font-bold text-white">Commute &amp; Savings Matrix Across All 10 Verified Studios</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Property</th>
                    <th className="py-2 pr-3">Rent</th>
                    <th className="py-2 pr-3">Apple Park</th>
                    <th className="py-2 pr-3">Meta MPK</th>
                    <th className="py-2 pr-3">Amazon SVL</th>
                    <th className="py-2">Savings vs PA $3,107</th>
                  </tr>
                </thead>
                <tbody>
                  {pockets.map((p) => (
                    <tr key={p.id} className="border-b border-slate-800/60">
                      <td className="py-2 pr-3 font-bold text-cyan-300">#{p.v4000_rank}</td>
                      <td className="py-2 pr-3 font-semibold text-white">{p.property}</td>
                      <td className="py-2 pr-3 text-emerald-300">${p.rent_usd.toLocaleString()}</td>
                      <td className="py-2 pr-3">{p.commute_apple_min}m</td>
                      <td className="py-2 pr-3">{p.commute_meta_min}m</td>
                      <td className="py-2 pr-3">{p.commute_amazon_svl_min}m</td>
                      <td className="py-2 font-semibold text-emerald-400">+${p.savings_vs_palo_alto_avg}/mo</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "shortlist" && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h2 className="text-lg font-bold text-white">Shortlisted Properties for March 2027 Tours</h2>
              <div className="mt-3 space-y-2">
                {pockets.filter((p) => shortlisted[p.id]).length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No properties shortlisted yet &mdash; click &ldquo;Shortlist Tour&rdquo; on any studio in Tab 1.
                  </p>
                ) : (
                  pockets
                    .filter((p) => shortlisted[p.id])
                    .map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3 text-sm"
                      >
                        <div>
                          <span className="font-bold text-white">{p.property}</span> &bull;{" "}
                          <span className="text-emerald-300">${p.rent_usd}/mo</span>
                        </div>
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-cyan-400 hover:underline"
                        >
                          Open &rarr;
                        </a>
                      </div>
                    ))
                )}
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="font-bold text-white">Add Private Landlord / Craigslist / Tour Note</h3>
              <form onSubmit={addTourNote} className="mt-3 grid gap-3 sm:grid-cols-4">
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Address / Complex / Private ADU"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
                />
                <input
                  value={newTier}
                  onChange={(e) => setNewTier(e.target.value)}
                  placeholder="Status"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300"
                >
                  Save Note
                </button>
                <input
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Included utilities, parking, lease length, deposit..."
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-4"
                />
              </form>
              {customEntries.length > 0 && (
                <div className="mt-4 space-y-2">
                  {customEntries.map((ce) => (
                    <div key={ce.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                      <span className="font-bold text-cyan-300">[{ce.tier}]</span>{" "}
                      <span className="font-semibold text-white">{ce.title}</span> &mdash; {ce.notes} ({ce.createdAt})
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
