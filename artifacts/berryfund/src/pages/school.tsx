import { useState, useRef, useEffect } from "react";
import { useParams } from "wouter";
import QRCode from "qrcode";
import logoWhite from "@/assets/logo-2.png";
import logoColor from "@/assets/logo-1.png";

const PRICE_PER_BOX = 5.5;
const DONATION_PER_BOX = 2.2;

interface SchoolInfo {
  id: number;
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

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / Math.max(max, 1)) * 100));
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-gray-500 mb-1.5">
        <span>{value} von {max} Schalen</span>
        <span className="font-bold text-berry">{pct}%</span>
      </div>
      <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg, #e8192c 0%, #ff6b6b 100%)",
          }}
        />
      </div>
      {pct >= 100 && (
        <p className="text-xs text-trust-green font-semibold mt-1.5 text-center">
          🎉 Ziel erreicht! Danke an alle!
        </p>
      )}
    </div>
  );
}

export default function SchoolPage() {
  const { slug } = useParams<{ slug: string }>();

  const checkoutRef = useRef<HTMLDivElement>(null);
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [schoolError, setSchoolError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [grade, setGrade] = useState("");
  const [childName, setChildName] = useState("");
  const [email, setEmail] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [order, setOrder] = useState<{ token: string; childName: string; quantity: number; pickupDate: string; school: string } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");

  const tomorrowISO = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  useEffect(() => {
    fetch(`${apiBase}/api/schools/${slug}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setSchool)
      .catch(() => setSchoolError("Diese Schulseite wurde nicht gefunden."));
  }, [slug]);

  useEffect(() => {
    if (!order) return;
    const ticketUrl = `${window.location.origin}${apiBase}/ticket/${order.token}`;
    QRCode.toDataURL(ticketUrl, { width: 256, margin: 2, color: { dark: "#1a1a1a", light: "#ffffff" } })
      .then(setQrDataUrl);
  }, [order]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!grade.trim()) e.grade = "Bitte trage die Klasse ein.";
    if (!childName.trim()) e.childName = "Bitte trage den Namen des Kindes ein.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Bitte gib eine gültige E-Mail-Adresse ein.";
    if (!pickupDate) e.pickupDate = "Bitte wähle einen Abholtag.";
    else if (pickupDate < tomorrowISO) e.pickupDate = "Der Abholtag muss mindestens morgen sein.";
    return e;
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch(`${apiBase}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school: school!.name,
          grade,
          childName,
          email,
          pickupDate,
          quantity,
          totalPrice: parseFloat((quantity * PRICE_PER_BOX).toFixed(2)),
        }),
      });
      if (!res.ok) throw new Error("Serverfehler");
      const data = await res.json();
      setOrder({ token: data.token, childName, quantity, pickupDate, school: school!.name });
    } catch {
      setSaveError("Bestellung konnte nicht gespeichert werden. Bitte versuche es erneut.");
    } finally {
      setSaving(false);
    }
  };

  const totalPrice = (quantity * PRICE_PER_BOX).toFixed(2).replace(".", ",");
  const totalDonation = (quantity * DONATION_PER_BOX).toFixed(2).replace(".", ",");

  if (schoolError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 text-center">
        <div>
          <div className="text-5xl mb-4">🍓</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Schule nicht gefunden</h1>
          <p className="text-gray-500 text-sm">{schoolError}</p>
        </div>
      </div>
    );
  }

  if (!school) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-berry text-2xl animate-pulse">🍓</div>
      </div>
    );
  }

  if (order) {
    const ticketUrl = `${window.location.origin}${apiBase}/ticket/${order.token}`;
    return (
      <div className="min-h-screen bg-white flex flex-col items-center px-5 pb-24 pt-10 text-center">
        <img src={logoColor} alt="BerryFund" className="h-8 mb-6" />
        <div className="text-5xl mb-3">🎉</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Bestellung eingegangen!</h2>
        <p className="text-gray-500 text-sm mb-6">
          Dein Kind <strong>{order.childName}</strong> holt am{" "}
          <strong>{formatDate(order.pickupDate)}</strong> am Schulhof ab.
        </p>

        <div className="bg-white border-2 border-berry/20 rounded-2xl p-5 shadow-sm max-w-xs w-full mb-5">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Dein Abholticket</p>
          {qrDataUrl && (
            <img src={qrDataUrl} alt="QR-Code Abholticket" className="w-40 h-40 mx-auto mb-3 rounded-xl" />
          )}
          <p className="text-xs text-gray-500 font-mono break-all leading-relaxed">{order.token}</p>
          <p className="text-xs text-gray-400 mt-2">Zeig diesen Code beim Abholen vor.</p>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 max-w-xs w-full mb-3 text-left text-sm">
          <div className="flex justify-between mb-1 text-gray-700">
            <span>{order.quantity}× Schale Erdbeeren</span>
            <span className="font-bold">{(order.quantity * PRICE_PER_BOX).toFixed(2).replace(".", ",")} €</span>
          </div>
          <div className="flex justify-between text-trust-green font-medium pt-2 border-t border-gray-100">
            <span>Spende für {order.school}</span>
            <span>{(order.quantity * DONATION_PER_BOX).toFixed(2).replace(".", ",")} €</span>
          </div>
        </div>

        <button
          onClick={() => {
            const el = document.createElement("a");
            el.href = ticketUrl;
            el.target = "_blank";
            el.click();
          }}
          className="w-full max-w-xs bg-berry text-white font-bold py-3 rounded-2xl mt-2 text-sm"
        >
          Ticket im Browser öffnen
        </button>

        <p className="text-xs text-gray-400 mt-4">
          Wir haben die Bestätigung an <strong>{email}</strong> geschickt.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans">
      <div className="relative w-full overflow-hidden" style={{ height: "55vw", maxHeight: 320 }}>
        <img
          src="https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=800&q=80"
          alt="Frische Erdbeeren"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/60" />
        <div className="absolute top-0 left-0 right-0 p-4">
          <img src={logoWhite} alt="BerryFund" className="h-7 drop-shadow-md" />
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
          <p className="text-xs font-semibold opacity-75 uppercase tracking-widest mb-0.5">Schulaktion</p>
          <h1 className="text-xl font-extrabold leading-tight drop-shadow-lg">{school.name}</h1>
          <p className="text-sm opacity-80 mt-0.5">Freiburg im Breisgau · 5,50 €/Schale</p>
        </div>
      </div>

      <div className="px-5 py-5 bg-berry/5 border-b border-berry/10">
        <p className="text-xs font-bold text-berry uppercase tracking-widest mb-2">Spendenfortschritt</p>
        <ProgressBar value={school.totalBoxes} max={school.goal} />
        <p className="text-xs text-gray-400 mt-2 text-center">
          {school.totalOrders} Bestellung{school.totalOrders !== 1 ? "en" : ""} · Ziel: {school.goal} Schalen
        </p>
      </div>

      <div className="px-5 py-4 bg-white">
        <p className="text-gray-600 text-sm leading-relaxed">
          Von jeder <span className="font-semibold text-berry">5,50&nbsp;€</span>-Schale gehen{" "}
          <span className="font-semibold text-trust-green">2,20&nbsp;€</span> direkt an den Förderverein der {school.name}.
        </p>
      </div>

      <div className="h-1.5 bg-gray-50 border-t border-b border-gray-100" />

      <div ref={checkoutRef} className="px-5 pt-6 pb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-1">Deine Bestellung</h2>
        <p className="text-sm text-gray-500 mb-5">Sichere dir jetzt frische Erdbeeren.</p>

        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4 mb-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🍓</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 text-sm">1 Schale Erdbeeren (500g)</p>
              <p className="text-xs text-gray-500">inkl. 2,20&nbsp;€ für {school.name}</p>
            </div>
            <p className="font-bold text-berry text-lg">5,50&nbsp;€</p>
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-sm font-medium text-gray-700">Anzahl der Schalen</span>
            <div className="flex items-center gap-3">
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-9 h-9 rounded-full border-2 border-berry text-berry font-bold text-lg flex items-center justify-center">−</button>
              <span className="text-lg font-bold text-gray-900 w-5 text-center">{quantity}</span>
              <button onClick={() => setQuantity(q => q + 1)} className="w-9 h-9 rounded-full bg-berry text-white font-bold text-lg flex items-center justify-center">+</button>
            </div>
          </div>
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">Gesamt</span>
            <span className="text-xl font-extrabold text-gray-900">{totalPrice}&nbsp;€</span>
          </div>
          <p className="text-xs text-trust-green mt-1 text-right">davon {totalDonation}&nbsp;€ für den Förderverein 💚</p>
        </div>

        <form onSubmit={handleOrder} className="flex flex-col gap-4" noValidate>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Klasse <span className="text-berry">*</span></label>
            <input type="text" placeholder="z.B. 5b" value={grade} onChange={e => setGrade(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 ${errors.grade ? "border-red-400" : "border-gray-300"}`} />
            {errors.grade && <p className="text-red-500 text-xs mt-1">{errors.grade}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Vor- und Nachname des Kindes <span className="text-berry">*</span></label>
            <input type="text" placeholder="z.B. Max Mustermann" value={childName} onChange={e => setChildName(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 ${errors.childName ? "border-red-400" : "border-gray-300"}`} />
            {errors.childName && <p className="text-red-500 text-xs mt-1">{errors.childName}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Deine E-Mail-Adresse <span className="text-berry">*</span></label>
            <input type="email" placeholder="eltern@beispiel.de" value={email} onChange={e => setEmail(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 ${errors.email ? "border-red-400" : "border-gray-300"}`} />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Gewünschter Abholtag <span className="text-berry">*</span></label>
            <input type="date" min={tomorrowISO} value={pickupDate} onChange={e => setPickupDate(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 ${errors.pickupDate ? "border-red-400" : "border-gray-300"}`} />
            {errors.pickupDate && <p className="text-red-500 text-xs mt-1">{errors.pickupDate}</p>}
          </div>

          {saveError && <p className="text-red-500 text-sm text-center bg-red-50 rounded-xl px-4 py-3">{saveError}</p>}

          <button type="submit" disabled={saving}
            className="w-full bg-berry text-white font-bold text-base py-4 rounded-2xl shadow-md mt-2 disabled:opacity-60">
            {saving ? "Bestellung wird gespeichert…" : `🍓 Jetzt für ${totalPrice}\u00a0€ bestellen`}
          </button>
        </form>
      </div>

      <footer className="bg-gray-50 border-t border-gray-200 px-5 py-6 pb-24 text-center">
        <img src={logoColor} alt="BerryFund" className="h-6 mx-auto mb-2" />
        <p className="text-xs text-gray-400">Gesund Genießen, Schule Finanzieren · Freiburg im Breisgau</p>
      </footer>

      <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-2 bg-white/90 backdrop-blur border-t border-gray-200">
        <button onClick={() => checkoutRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="w-full bg-berry text-white font-bold text-base py-4 rounded-2xl shadow-lg">
          🍓 Jetzt Erdbeeren sichern
        </button>
      </div>
    </div>
  );
}
