import { Router, Request, Response } from "express";
import { getAuth } from "@clerk/express";
import prisma from "../lib/prisma";

const router = Router();

// GET /api/transactions — list all transactions for the logged-in user
router.get("/", async (req: Request, res: Response) => {
  try {
    const auth = getAuth(req);
    const user = await prisma.user.findUnique({ where: { clerkId: auth.userId! } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
    });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

// POST /api/transactions — create a new transaction
router.post("/", async (req: Request, res: Response) => {
  try {
    const auth = getAuth(req);
    const user = await prisma.user.findUnique({ where: { clerkId: auth.userId! } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const { amount, type, category, description, date } = req.body;

    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        amount: parseFloat(amount),
        type,
        category,
        description,
        date: new Date(date),
      },
    });

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: "Failed to create transaction" });
  }
});

// DELETE /api/transactions/:id
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const auth = getAuth(req);
    const user = await prisma.user.findUnique({ where: { clerkId: auth.userId! } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const id = req.params.id as string;
    const transaction = await prisma.transaction.findUnique({ where: { id } });
    if (!transaction || transaction.userId !== user.id) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    await prisma.transaction.delete({ where: { id } });
    res.json({ message: "Transaction deleted" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete transaction" });
  }
});

export default router;
