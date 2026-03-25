import { useEffect, useState } from "react";
import { useParams } from "wouter";
import QRCode from "qrcode";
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
  createdAt: string;
}

function formatDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export default function TicketPage() {
  const { token } = useParams<{ token: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");

  const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    fetch(`${apiBase}/api/checkin/${token}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => { setOrder(data); })
      .catch(() => setError("Ticket nicht gefunden."));
  }, [token]);

  useEffect(() => {
    if (!order) return;
    const ticketUrl = window.location.href;
    QRCode.toDataURL(ticketUrl, { width: 220, margin: 2, color: { dark: "#1a1a1a", light: "#ffffff" } })
      .then(setQrDataUrl);
  }, [order]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 text-center">
        <div>
          <div className="text-5xl mb-4">😕</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Ticket nicht gefunden</h1>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-berry text-2xl animate-pulse">🍓</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center px-5 py-10 text-center">
      <img src={logoColor} alt="BerryFund" className="h-8 mb-8" />

      <div
        className={`w-full max-w-sm border-2 rounded-3xl p-6 shadow-md ${order.checkedIn ? "border-gray-300 bg-gray-50" : "border-berry/30 bg-white"}`}
      >
        {order.checkedIn ? (
          <>
            <div className="text-5xl mb-3">✅</div>
            <h2 className="text-xl font-bold text-gray-700 mb-1">Bereits abgeholt</h2>
            <p className="text-sm text-gray-400">
              {order.checkedInAt ? `Am ${formatDate(order.checkedInAt.split("T")[0])} abgeholt.` : ""}
            </p>
          </>
        ) : (
          <>
            <div className="text-4xl mb-2">🍓</div>
            <h2 className="text-xl font-bold text-gray-900 mb-0.5">Abholticket</h2>
            <p className="text-sm text-berry font-semibold mb-4">{order.school}</p>

            {qrDataUrl && (
              <img src={qrDataUrl} alt="QR-Code" className="w-44 h-44 mx-auto mb-4 rounded-xl border border-gray-100" />
            )}

            <div className="bg-gray-50 rounded-2xl p-4 text-left text-sm mb-3">
              <div className="flex justify-between mb-1">
                <span className="text-gray-500">Kind</span>
                <span className="font-semibold">{order.childName}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-500">Klasse</span>
                <span>{order.grade}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-500">Abholtag</span>
                <span className="font-semibold text-berry">{formatDate(order.pickupDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Schalen</span>
                <span className="font-bold">{order.quantity}× (500g)</span>
              </div>
            </div>

            <p className="text-xs text-gray-400">Zeig diesen QR-Code beim Abholen am Schulhof.</p>
          </>
        )}
      </div>

      <p className="text-xs text-gray-300 mt-6 font-mono">{token}</p>
    </div>
  );
}
