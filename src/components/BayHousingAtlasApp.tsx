"use client";

import React, { useEffect, useMemo, useState } from "react";
import rawData from "@/data/bay_housing_data.json";

type TabKey =
  | "listings"
  | "essentials"
  | "phasing"
  | "rental"
  | "calculator"
  | "commute"
  | "shortlist";

interface CustomEntry {
  id: string;
  domain: string;
  title: string;
  tier: string;
  notes: string;
  createdAt: string;
}

interface ExtraLink {
  label: string;
  url: string;
}

interface CatalogSku {
  category: string;
  tier: number;
  sku_id: string;
  name: string;
  price_usd: number;
  recommended_qty: number;
  phase: number;
  v4000_score: number;
  utility_per_100usd: number;
  category_label: string;
  price_note: string;
  repeat_rule: string;
  verification: string;
  url: string;
  extra_links: ExtraLink[];
}

interface CuratedPhaseItem {
  name: string;
  price_usd: number;
  url: string;
  why: string;
}

interface RentalRow {
  service: string;
  monthly_usd: number;
  setup_fees_usd: number;
  cost_6mo: number;
  cost_12mo: number;
  year1_equity_usd: number;
  breakeven_vs_day1_buy_days: number;
  verdict: string;
}

interface HousingAtlasData {
  meta: {
    system_tag?: string;
    gpu_receipt?: { gpu_hardware?: string };
    cupertino_studio_avg_usd?: number;
    palo_alto_studio_avg_usd?: number;
  };
  housing_pockets_ranked: Array<{
    id: string;
    pocket: string;
    property: string;
    unit_type: string;
    rent_usd: number;
    commute_apple_min: number;
    commute_meta_min: number;
    commute_amazon_svl_min: number;
    savings_vs_cupertino_avg: number;
    savings_vs_palo_alto_avg: number;
    transit_fit: string;
    url: string;
    verification: string;
    notes: string;
    v4000_score: number;
    commute_rent_utility: number;
    hjb_savings_safety: number;
    v4000_rank: number;
  }>;
  cashflow_budget_2027: Array<{
    month: string;
    gross_inflow: number;
    living_base: number;
    wardrobe_tranche: number;
    rent: number;
    notes: string;
    total_outflow: number;
    net_pretax_savings: number;
    cum_gross_inflow: number;
    cum_pretax_cash: number;
  }>;
  bay_neighborhood_guidance: Array<{ zone: string; why: string }>;
  home_gpu_receipt?: {
    pod_id?: string;
    selected_gpu?: string;
    gpu_hardware?: string;
    wall_seconds?: number;
  };
  home_gpu_telemetry?: {
    model?: string;
    gpu_name?: string;
    elapsed_gpu_seconds?: number;
    banach_contraction?: {
      gamma: number;
      final_linf_residual: number;
      iterations: number;
      converged: boolean;
    };
    tier_totals_all_15_categories?: {
      tier1_starter_complete_usd: number;
      tier2_bifl_complete_usd: number;
      tier3_apex_legacy_usd: number;
      phase1_must_buy_day1_usd: number;
      phase2_buy_next_wk2_4_usd: number;
    };
  };
  home_essentials_catalog?: CatalogSku[];
  phased_acquisition_plan?: {
    phase1_must_buy_day1?: {
      title: string;
      target_timing: string;
      subtotal_usd: number;
      est_with_9pct_ca_tax_usd: number;
      items: CatalogSku[];
    };
    phase2_buy_next_wk2_4?: {
      title: string;
      target_timing: string;
      optimal_mixed_subtotal_usd: number;
      pure_tier2_step_usd: number;
      items: CuratedPhaseItem[];
    };
    phase3_month2_3_hosting?: {
      title: string;
      target_timing: string;
      optimal_mixed_subtotal_usd: number;
      items: CuratedPhaseItem[];
    };
    phase4_got_everything_master?: {
      title: string;
      all_tier1_complete_usd: number;
      v4000_optimal_mixed_complete_usd: number;
      all_tier2_bifl_complete_usd: number;
      all_tier3_apex_legacy_usd: number;
    };
  };
  furnishing_service_comparison?: RentalRow[];
}

const data = rawData as unknown as HousingAtlasData;
const STORAGE_KEY = "aw_v4000_bay_housing_v1";

