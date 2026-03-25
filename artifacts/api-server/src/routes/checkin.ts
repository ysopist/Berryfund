import { Router, type IRouter } from "express";
import { db, ordersTable, schoolsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/checkin/:token", async (req, res) => {
  const { token } = req.params;
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.token, token));
  if (!order) {
    res.status(404).json({ error: "Ticket nicht gefunden" });
    return;
  }
  res.json(order);
});

router.post("/checkin/:token", async (req, res) => {
  const { token } = req.params;
  const { schoolPassword, slug } = req.body ?? {};

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.token, token));
  if (!order) {
    res.status(404).json({ error: "Ticket nicht gefunden" });
    return;
  }

  if (order.checkedIn) {
    res.status(409).json({ error: "Bereits abgeholt", order });
    return;
  }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.slug, slug));
  if (!school || school.adminPassword !== schoolPassword) {
    res.status(403).json({ error: "Falsches Schulpasswort" });
    return;
  }

  const [updated] = await db
    .update(ordersTable)
    .set({ checkedIn: true, checkedInAt: new Date() })
    .where(eq(ordersTable.token, token))
    .returning();

  res.json(updated);
});

export default router;
