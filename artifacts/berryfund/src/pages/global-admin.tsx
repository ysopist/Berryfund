import { useState, useEffect } from "react";
import logoColor from "@/assets/logo-1.png";

interface Order {
  id: number;
  school: string;
  grade: string;
  childName: string;
  email: string;
  pickupDate: string;
  quantity: number;
  totalPrice: string;
  checkedIn: boolean;
}

interface SchoolInfo {
  id: number;
  name: string;
  slug: string;
  goal: number;
  adminPassword: string;
  createdAt: string;
}

const GLOBAL_PASSWORD = "berryfund-global-2025";

function formatDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function groupBy<T>(arr: T[], key: (i: T) => string) {
  return arr.reduce((acc, item) => {
    const k = key(item);
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

export default function GlobalAdminPage() {
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);
  const [tab, setTab] = useState<"orders" | "schools" | "new">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [schools, setSchools] = useState<SchoolInfo[]>([]);
  const [filterSchool, setFilterSchool] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [newSchool, setNewSchool] = useState({ name: "", slug: "", goal: "100", adminPassword: "" });
  const [newError, setNewError] = useState("");
  const [newSuccess, setNewSuccess] = useState("");

  const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams({ globalPassword: GLOBAL_PASSWORD });
    if (filterSchool !== "all") params.set("school", filterSchool);
    if (filterDate) params.set("pickupDate", filterDate);
    try {
      const res = await fetch(`${apiBase}/api/orders?${params}`);
      if (res.ok) setOrders(await res.json());
    } catch { /* ignore */ }
    setLoading(false);
  };

  const fetchSchools = async () => {
    try {
      const res = await fetch(`${apiBase}/api/schools`);
      if (res.ok) setSchools(await res.json());
    } catch { /* ignore */ }
  };

  useEffect(() => {
    if (authed) { fetchOrders(); fetchSchools(); }
  }, [authed, filterSchool, filterDate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pw === GLOBAL_PASSWORD) { setAuthed(true); }
    else { setPwError(true); }
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewError(""); setNewSuccess("");
    const res = await fetch(`${apiBase}/api/schools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newSchool, goal: parseInt(newSchool.goal) || 100, globalPassword: GLOBAL_PASSWORD }),
    });
    if (res.ok) {
      setNewSuccess(`Schule "${newSchool.name}" angelegt!`);
      setNewSchool({ name: "", slug: "", goal: "100", adminPassword: "" });
      fetchSchools();
    } else {
      const d = await res.json();
      setNewError(d.error ?? "Fehler beim Anlegen.");
    }
  };

  const handleCsvExport = () => {
    const params = new URLSearchParams({ globalPassword: GLOBAL_PASSWORD, format: "csv" });
    if (filterSchool !== "all") params.set("school", filterSchool);
    if (filterDate) params.set("pickupDate", filterDate);
    window.open(`${apiBase}/api/orders?${params}`, "_blank");
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 w-full max-w-sm">
          <div className="text-center mb-6">
            <img src={logoColor} alt="BerryFund" className="h-7 mx-auto mb-3" />
            <h1 className="text-xl font-bold text-gray-900">Global Admin</h1>
            <p className="text-sm text-gray-500 mt-1">BerryFund Gesamtübersicht</p>
          </div>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input type="password" placeholder="Globalpasswort" value={pw}
              onChange={e => { setPw(e.target.value); setPwError(false); }}
              className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${pwError ? "border-red-400" : "border-gray-300"}`} />
            {pwError && <p className="text-red-500 text-xs">Falsches Passwort.</p>}
            <button type="submit" className="w-full bg-berry text-white font-bold py-3 rounded-xl">Anmelden</button>
          </form>
        </div>
      </div>
    );
  }

  const totalBoxes = orders.reduce((s, o) => s + o.quantity, 0);
  const totalRevenue = orders.reduce((s, o) => s + parseFloat(o.totalPrice), 0);
  const totalDonation = totalRevenue * (2.2 / 5.5);

  const schoolNames = Array.from(new Set(orders.map(o => o.school))).sort();
  const bySchool = groupBy(orders, o => o.school);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-berry text-white px-4 pt-10 pb-5">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs opacity-70 uppercase tracking-widest mb-1">Global Admin</p>
          <h1 className="text-xl font-extrabold">🍓 BerryFund Gesamtübersicht</h1>
          <p className="text-sm opacity-75">Alle Schulen · Freiburg im Breisgau</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: "Bestellungen", value: orders.length },
            { label: "Schalen gesamt", value: totalBoxes },
            { label: "Spenden gesamt", value: `${totalDonation.toFixed(2).replace(".", ",")} €` },
          ].map(k => (
            <div key={k.label} className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-xs">
              <p className="text-lg font-extrabold text-gray-900">{k.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{k.label}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mb-5">
          {(["orders", "schools", "new"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 text-sm font-semibold py-2.5 rounded-xl transition-colors ${tab === t ? "bg-berry text-white" : "bg-white text-gray-600 border border-gray-200"}`}>
              {t === "orders" ? "📋 Bestellungen" : t === "schools" ? "🏫 Schulen" : "➕ Neue Schule"}
            </button>
          ))}
        </div>

        {tab === "orders" && (
          <>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-4 flex flex-col gap-2">
              <div className="flex gap-2">
                <select value={filterSchool} onChange={e => setFilterSchool(e.target.value)}
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none">
                  <option value="all">Alle Schulen</option>
                  {schoolNames.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={handleCsvExport}
                  className="bg-trust-green/10 text-trust-green font-semibold text-xs px-4 py-2 rounded-xl border border-trust-green/20 whitespace-nowrap">
                  CSV ↓
                </button>
              </div>
              <div className="flex gap-2 items-center">
                <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none" />
                {filterDate && <button onClick={() => setFilterDate("")} className="text-xs text-gray-400 underline">Alle</button>}
              </div>
            </div>

            {loading && <p className="text-center text-sm text-gray-400 py-8">Lade…</p>}

            {!loading && Object.keys(bySchool).sort().map(schoolName => {
              const group = bySchool[schoolName];
              const boxes = group.reduce((s, o) => s + o.quantity, 0);
              const donation = (boxes * 2.2).toFixed(2).replace(".", ",");
              return (
                <div key={schoolName} className="mb-5">
                  <div className="flex justify-between mb-2 px-1">
                    <h3 className="font-bold text-gray-800 text-sm">{schoolName}</h3>
                    <span className="text-xs text-gray-500">{boxes} Schalen · {donation} € Spende</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {group.map(o => (
                      <div key={o.id} className={`rounded-2xl border p-4 shadow-xs ${o.checkedIn ? "bg-green-50 border-green-200" : "bg-white border-gray-200"}`}>
                        <div className="flex justify-between">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{o.childName}</p>
                            <p className="text-xs text-gray-500">Klasse {o.grade} · {formatDate(o.pickupDate)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-berry">{o.quantity}× Schale</p>
                            <p className="text-xs text-gray-400">{o.checkedIn ? "✅ abgeholt" : "⏳ offen"}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {!loading && orders.length === 0 && (
              <p className="text-center text-sm text-gray-400 py-8">Noch keine Bestellungen.</p>
            )}

            {!loading && totalBoxes > 0 && (
              <div className="bg-berry/5 border border-berry/20 rounded-2xl p-4 mt-4 text-center">
                <p className="text-sm font-bold text-berry mb-0.5">Großmarkt-Einkauf</p>
                <p className="text-2xl font-extrabold text-gray-900">{totalBoxes} Schalen</p>
                <p className="text-xs text-gray-500">= {totalBoxes * 500}g Erdbeeren insgesamt</p>
              </div>
            )}
          </>
        )}

        {tab === "schools" && (
          <div className="flex flex-col gap-3">
            {schools.map(s => (
              <div key={s.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">/schule/{s.slug}</p>
                  </div>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-lg">Ziel: {s.goal}</span>
                </div>
                <div className="mt-2 pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-500">
                  <span>Admin-PW: <code className="font-mono bg-gray-50 px-1 rounded">{s.adminPassword}</code></span>
                  <a href={`/schule/${s.slug}`} target="_blank" className="text-berry underline">Schulseite ↗</a>
                </div>
              </div>
            ))}
            {schools.length === 0 && <p className="text-center text-sm text-gray-400 py-6">Noch keine Schulen angelegt.</p>}
          </div>
        )}

        {tab === "new" && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <h3 className="font-bold text-gray-900 mb-4">Neue Schule anlegen</h3>
            <form onSubmit={handleCreateSchool} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Schulname</label>
                <input type="text" placeholder="z.B. Muster-Gymnasium" value={newSchool.name}
                  onChange={e => setNewSchool(p => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">URL-Slug</label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">/schule/</span>
                  <input type="text" placeholder="muster-gymnasium" value={newSchool.slug}
                    onChange={e => setNewSchool(p => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }))}
                    className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Spendensziel (Schalen)</label>
                <input type="number" min="1" value={newSchool.goal}
                  onChange={e => setNewSchool(p => ({ ...p, goal: e.target.value }))}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Admin-Passwort für Schule</label>
                <input type="text" placeholder="z.B. schule2025" value={newSchool.adminPassword}
                  onChange={e => setNewSchool(p => ({ ...p, adminPassword: e.target.value }))}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none" />
              </div>
              {newError && <p className="text-red-500 text-xs bg-red-50 rounded-xl px-4 py-2">{newError}</p>}
              {newSuccess && <p className="text-green-600 text-xs bg-green-50 rounded-xl px-4 py-2">{newSuccess}</p>}
              <button type="submit" className="w-full bg-berry text-white font-bold py-3 rounded-xl text-sm mt-1">
                Schule anlegen
              </button>
            </form>
          </div>
        )}

        <button onClick={() => setAuthed(false)} className="w-full mt-6 text-xs text-gray-400 underline py-2">
          Abmelden
        </button>
      </div>
    </div>
  );
}
