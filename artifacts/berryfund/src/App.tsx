import { Switch, Route, Router as WouterRouter } from "wouter";
import { useState, useRef } from "react";
import logoColor from "@/assets/logo-1.png";
import logoWhite from "@/assets/logo-2.png";
import AdminPage from "@/pages/admin";

const SCHOOLS = [
  "Rotteck-Gymnasium",
  "Berthold-Gymnasium",
  "Droste-Hülshoff-Gymnasium",
  "Kepler-Gymnasium",
  "Erasmus-Gymnasium",
  "Andere Schule",
];

const PRICE_PER_BOX = 5.5;
const DONATION_PER_BOX = 2.2;

function HomePage() {
  const checkoutRef = useRef<HTMLDivElement>(null);

  const [quantity, setQuantity] = useState(1);
  const [school, setSchool] = useState("");
  const [grade, setGrade] = useState("");
  const [childName, setChildName] = useState("");
  const [email, setEmail] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const tomorrowISO = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  })();

  const formatDate = (iso: string) => {
    if (!iso) return "";
    const [y, m, day] = iso.split("-");
    return `${day}.${m}.${y}`;
  };

  const scrollToCheckout = () => {
    checkoutRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!school) e.school = "Bitte wähle deine Schule aus.";
    if (!grade.trim()) e.grade = "Bitte trage die Klasse ein.";
    if (!childName.trim()) e.childName = "Bitte trage den Namen des Kindes ein.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      e.email = "Bitte gib eine gültige E-Mail-Adresse ein.";
    if (!pickupDate) {
      e.pickupDate = "Bitte wähle einen Abholtag aus.";
    } else if (pickupDate < tomorrowISO) {
      e.pickupDate = "Der Abholtag muss mindestens morgen sein.";
    }
    return e;
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setSaving(true);
    setSaveError("");
    try {
      const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${apiBase}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school,
          grade,
          childName,
          email,
          pickupDate,
          quantity,
          totalPrice: parseFloat((quantity * PRICE_PER_BOX).toFixed(2)),
        }),
      });
      if (!res.ok) throw new Error("Serverfehler");
      setSubmitted(true);
    } catch {
      setSaveError("Bestellung konnte nicht gespeichert werden. Bitte versuche es erneut.");
    } finally {
      setSaving(false);
    }
  };

  const totalPrice = (quantity * PRICE_PER_BOX).toFixed(2);
  const totalDonation = (quantity * DONATION_PER_BOX).toFixed(2);

  if (submitted) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-5 pb-24 text-center">
        <div className="text-6xl mb-4">🍓</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">
          Bestellung eingegangen!
        </h2>
        <p className="text-gray-600 mb-2">
          Wir haben deine Bestellung für <strong>{childName}</strong> erhalten.
        </p>
        <p className="text-gray-600 mb-2">
          Ein Abholticket wird an <strong>{email}</strong> geschickt.
        </p>
        <p className="text-gray-600 mb-5">
          Dein Abholtag: <strong>{formatDate(pickupDate)}</strong>
        </p>

        {/* Order summary */}
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 max-w-xs w-full mb-3 text-left">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Bestellübersicht</p>
          <div className="flex justify-between text-sm text-gray-700 mb-1">
            <span>Preis pro Schale</span>
            <span>5,50&nbsp;€</span>
          </div>
          <div className="flex justify-between text-sm text-gray-700 mb-1">
            <span>{quantity}× Schale Erdbeeren (500g)</span>
            <span>{totalPrice}&nbsp;€</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
            <span>Gesamt</span>
            <span>{totalPrice}&nbsp;€</span>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 max-w-xs w-full">
          <p className="text-green-700 text-sm font-medium">
            🎉 Du hast <strong>{totalDonation}&nbsp;€</strong> für den Schulförderverein gespendet!
          </p>
        </div>
        <p className="mt-6 text-sm text-gray-400">
          Bitte bring dein Ticket am Abholtag zum Schulhof mit.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* ── HERO ── */}
      <div className="relative w-full overflow-hidden" style={{ height: "60vw", maxHeight: 360 }}>
        <img
          src="https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=800&q=80"
          alt="Frische Erdbeeren"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/50" />
        <div className="absolute top-0 left-0 right-0 p-4">
          <img src={logoWhite} alt="BerryFund" className="h-8 drop-shadow-md" />
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
          <h1 className="text-2xl font-extrabold leading-tight drop-shadow-lg">
            Frische Erdbeeren<br />für die Schulkasse! 🍓
          </h1>
        </div>
      </div>

      {/* ── SUBHEADLINE ── */}
      <div className="px-5 py-5 bg-white">
        <p className="text-gray-600 text-base leading-relaxed">
          Bestelle jetzt für dein Kind. Von jeder{" "}
          <span className="font-semibold text-berry">5,50&nbsp;€-Schale</span>{" "}
          gehen{" "}
          <span className="font-semibold text-trust-green">2,20&nbsp;€</span>{" "}
          direkt an den Förderverein eurer Schule.
        </p>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div className="px-5 pb-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">So funktioniert's</h2>
        <div className="flex flex-col gap-3">
          {[
            { icon: "🏫", step: "1", text: "Schule & Kind eintragen" },
            { icon: "💳", step: "2", text: "Online bezahlen" },
            { icon: "🛍️", step: "3", text: "Kind holt die Erdbeeren am gewählten Abholtag am Schulhof ab" },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-berry/10 flex items-center justify-center text-xl">
                {item.icon}
              </div>
              <div className="flex-1 pt-1.5">
                <span className="text-xs font-bold text-berry uppercase tracking-wide">
                  Schritt {item.step}
                </span>
                <p className="text-gray-700 text-sm leading-snug mt-0.5">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── DIVIDER ── */}
      <div className="h-2 bg-gray-50 border-t border-b border-gray-100" />

      {/* ── CHECKOUT ── */}
      <div ref={checkoutRef} className="px-5 pt-6 pb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-1">Deine Bestellung</h2>
        <p className="text-sm text-gray-500 mb-5">Sichere dir jetzt frische Erdbeeren direkt für dein Kind.</p>

        {/* Product card */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4 mb-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🍓</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 text-sm">1 Schale Erdbeeren (500g)</p>
              <p className="text-xs text-gray-500">inkl. 2,20&nbsp;€ für den Förderverein</p>
            </div>
            <p className="font-bold text-berry text-lg">5,50&nbsp;€</p>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-sm font-medium text-gray-700">Anzahl der Schalen</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-full border-2 border-berry text-berry font-bold text-lg flex items-center justify-center active:bg-berry/10 transition-colors"
                aria-label="Weniger"
              >
                −
              </button>
              <span className="text-lg font-bold text-gray-900 w-5 text-center">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="w-9 h-9 rounded-full bg-berry text-white font-bold text-lg flex items-center justify-center active:bg-berry/90 transition-colors"
                aria-label="Mehr"
              >
                +
              </button>
            </div>
          </div>

          {/* Total */}
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">Gesamt</span>
            <span className="text-xl font-extrabold text-gray-900">{totalPrice}&nbsp;€</span>
          </div>
          <p className="text-xs text-trust-green mt-1 text-right">
            davon {totalDonation}&nbsp;€ für den Förderverein 💚
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleOrder} className="flex flex-col gap-4" noValidate>

          {/* School */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Schule auswählen <span className="text-berry">*</span>
            </label>
            <select
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm bg-white shadow-sm outline-none focus:ring-2 focus:ring-berry/30 transition-all appearance-none ${
                errors.school ? "border-red-400" : "border-gray-300"
              }`}
            >
              <option value="">Bitte auswählen…</option>
              {SCHOOLS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {errors.school && <p className="text-red-500 text-xs mt-1">{errors.school}</p>}
          </div>

          {/* Class */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Klasse <span className="text-berry">*</span>
            </label>
            <input
              type="text"
              placeholder="z.B. 5b"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 transition-all ${
                errors.grade ? "border-red-400" : "border-gray-300"
              }`}
            />
            {errors.grade && <p className="text-red-500 text-xs mt-1">{errors.grade}</p>}
          </div>

          {/* Child name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Vor- und Nachname des Kindes <span className="text-berry">*</span>
            </label>
            <input
              type="text"
              placeholder="z.B. Max Mustermann"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 transition-all ${
                errors.childName ? "border-red-400" : "border-gray-300"
              }`}
            />
            {errors.childName && <p className="text-red-500 text-xs mt-1">{errors.childName}</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Deine E-Mail-Adresse <span className="text-berry">*</span>
            </label>
            <input
              type="email"
              placeholder="eltern@beispiel.de"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 transition-all ${
                errors.email ? "border-red-400" : "border-gray-300"
              }`}
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            <p className="text-xs text-gray-400 mt-1">
              Wir senden dir das Abholticket per E-Mail.
            </p>
          </div>

          {/* Pickup date */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Gewünschter Abholtag <span className="text-berry">*</span>
            </label>
            <input
              type="date"
              min={tomorrowISO}
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className={`w-full rounded-xl border px-4 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-berry/30 transition-all ${
                errors.pickupDate ? "border-red-400" : "border-gray-300"
              }`}
            />
            {errors.pickupDate && <p className="text-red-500 text-xs mt-1">{errors.pickupDate}</p>}
            <p className="text-xs text-gray-400 mt-1">
              Abholung täglich möglich — wähle deinen Wunschtag.
            </p>
          </div>

          {/* Payment icons */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Zahlungsmethoden</p>
            <div className="flex gap-2 flex-wrap">
              {[
                { label: "Apple Pay", bg: "#000", color: "#fff", icon: "" },
                { label: "Google Pay", bg: "#fff", color: "#444", icon: "G" },
                { label: "PayPal", bg: "#003087", color: "#fff", icon: "P" },
                { label: "Kreditkarte", bg: "#fff", color: "#444", icon: "💳" },
              ].map((method) => (
                <div
                  key={method.label}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 shadow-xs text-xs font-semibold"
                  style={{ backgroundColor: method.bg, color: method.color }}
                >
                  <span>{method.icon || "🍎"}</span>
                  <span>{method.label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Bezahlung erfolgt über Stripe — sicher & verschlüsselt.
            </p>
          </div>

          {saveError && (
            <p className="text-red-500 text-sm text-center bg-red-50 rounded-xl px-4 py-3">{saveError}</p>
          )}

          {/* Submit button (in-form, above sticky) */}
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-berry text-white font-bold text-base py-4 rounded-2xl shadow-md active:bg-berry/90 transition-colors mt-2 disabled:opacity-60"
          >
            {saving ? "Bestellung wird gespeichert…" : `🍓 Jetzt für ${totalPrice}\u00a0€ bestellen`}
          </button>
        </form>
      </div>

      {/* ── FOOTER ── */}
      <footer className="bg-gray-50 border-t border-gray-200 px-5 py-6 pb-28 text-center">
        <div className="flex justify-center mb-3">
          <img src={logoColor} alt="BerryFund" className="h-7" />
        </div>
        <p className="text-xs font-medium text-gray-500 mb-0.5">
          Gesund Genießen, Schule Finanzieren.
        </p>
        <p className="text-xs text-gray-400 mb-3">
          Freiburg im Breisgau
        </p>
        <div className="flex justify-center gap-4 text-xs text-gray-400">
          <a href="#" className="hover:text-berry transition-colors">Impressum</a>
          <span>·</span>
          <a href="#" className="hover:text-berry transition-colors">Datenschutz</a>
          <span>·</span>
          <a href="#" className="hover:text-berry transition-colors">AGB</a>
        </div>
      </footer>

      {/* ── STICKY BUTTON ── */}
      <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-2 bg-white/90 backdrop-blur border-t border-gray-200">
        <button
          onClick={scrollToCheckout}
          className="w-full bg-berry text-white font-bold text-base py-4 rounded-2xl shadow-lg active:bg-berry/90 transition-colors"
        >
          🍓 Jetzt Erdbeeren sichern
        </button>
      </div>

    </div>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Switch>
        <Route path="/admin" component={AdminPage} />
        <Route component={HomePage} />
      </Switch>
    </WouterRouter>
  );
}

export default App;
