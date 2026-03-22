import { useState, useEffect } from "react";

interface Order {
  id: number;
  school: string;
  grade: string;
  childName: string;
  email: string;
  pickupDate: string;
  quantity: number;
  totalPrice: string;
  createdAt: string;
}

const ADMIN_PASSWORD = "berryfund2025";

function formatDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function groupBy<T>(arr: T[], key: (item: T) => string): Record<string, T[]> {
  return arr.reduce((acc, item) => {
    const k = key(item);
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("bf_admin") === "1");
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filterSchool, setFilterSchool] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const [groupMode, setGroupMode] = useState<"school" | "date">("date");

  const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filterSchool !== "all") params.set("school", filterSchool);
      if (filterDate) params.set("pickupDate", filterDate);
      const res = await fetch(`${apiBase}/api/orders?${params}`);
      if (!res.ok) throw new Error("Fehler beim Laden");
      setOrders(await res.json());
    } catch {
      setError("Bestellungen konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authed) fetchOrders();
  }, [authed, filterSchool, filterDate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pw === ADMIN_PASSWORD) {
      sessionStorage.setItem("bf_admin", "1");
      setAuthed(true);
    } else {
      setPwError(true);
    }
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 w-full max-w-sm">
          <div className="text-center mb-6">
            <span className="text-4xl">🍓</span>
            <h1 className="text-xl font-bold text-gray-900 mt-2">Admin-Bereich</h1>
            <p className="text-sm text-gray-500 mt-1">BerryFund · Freiburg im Breisgau</p>
          </div>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="password"
              placeholder="Passwort"
              value={pw}
              onChange={(e) => { setPw(e.target.value); setPwError(false); }}
              className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${pwError ? "border-red-400" : "border-gray-300"}`}
            />
            {pwError && <p className="text-red-500 text-xs">Falsches Passwort.</p>}
            <button
              type="submit"
              className="w-full bg-berry text-white font-bold py-3 rounded-xl"
            >
              Anmelden
            </button>
          </form>
        </div>
      </div>
    );
  }

  const schools = Array.from(new Set(orders.map(o => o.school))).sort();
  const totalBoxes = orders.reduce((s, o) => s + o.quantity, 0);
  const totalRevenue = orders.reduce((s, o) => s + parseFloat(o.totalPrice), 0);

  const grouped = groupMode === "school"
    ? groupBy(orders, o => o.school)
    : groupBy(orders, o => o.pickupDate);

  const groupKeys = Object.keys(grouped).sort(groupMode === "date" ? (a, b) => a.localeCompare(b) : undefined!);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-berry text-white px-4 pt-10 pb-5">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs font-semibold opacity-70 uppercase tracking-widest mb-1">Admin</p>
          <h1 className="text-2xl font-extrabold">🍓 BerryFund</h1>
          <p className="text-sm opacity-80 mt-0.5">Bestellübersicht · Freiburg im Breisgau</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">

        {/* KPI-Kacheln */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: "Bestellungen", value: orders.length },
            { label: "Schalen", value: totalBoxes },
            { label: "Umsatz", value: `${totalRevenue.toFixed(2)} €` },
          ].map(kpi => (
            <div key={kpi.label} className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-xs">
              <p className="text-xl font-extrabold text-gray-900">{kpi.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{kpi.label}</p>
            </div>
          ))}
        </div>

        {/* Filter-Leiste */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-5 flex flex-col gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setGroupMode("date")}
              className={`flex-1 text-sm font-semibold py-2 rounded-xl transition-colors ${groupMode === "date" ? "bg-berry text-white" : "bg-gray-100 text-gray-600"}`}
            >
              Nach Datum
            </button>
            <button
              onClick={() => setGroupMode("school")}
              className={`flex-1 text-sm font-semibold py-2 rounded-xl transition-colors ${groupMode === "school" ? "bg-berry text-white" : "bg-gray-100 text-gray-600"}`}
            >
              Nach Schule
            </button>
          </div>
          <select
            value={filterSchool}
            onChange={e => setFilterSchool(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none"
          >
            <option value="all">Alle Schulen</option>
            {schools.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <div className="flex gap-2 items-center">
            <input
              type="date"
              value={filterDate}
              onChange={e => setFilterDate(e.target.value)}
              className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none"
            />
            {filterDate && (
              <button onClick={() => setFilterDate("")} className="text-xs text-gray-400 underline">
                Zurücksetzen
              </button>
            )}
          </div>
        </div>

        {/* Bestellliste */}
        {loading && (
          <p className="text-center text-sm text-gray-400 py-8">Lade Bestellungen…</p>
        )}
        {error && (
          <p className="text-center text-sm text-red-500 py-8">{error}</p>
        )}
        {!loading && !error && orders.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-8">Noch keine Bestellungen vorhanden.</p>
        )}

        {!loading && !error && groupKeys.map(key => {
          const group = grouped[key];
          const groupBoxes = group.reduce((s, o) => s + o.quantity, 0);
          return (
            <div key={key} className="mb-5">
              <div className="flex items-center justify-between mb-2 px-1">
                <h2 className="font-bold text-gray-800 text-sm">
                  {groupMode === "date" ? formatDate(key) : key}
                </h2>
                <span className="text-xs text-gray-500">
                  {group.length} Bestellung{group.length !== 1 ? "en" : ""} · {groupBoxes} Schale{groupBoxes !== 1 ? "n" : ""}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {group.map(order => (
                  <div key={order.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{order.childName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {groupMode === "date" ? order.school : formatDate(order.pickupDate)} · Klasse {order.grade}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{order.email}</p>
                      </div>
                      <div className="text-right flex-shrink-0 ml-3">
                        <p className="text-sm font-bold text-berry">{order.quantity}× Schale</p>
                        <p className="text-xs text-gray-500">{parseFloat(order.totalPrice).toFixed(2)} €</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        <button
          onClick={() => { sessionStorage.removeItem("bf_admin"); setAuthed(false); }}
          className="w-full mt-4 text-xs text-gray-400 underline py-2"
        >
          Abmelden
        </button>
      </div>
    </div>
  );
}
