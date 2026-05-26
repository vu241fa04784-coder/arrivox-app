import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { dbStore, User } from "../dbStore";

const JWT_SECRET = process.env.JWT_SECRET || "arrivox_high_security_master_key_2026";

export interface AuthRequest extends Request {
  user?: User;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Access denied. Private session header is missing." });
      return;
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      res.status(401).json({ error: "Access denied. Invalid session format." });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    const user = dbStore.users.findById(decoded.userId);
    if (!user) {
      res.status(401).json({ error: "User session expired or user has been deactivated." });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: "Session validation failed. Please login again." });
  }
}

export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" });
}
