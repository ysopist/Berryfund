import { Router, type IRouter } from "express";
import { db, ordersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateOrder(body: unknown): { ok: true; data: { school: string; grade: string; childName: string; email: string; pickupDate: string; quantity: number; totalPrice: number } } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Kein Body" };
  const b = body as Record<string, unknown>;
  if (!b.school || typeof b.school !== "string") return { ok: false, error: "Schule fehlt" };
  if (!b.grade || typeof b.grade !== "string") return { ok: false, error: "Klasse fehlt" };
  if (!b.childName || typeof b.childName !== "string") return { ok: false, error: "Name fehlt" };
  if (!b.email || typeof b.email !== "string" || !EMAIL_RE.test(b.email)) return { ok: false, error: "E-Mail ungültig" };
  if (!b.pickupDate || typeof b.pickupDate !== "string" || !DATE_RE.test(b.pickupDate)) return { ok: false, error: "Abholdatum ungültig" };
  if (typeof b.quantity !== "number" || b.quantity < 1 || !Number.isInteger(b.quantity)) return { ok: false, error: "Menge ungültig" };
  if (typeof b.totalPrice !== "number" || b.totalPrice <= 0) return { ok: false, error: "Preis ungültig" };
  return { ok: true, data: { school: b.school, grade: b.grade, childName: b.childName, email: b.email, pickupDate: b.pickupDate, quantity: b.quantity, totalPrice: b.totalPrice } };
}

router.post("/orders", async (req, res) => {
  const result = validateOrder(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  const { school, grade, childName, email, pickupDate, quantity, totalPrice } = result.data;

  const [order] = await db
    .insert(ordersTable)
    .values({ school, grade, childName, email, pickupDate, quantity, totalPrice: totalPrice.toFixed(2) })
    .returning();

  res.status(201).json(order);
});

router.get("/orders", async (req, res) => {
  const school = typeof req.query.school === "string" ? req.query.school : undefined;
  const pickupDate = typeof req.query.pickupDate === "string" && DATE_RE.test(req.query.pickupDate) ? req.query.pickupDate : undefined;

  const conditions = [];
  if (school) conditions.push(eq(ordersTable.school, school));
  if (pickupDate) conditions.push(eq(ordersTable.pickupDate, pickupDate));

  const orders = await db
    .select()
    .from(ordersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ordersTable.pickupDate), ordersTable.school, ordersTable.childName);

  res.json(orders);
});

export default router;
