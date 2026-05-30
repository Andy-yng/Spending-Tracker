import { Router, Request, Response } from "express";
import { getAuth } from "@clerk/express";
import prisma from "../lib/prisma";

const router = Router();

// GET /api/goals — get all spending goals for the logged-in user
router.get("/", async (req: Request, res: Response) => {
  try {
    const auth = getAuth(req);
    const user = await prisma.user.findUnique({ where: { clerkId: auth.userId! } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const goals = await prisma.spendingGoal.findMany({ where: { userId: user.id } });
    res.json(goals);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch goals" });
  }
});

// POST /api/goals — create or update a goal for a category
router.post("/", async (req: Request, res: Response) => {
  try {
    const auth = getAuth(req);
    const user = await prisma.user.findUnique({ where: { clerkId: auth.userId! } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const { category, amount } = req.body as { category: string; amount: number };

    const goal = await prisma.spendingGoal.upsert({
      where: { userId_category: { userId: user.id, category } },
      update: { amount },
      create: { userId: user.id, category, amount },
    });

    res.json(goal);
  } catch (error) {
    res.status(500).json({ error: "Failed to save goal" });
  }
});

export default router;
