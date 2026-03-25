import { Router, type IRouter } from "express";
import { db, ordersTable, schoolsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import crypto from "crypto";

const router: IRouter = Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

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
  const token = generateToken();

  const [order] = await db
    .insert(ordersTable)
    .values({ school, grade, childName, email, pickupDate, quantity, totalPrice: totalPrice.toFixed(2), token })
    .returning();

  res.status(201).json(order);
});

router.get("/orders", async (req, res) => {
  const school = typeof req.query.school === "string" ? req.query.school : undefined;
  const pickupDate = typeof req.query.pickupDate === "string" && DATE_RE.test(req.query.pickupDate) ? req.query.pickupDate : undefined;
  const slug = typeof req.query.slug === "string" ? req.query.slug : undefined;
  const schoolPassword = typeof req.query.schoolPassword === "string" ? req.query.schoolPassword : undefined;
  const format = typeof req.query.format === "string" ? req.query.format : "json";

  if (slug) {
    const [schoolRow] = await db.select().from(schoolsTable).where(eq(schoolsTable.slug, slug));
    if (!schoolRow) {
      res.status(404).json({ error: "Schule nicht gefunden" });
      return;
    }
    if (schoolRow.adminPassword !== schoolPassword) {
      res.status(403).json({ error: "Falsches Passwort" });
      return;
    }
    const orders = await db
      .select()
      .from(ordersTable)
      .where(pickupDate ? and(eq(ordersTable.school, schoolRow.name), eq(ordersTable.pickupDate, pickupDate)) : eq(ordersTable.school, schoolRow.name))
      .orderBy(desc(ordersTable.pickupDate), ordersTable.childName);

    if (format === "csv") {
      const header = "ID,Name,Klasse,Schule,E-Mail,Abholtag,Schalen,Betrag,Abgeholt";
      const rows = orders.map(o =>
        [o.id, `"${o.childName}"`, o.grade, `"${o.school}"`, o.email, o.pickupDate, o.quantity, o.totalPrice, o.checkedIn ? "Ja" : "Nein"].join(",")
      );
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="bestellungen-${slug}.csv"`);
      res.send([header, ...rows].join("\n"));
      return;
    }

    res.json(orders);
    return;
  }

  const GLOBAL_ADMIN_PASSWORD = "berryfund-global-2025";
  const globalPassword = typeof req.query.globalPassword === "string" ? req.query.globalPassword : undefined;

  if (globalPassword !== GLOBAL_ADMIN_PASSWORD) {
    res.status(403).json({ error: "Nicht autorisiert" });
    return;
  }

  const conditions = [];
  if (school) conditions.push(eq(ordersTable.school, school));
  if (pickupDate) conditions.push(eq(ordersTable.pickupDate, pickupDate));

  const orders = await db
    .select()
    .from(ordersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ordersTable.pickupDate), ordersTable.school, ordersTable.childName);

  if (format === "csv") {
    const header = "ID,Name,Klasse,Schule,E-Mail,Abholtag,Schalen,Betrag,Abgeholt";
    const rows = orders.map(o =>
      [o.id, `"${o.childName}"`, o.grade, `"${o.school}"`, o.email, o.pickupDate, o.quantity, o.totalPrice, o.checkedIn ? "Ja" : "Nein"].join(",")
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="bestellungen-gesamt.csv"`);
    res.send([header, ...rows].join("\n"));
    return;
  }

  res.json(orders);
});

export default router;
