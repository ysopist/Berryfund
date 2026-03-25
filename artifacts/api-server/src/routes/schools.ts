import { Router, type IRouter } from "express";
import { db, schoolsTable, ordersTable } from "@workspace/db";
import { eq, sum, count } from "drizzle-orm";

const router: IRouter = Router();

router.get("/schools", async (_req, res) => {
  const schools = await db.select().from(schoolsTable).orderBy(schoolsTable.name);
  res.json(schools);
});

router.get("/schools/:slug", async (req, res) => {
  const { slug } = req.params;
  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.slug, slug));
  if (!school) {
    res.status(404).json({ error: "Schule nicht gefunden" });
    return;
  }

  const [stats] = await db
    .select({ totalBoxes: sum(ordersTable.quantity), totalOrders: count(ordersTable.id) })
    .from(ordersTable)
    .where(eq(ordersTable.school, school.name));

  res.json({
    id: school.id,
    name: school.name,
    slug: school.slug,
    goal: school.goal,
    totalBoxes: Number(stats?.totalBoxes ?? 0),
    totalOrders: Number(stats?.totalOrders ?? 0),
  });
});

const GLOBAL_ADMIN_PASSWORD = "berryfund-global-2025";

router.post("/schools", async (req, res) => {
  const { name, slug, goal, adminPassword, globalPassword } = req.body ?? {};

  if (globalPassword !== GLOBAL_ADMIN_PASSWORD) {
    res.status(403).json({ error: "Nicht autorisiert" });
    return;
  }
  if (!name || !slug || !adminPassword) {
    res.status(400).json({ error: "Name, Slug und Passwort erforderlich" });
    return;
  }

  const cleanSlug = String(slug).toLowerCase().replace(/[^a-z0-9-]/g, "-");

  try {
    const [school] = await db
      .insert(schoolsTable)
      .values({ name: String(name), slug: cleanSlug, goal: Number(goal) || 100, adminPassword: String(adminPassword) })
      .returning();
    res.status(201).json(school);
  } catch {
    res.status(409).json({ error: "Slug bereits vergeben" });
  }
});

export default router;
