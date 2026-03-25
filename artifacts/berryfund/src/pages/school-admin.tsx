import { useState, useEffect, useRef } from "react";
import { useParams } from "wouter";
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
  token: string;
  checkedIn: boolean;
  checkedInAt: string | null;
}

interface SchoolInfo {
  name: string;
  slug: string;
  goal: number;
  totalBoxes: number;
  totalOrders: number;
}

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

export default function SchoolAdminPage() {
  const { slug } = useParams<{ slug: string }>();
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(false);
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterDate, setFilterDate] = useState("");
  const [tab, setTab] = useState<"orders" | "checkin">("orders");
  const [scanResult, setScanResult] = useState<{ order?: Order; error?: string; success?: boolean } | null>(null);
  const [manualToken, setManualToken] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinPw, setCheckinPw] = useState("");

  const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");

  const fetchOrders = async (password: string) => {
    setLoading(true);
    const params = new URLSearchParams({ slug, schoolPassword: password });
    if (filterDate) params.set("pickupDate", filterDate);
    try {
      const res = await fetch(`${apiBase}/api/orders?${params}`);
      if (res.status === 403) { setPwError(true); setAuthed(false); return; }
      setOrders(await res.json());
    } catch { /* ignore */ }
    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(false);
    const res = await fetch(`${apiBase}/api/schools/${slug}`);
    if (!res.ok) { setPwError(true); return; }
    const info = await res.json();
    setSchool(info);
    setCheckinPw(pw);
    await fetchOrders(pw);
    setAuthed(true);
  };

  useEffect(() => {
    if (authed) fetchOrders(checkinPw);
  }, [filterDate, authed]);

  const handleCheckin = async (token: string) => {
    if (!token.trim()) return;
    setCheckingIn(true);
    setScanResult(null);
    try {
      const infoRes = await fetch(`${apiBase}/api/checkin/${token.trim()}`);
      if (!infoRes.ok) { setScanResult({ error: "Ticket nicht gefunden." }); setCheckingIn(false); return; }
      const order: Order = await infoRes.json();
      if (order.checkedIn) { setScanResult({ order, error: "Bereits abgeholt!" }); setCheckingIn(false); return; }

      const res = await fetch(`${apiBase}/api/checkin/${token.trim()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, schoolPassword: checkinPw }),
      });
      if (res.status === 403) { setScanResult({ error: "Falsches Schulpasswort." }); setCheckingIn(false); return; }
      if (res.status === 409) { const d = await res.json(); setScanResult({ order: d.order, error: "Bereits abgeholt!" }); setCheckingIn(false); return; }
      const updated: Order = await res.json();
      setScanResult({ order: updated, success: true });
      setOrders(prev => prev.map(o => o.token === token.trim() ? { ...o, checkedIn: true } : o));
    } catch {
      setScanResult({ error: "Fehler beim Check-in." });
    }
    setCheckingIn(false);
    setManualToken("");
  };

  const handleCsvExport = () => {
    const params = new URLSearchParams({ slug, schoolPassword: checkinPw, format: "csv" });
    if (filterDate) params.set("pickupDate", filterDate);
    window.open(`${apiBase}/api/orders?${params}`, "_blank");
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 w-full max-w-sm">
          <div className="text-center mb-6">
            <img src={logoColor} alt="BerryFund" className="h-7 mx-auto mb-3" />
            <h1 className="text-xl font-bold text-gray-900">Schul-Admin</h1>
            <p className="text-sm text-gray-500 mt-1">Gib das Passwort für deine Schule ein.</p>
          </div>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input type="password" placeholder="Schulpasswort" value={pw}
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
  const checkedInBoxes = orders.filter(o => o.checkedIn).reduce((s, o) => s + o.quantity, 0);
  const donation = (orders.reduce((s, o) => s + parseFloat(o.totalPrice), 0) * (2.2 / 5.5)).toFixed(2).replace(".", ",");

  const byDate = groupBy(orders, o => o.pickupDate);
  const sortedDates = Object.keys(byDate).sort();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-berry text-white px-4 pt-10 pb-5">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs opacity-70 uppercase tracking-widest mb-1">Schul-Admin</p>
          <h1 className="text-xl font-extrabold">🍓 {school?.name}</h1>
          <p className="text-sm opacity-75 mt-0.5">Freiburg im Breisgau</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: "Bestellungen", value: orders.length },
            { label: "Schalen", value: totalBoxes },
            { label: "Spende", value: `${donation} €` },
          ].map(k => (
            <div key={k.label} className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-xs">
              <p className="text-xl font-extrabold text-gray-900">{k.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{k.label}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mb-5">
          <button onClick={() => setTab("orders")}
            className={`flex-1 text-sm font-semibold py-2.5 rounded-xl transition-colors ${tab === "orders" ? "bg-berry text-white" : "bg-white text-gray-600 border border-gray-200"}`}>
            📋 Bestellungen
          </button>
          <button onClick={() => setTab("checkin")}
            className={`flex-1 text-sm font-semibold py-2.5 rounded-xl transition-colors ${tab === "checkin" ? "bg-berry text-white" : "bg-white text-gray-600 border border-gray-200"}`}>
            📱 Check-In
          </button>
        </div>

        {tab === "orders" && (
          <>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-4 flex gap-2 items-center">
              <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none" />
              {filterDate && <button onClick={() => setFilterDate("")} className="text-xs text-gray-400 underline">Alle</button>}
              <button onClick={handleCsvExport}
                className="bg-trust-green/10 text-trust-green font-semibold text-xs px-4 py-2 rounded-xl border border-trust-green/20">
                CSV ↓
              </button>
            </div>

            {loading && <p className="text-center text-sm text-gray-400 py-8">Lade…</p>}

            {!loading && sortedDates.map(date => {
              const group = byDate[date];
              const groupBoxes = group.reduce((s, o) => s + o.quantity, 0);
              const groupChecked = group.filter(o => o.checkedIn).length;
              return (
                <div key={date} className="mb-4">
                  <div className="flex justify-between mb-2 px-1">
                    <h3 className="font-bold text-gray-800 text-sm">{formatDate(date)}</h3>
                    <span className="text-xs text-gray-500">{groupBoxes} Schale{groupBoxes !== 1 ? "n" : ""} · {groupChecked}/{group.length} abgeholt</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {group.map(order => (
                      <div key={order.id} className={`rounded-2xl border p-4 shadow-xs ${order.checkedIn ? "bg-green-50 border-green-200" : "bg-white border-gray-200"}`}>
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{order.childName}</p>
                            <p className="text-xs text-gray-500 mt-0.5">Klasse {order.grade}</p>
                          </div>
                          <div className="text-right flex-shrink-0 ml-3">
                            <p className="text-sm font-bold text-berry">{order.quantity}× Schale</p>
                            {order.checkedIn
                              ? <p className="text-xs text-green-600 font-semibold">✅ Abgeholt</p>
                              : <button onClick={() => { setTab("checkin"); setManualToken(order.token); }}
                                  className="text-xs text-berry underline">Check-in</button>}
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
          </>
        )}

        {tab === "checkin" && (
          <div className="flex flex-col gap-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <p className="text-sm font-semibold text-gray-700 mb-3">Token manuell eingeben</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Token aus QR-Code"
                  value={manualToken}
                  onChange={e => setManualToken(e.target.value)}
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none font-mono text-xs"
                />
                <button
                  onClick={() => handleCheckin(manualToken)}
                  disabled={checkingIn || !manualToken.trim()}
                  className="bg-berry text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
                >
                  {checkingIn ? "…" : "✓"}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">Tipp: Scanne den QR-Code und kopiere den Token aus der URL.</p>
            </div>

            {scanResult && (
              <div className={`rounded-2xl p-5 border ${scanResult.success ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
                {scanResult.success && scanResult.order ? (
                  <>
                    <p className="text-green-700 font-bold text-base mb-1">✅ Abholung bestätigt!</p>
                    <p className="text-sm text-green-600">{scanResult.order.childName} · Klasse {scanResult.order.grade}</p>
                    <p className="text-sm text-green-600">{scanResult.order.quantity}× Schale</p>
                  </>
                ) : (
                  <p className="text-red-700 font-semibold">{scanResult.error}</p>
                )}
                {scanResult.order && !scanResult.success && (
                  <div className="mt-2 text-xs text-gray-500">
                    <p>{scanResult.order.childName} · {scanResult.order.grade}</p>
                  </div>
                )}
              </div>
            )}

            <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
              <p className="text-sm font-semibold text-yellow-800 mb-1">📱 QR-Scanner Anleitung</p>
              <p className="text-xs text-yellow-700 leading-relaxed">
                Öffne die Kamera-App, scanne den QR-Code auf dem Eltern-Ticket. Du wirst auf die Ticket-Seite weitergeleitet — kopiere dort den Token und füge ihn oben ein.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Offene Abholungen heute</p>
              {orders.filter(o => !o.checkedIn).map(o => (
                <div key={o.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{o.childName}</p>
                    <p className="text-xs text-gray-400">{formatDate(o.pickupDate)} · {o.quantity}×</p>
                  </div>
                  <button onClick={() => handleCheckin(o.token)}
                    className="text-xs bg-berry/10 text-berry font-bold px-3 py-1.5 rounded-lg">
                    Check-in
                  </button>
                </div>
              ))}
              {orders.filter(o => !o.checkedIn).length === 0 && (
                <p className="text-xs text-gray-400 text-center py-2">Alle abgeholt 🎉</p>
              )}
            </div>
          </div>
        )}

        <button onClick={() => { setAuthed(false); setPw(""); setCheckinPw(""); }}
          className="w-full mt-6 text-xs text-gray-400 underline py-2">
          Abmelden
        </button>
      </div>
    </div>
  );
}
