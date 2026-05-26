import { Response, NextFunction } from "express";

export function adminMiddleware(req: any, res: Response, next: NextFunction) {

  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.status(403).json({
      error: "Access denied. Admin privileges required."
    });
  }
}