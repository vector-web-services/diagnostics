import type { Request, Response, NextFunction } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Wymagane uwierzytelnienie" });
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Wymagane uwierzytelnienie" });
    }

    const user = req.user as Express.User;
    if (!roles.includes(user.role)) {
      return res.status(403).json({ message: "Brak uprawnień" });
    }

    next();
  };
}

export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  next();
}
