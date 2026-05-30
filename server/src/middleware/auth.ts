import { clerkMiddleware, requireAuth, getAuth } from "@clerk/express";
import { Request, Response, NextFunction } from "express";
import prisma from "../lib/prisma";

// Clerk middleware — attaches auth info to every request
export const clerkAuth = clerkMiddleware();

// Require authentication — rejects unauthenticated requests
export const requireAuthentication = requireAuth();

// After Clerk authenticates, find or create the user in our database
export async function syncUser(req: Request, res: Response, next: NextFunction) {
  try {
    const auth = getAuth(req);
    if (!auth?.userId) {
      return next();
    }

    const existingUser = await prisma.user.findUnique({
      where: { clerkId: auth.userId },
    });

    if (!existingUser) {
      // User will be created on first authenticated request
      // For now, we store the clerkId and fill in details later
      await prisma.user.create({
        data: {
          clerkId: auth.userId,
          email: `${auth.userId}@placeholder.com`,
          name: "New User",
        },
      });
    }

    next();
  } catch (error) {
    next(error);
  }
}