export default function BayHousingAtlasApp() {
  const [tab, setTab] = useState<TabKey>("listings");
  const [maxRent, setMaxRent] = useState<number>(3650);
  const [targetHub, setTargetHub] = useState<"all" | "apple" | "meta">("all");
  const [tierFilter, setTierFilter] = useState<number | "all">("all");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [itemSearch, setItemSearch] = useState<string>("");
  const [simRent, setSimRent] = useState<number>(2995);
  const [simUtils, setSimUtils] = useState<number>(150);
  const [simLiving, setSimLiving] = useState<number>(1150);
  const [shortlisted, setShortlisted] = useState<Record<string, boolean>>({});
  const [ownedSkus, setOwnedSkus] = useState<Record<string, boolean>>({});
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
          const shortMap: Record<string, boolean> = {};
          const ownMap: Record<string, boolean> = {};
          Object.entries(d.domainNotes || {}).forEach(([k, v]) => {
            if (v === "SHORTLIST") shortMap[k] = true;
            if (v === "OWNED" && k.startsWith("OWN_")) ownMap[k.slice(4)] = true;
          });
          setShortlisted(shortMap);
          setOwnedSkus(ownMap);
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
          setOwnedSkus(p.ownedSkus || {});
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  async function persist(
    nextEntries: CustomEntry[],
    nextShort: Record<string, boolean>,
    nextOwned: Record<string, boolean>
  ) {
    setCustomEntries(nextEntries);
    setShortlisted(nextShort);
    setOwnedSkus(nextOwned);
    const domainNotes: Record<string, string> = {};
    Object.entries(nextShort).forEach(([k, v]) => {
      if (v) domainNotes[k] = "SHORTLIST";
    });
    Object.entries(nextOwned).forEach(([k, v]) => {
      if (v) domainNotes[`OWN_${k}`] = "OWNED";
    });
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ customEntries: nextEntries, shortlisted: nextShort, ownedSkus: nextOwned })
      );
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
    persist(customEntries, { ...shortlisted, [id]: !shortlisted[id] }, ownedSkus);
  }

  function toggleOwned(skuId: string) {
    persist(customEntries, shortlisted, { ...ownedSkus, [skuId]: !ownedSkus[skuId] });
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
    persist([entry, ...customEntries], shortlisted, ownedSkus);
    setNewTitle("");
    setNewNotes("");
  }

  const pockets = data.housing_pockets_ranked || [];
  const filteredPockets = useMemo(() => {
    return pockets.filter((p) => {
      if (p.rent_usd > maxRent) return false;
      if (targetHub === "apple" && p.commute_apple_min > 15) return false;
      if (targetHub === "meta" && p.commute_meta_min > 20) return false;
      return true;
    });
  }, [pockets, maxRent, targetHub]);

  const essentials = useMemo(() => data.home_essentials_catalog || [], []);
  const categories = useMemo(() => {
    const seen = new Set<string>();
    essentials.forEach((x) => seen.add(x.category_label));
    return Array.from(seen);
  }, [essentials]);

  const filteredEssentials = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return essentials.filter((item) => {
      if (tierFilter !== "all" && item.tier !== tierFilter) return false;
      if (catFilter !== "all" && item.category_label !== catFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category_label.toLowerCase().includes(q) &&
        !item.repeat_rule.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [essentials, tierFilter, catFilter, itemSearch]);

  const phasing = data.phased_acquisition_plan;
  const rentals = data.furnishing_service_comparison || [];
  const homeTel = data.home_gpu_telemetry;

  const monthlyAprInflow = 8660;
  const simTotalOutflow = simRent + simUtils + simLiving;
  const simMonthlyNet = monthlyAprInflow - simTotalOutflow;
  const simNineMonthNet = simMonthlyNet * 9;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "listings", label: `Verified 2BR & 1BR+Office (${pockets.length})` },
    { key: "essentials", label: `Home Essentials T1-T3 (${essentials.length})` },
    { key: "phasing", label: "Move-In Buy Lists (1-4)" },
    { key: "rental", label: "Rental Services vs Owning ($1k/mo?)" },
    { key: "calculator", label: "Apr Move Cashflow Simulator" },
    { key: "commute", label: "Commute Matrix" },
    { key: "shortlist", label: "Tour Shortlist" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                {data.meta?.system_tag || "AW-V4000-BAY-HOUSING-ATLAS"}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                Palo Alto &ndash; Cupertino 2BR &amp; 1BR+Office Housing, Essentials &amp; Move-In Atlas
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Ranked on {data.meta?.gpu_receipt?.gpu_hardware || data.home_gpu_receipt?.gpu_hardware || "RunPod RTX 4090"} &bull;{" "}
                Cupertino 2BR Avg: ${(data.meta as any)?.cupertino_2br_avg_usd || 4500}/mo &bull; Palo Alto 2BR Avg: $
                {(data.meta as any)?.palo_alto_2br_avg_usd || 4515}/mo &bull; {saveMsg || "Blob Ready"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                Cheapest Live 2BR Floor: $2,895&ndash;$2,995/mo (vs $4,500+ Avg)
              </div>
              <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300">
                Day-1 Move-In Kit: ${phasing?.phase1_must_buy_day1?.subtotal_usd.toLocaleString() || "1,686.82"}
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
              {(data.bay_neighborhood_guidance || []).map((g, i) => (
                <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <p className="text-xs font-bold text-cyan-300">{g.zone}</p>
                  <p className="mt-1.5 text-xs text-slate-300">{g.why}</p>
                </div>
              ))}
            </section>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-300">Max Rent (2BR / 1BR+Den): ${maxRent}/mo</span>
                <input
                  type="range"
                  min={2800}
                  max={4200}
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

        {tab === "essentials" && (
          <div className="space-y-6">
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-400">All 15 Categories: Tier 1 Complete</p>
                <p className="mt-1 text-xl font-extrabold text-emerald-400">
                  ${homeTel?.tier_totals_all_15_categories?.tier1_starter_complete_usd.toLocaleString() || "3,740.77"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Zero-compromise functional starter kit</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-400">All 15 Categories: Tier 2 BIFL</p>
                <p className="mt-1 text-xl font-extrabold text-cyan-300">
                  ${homeTel?.tier_totals_all_15_categories?.tier2_bifl_complete_usd.toLocaleString() || "10,459.82"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Solid walnut, 5-ply clad, 820 GSM, HEPA</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-400">All 15 Categories: Tier 3 Apex</p>
                <p className="mt-1 text-xl font-extrabold text-amber-300">
                  ${homeTel?.tier_totals_all_15_categories?.tier3_apex_legacy_usd.toLocaleString() || "23,674.41"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">DWR Eames, Knoll Saarinen, LG OLED, PS5 Pro</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-400">v4000 Optimal Mixed Complete</p>
                <p className="mt-1 text-xl font-extrabold text-white">
                  ${phasing?.phase4_got_everything_master?.v4000_optimal_mixed_complete_usd.toLocaleString() || "5,796.64"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Banach L&infin;={homeTel?.banach_contraction?.final_linf_residual ?? 0.0} ({homeTel?.banach_contraction?.iterations ?? 14} iters)
                </p>
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex gap-1.5">
                {(["all", 1, 2, 3] as const).map((t) => (
                  <button
                    key={String(t)}
                    onClick={() => setTierFilter(t)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      tierFilter === t ? "bg-cyan-400 text-slate-950" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {t === "all" ? "All Tiers (45)" : `Tier ${t}`}
                  </button>
                ))}
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
              >
                <option value="all">All 15 Home Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Search bed, knife, TV, sofa, blinds, towels..."
                className="min-w-[220px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredEssentials.map((item) => {
                const isOwned = !!ownedSkus[item.sku_id];
                const tierColor =
                  item.tier === 1
                    ? "bg-emerald-500/15 text-emerald-300"
                    : item.tier === 2
                    ? "bg-cyan-500/15 text-cyan-300"
                    : "bg-amber-500/15 text-amber-300";
                return (
                  <div
                    key={item.sku_id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      isOwned ? "border-emerald-500/60 bg-emerald-950/20" : "border-slate-800 bg-slate-900/70"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${tierColor}`}>
                          Tier {item.tier} &bull; Phase {item.phase} &bull; v4000 {item.v4000_score}
                        </span>
                        <span className="text-base font-extrabold text-white">
                          ${item.price_usd.toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {item.category_label}
                      </p>
                      <h3 className="mt-1 text-sm font-bold text-white">{item.name}</h3>
                      <p className="mt-1 text-[11px] font-semibold text-cyan-300">{item.price_note}</p>
                      <p className="mt-2 text-xs text-slate-300">{item.repeat_rule}</p>
                      {item.extra_links && item.extra_links.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {item.extra_links.map((el, idx) => (
                            <a
                              key={idx}
                              href={el.url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-cyan-300 hover:border-cyan-400"
                            >
                              {el.label} &rarr;
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-2.5 text-[11px]">
                      <button
                        onClick={() => toggleOwned(item.sku_id)}
                        className={`rounded px-2 py-1 font-semibold ${
                          isOwned
                            ? "bg-emerald-500 text-slate-950"
                            : "border border-slate-700 text-slate-300 hover:border-emerald-400"
                        }`}
                      >
                        {isOwned ? "Owned" : "Mark Owned"}
                      </button>
                      <span className="text-slate-500">{item.verification}</span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-cyan-400 hover:underline"
                      >
                        Buy Link &rarr;
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "phasing" && phasing && (
          <div className="space-y-6">
            <section className="grid gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-4">
                <p className="text-xs font-bold uppercase text-emerald-300">List 1: Must-Buy Day 1</p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  ${phasing.phase1_must_buy_day1?.subtotal_usd.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  ~${phasing.phase1_must_buy_day1?.est_with_9pct_ca_tax_usd.toLocaleString()} incl. 9.13% CA tax
                </p>
              </div>
              <div className="rounded-xl border border-cyan-500/40 bg-cyan-950/20 p-4">
                <p className="text-xs font-bold uppercase text-cyan-300">List 2: Buy-Next (Wks 2&ndash;4)</p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  ${phasing.phase2_buy_next_wk2_4?.optimal_mixed_subtotal_usd.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Pure Tier 2 alt: ${phasing.phase2_buy_next_wk2_4?.pure_tier2_step_usd.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4">
                <p className="text-xs font-bold uppercase text-amber-300">List 3: Need-Later (Mo 2&ndash;3)</p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  ${phasing.phase3_month2_3_hosting?.optimal_mixed_subtotal_usd.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-300">Sofa, 65&Prime; MiniLED TV, Console, Clad Set</p>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
                <p className="text-xs font-bold uppercase text-slate-300">List 4: Complete Apartment</p>
                <p className="mt-1 text-2xl font-extrabold text-cyan-300">
                  ${phasing.phase4_got_everything_master?.v4000_optimal_mixed_complete_usd.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  T1: ${phasing.phase4_got_everything_master?.all_tier1_complete_usd.toLocaleString()} &bull; T2: $
                  {phasing.phase4_got_everything_master?.all_tier2_bifl_complete_usd.toLocaleString()} &bull; T3: $
                  {phasing.phase4_got_everything_master?.all_tier3_apex_legacy_usd.toLocaleString()}
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-emerald-300">{phasing.phase1_must_buy_day1?.title}</h2>
                  <p className="text-xs text-slate-400">{phasing.phase1_must_buy_day1?.target_timing}</p>
                </div>
                <span className="rounded-lg bg-emerald-500/15 px-3 py-1 text-sm font-bold text-emerald-300">
                  ${phasing.phase1_must_buy_day1?.subtotal_usd.toLocaleString()}
                </span>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Item</th>
                      <th className="px-3 py-2.5">Price</th>
                      <th className="px-3 py-2.5">Why Day-1 Mandatory</th>
                      <th className="px-3 py-2.5">Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(phasing.phase1_must_buy_day1?.items || []).map((it) => (
                      <tr key={it.sku_id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                        <td className="px-3 py-2.5 align-top font-semibold text-slate-300">{it.category_label}</td>
                        <td className="px-3 py-2.5 align-top font-bold text-white">{it.name}</td>
                        <td className="px-3 py-2.5 align-top font-semibold text-emerald-300">${it.price_usd.toFixed(2)}</td>
                        <td className="px-3 py-2.5 align-top text-xs text-slate-300">{it.repeat_rule}</td>
                        <td className="px-3 py-2.5 align-top">
                          <a href={it.url} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
                            Open &rarr;
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-cyan-300">{phasing.phase2_buy_next_wk2_4?.title}</h2>
                  <span className="text-sm font-extrabold text-white">
                    ${phasing.phase2_buy_next_wk2_4?.optimal_mixed_subtotal_usd.toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{phasing.phase2_buy_next_wk2_4?.target_timing}</p>
                <div className="mt-3 space-y-2.5">
                  {(phasing.phase2_buy_next_wk2_4?.items || []).map((it, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{it.name}</span>
                        <span className="font-bold text-cyan-300">${it.price_usd.toFixed(2)}</span>
                      </div>
                      <p className="mt-1 text-slate-400">{it.why}</p>
                      <a href={it.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-cyan-400 hover:underline">
                        Direct Link &rarr;
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-amber-300">{phasing.phase3_month2_3_hosting?.title}</h2>
                  <span className="text-sm font-extrabold text-white">
                    ${phasing.phase3_month2_3_hosting?.optimal_mixed_subtotal_usd.toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{phasing.phase3_month2_3_hosting?.target_timing}</p>
                <div className="mt-3 space-y-2.5">
                  {(phasing.phase3_month2_3_hosting?.items || []).map((it, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{it.name}</span>
                        <span className="font-bold text-amber-300">${it.price_usd.toFixed(2)}</span>
                      </div>
                      <p className="mt-1 text-slate-400">{it.why}</p>
                      <a href={it.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-cyan-400 hover:underline">
                        Direct Link &rarr;
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === "rental" && (
          <div className="space-y-6">
            <section className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-5">
              <h2 className="text-lg font-bold text-white">
                v4000 Verdict: Do NOT Use a $1,000/mo Furnishing Rental &mdash; Buy Phased List 1 ($1,687) Outright
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Your Day-1 Optimal Mixed Kit costs <strong className="text-emerald-300">$1,686.82</strong> (~1.7 months
                of a $1,000/mo concierge rental) and gives you <strong className="text-white">100% ownership</strong>.
                Even over 12 months, <strong className="text-cyan-300">CORT ($4,164.80)</strong> costs more than buying
                an entire Tier 1 studio (<strong className="text-emerald-300">$3,740.77</strong>) outright. Use{" "}
                <strong className="text-white">Blueground</strong> only if you want a 30-day April landing bridge while
                touring permanent unfurnished 2BR or 1BR+Office apartments.
              </p>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="px-3 py-2.5">Service</th>
                      <th className="px-3 py-2.5">Monthly</th>
                      <th className="px-3 py-2.5">Setup Fee</th>
                      <th className="px-3 py-2.5">6-Mo Cost</th>
                      <th className="px-3 py-2.5">12-Mo Cost</th>
                      <th className="px-3 py-2.5">Year-1 Equity</th>
                      <th className="px-3 py-2.5">Breakeven vs Buy</th>
                      <th className="px-3 py-2.5">v4000 Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rentals.map((r, i) => (
                      <tr key={i} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                        <td className="px-3 py-3 align-top font-bold text-white">{r.service}</td>
                        <td className="px-3 py-3 align-top text-amber-300">${r.monthly_usd.toLocaleString()}</td>
                        <td className="px-3 py-3 align-top">${r.setup_fees_usd.toLocaleString()}</td>
                        <td className="px-3 py-3 align-top">${r.cost_6mo.toLocaleString()}</td>
                        <td className="px-3 py-3 align-top font-bold text-rose-300">${r.cost_12mo.toLocaleString()}</td>
                        <td className="px-3 py-3 align-top text-slate-400">${r.year1_equity_usd.toLocaleString()}</td>
                        <td className="px-3 py-3 align-top text-cyan-300">{r.breakeven_vs_day1_buy_days} days</td>
                        <td className="px-3 py-3 align-top text-xs text-slate-300">{r.verdict}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {tab === "calculator" && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h2 className="text-lg font-bold text-white">
                Interactive Apr&ndash;Dec 2027 2BR / 1BR+Office Rent &amp; Savings Calculator ($2k/wk Run-Rate)
              </h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                  <label className="text-xs font-semibold text-slate-400">Target 2BR / 1BR+Office Rent: ${simRent}/mo</label>
                  <input
                    type="range"
                    min={2700}
                    max={4500}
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
                    {(data.cashflow_budget_2027 || []).map((m, i) => (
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
            <h2 className="text-lg font-bold text-white">Commute &amp; Savings Matrix Across All {pockets.length} Verified 2BR &amp; 1BR+Office Units</h2>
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
                    <th className="py-2">Savings vs PA 2BR Avg ($4,515)</th>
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
                    No properties shortlisted yet &mdash; click &ldquo;Shortlist Tour&rdquo; on any 2BR / 1BR+Office listing in Tab 1.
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
