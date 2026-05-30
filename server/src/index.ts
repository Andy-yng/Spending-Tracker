import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { clerkAuth, requireAuthentication, syncUser } from "./middleware/auth";
import transactionRoutes from "./routes/transactions";
import goalRoutes from "./routes/goals";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
app.use(clerkAuth);

// Health check (no auth required)
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Protected routes
app.use("/api/transactions", requireAuthentication, syncUser, transactionRoutes);
app.use("/api/goals", requireAuthentication, syncUser, goalRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
