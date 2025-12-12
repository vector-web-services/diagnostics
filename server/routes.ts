import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import passport from "passport";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { requireAuth, requireRole } from "./middleware";
import { insertUserSchema, insertParentSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // ==================== AUTH ROUTES ====================
  
  // Login
  app.post("/api/auth/login", (req: Request, res: Response, next) => {
    passport.authenticate("local", (err: any, user: Express.User, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Błąd serwera" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Nieprawidłowy email lub hasło" });
      }
      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Błąd logowania" });
        }
        const { password, ...userWithoutPassword } = user as any;
        return res.json({ user: userWithoutPassword });
      });
    })(req, res, next);
  });

  // Logout
  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Błąd wylogowania" });
      }
      res.json({ message: "Wylogowano pomyślnie" });
    });
  });

  // Get current user
  app.get("/api/auth/me", requireAuth, (req: Request, res: Response) => {
    const user = req.user as Express.User;
    const { password, ...userWithoutPassword } = user as any;
    res.json({ user: userWithoutPassword });
  });

  // Register new parent user
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const userValidation = insertUserSchema.safeParse(req.body.user);
      if (!userValidation.success) {
        return res.status(400).json({ 
          message: fromZodError(userValidation.error).message 
        });
      }

      const existingUser = await storage.getUserByEmail(userValidation.data.email);
      if (existingUser) {
        return res.status(400).json({ message: "Użytkownik z tym adresem email już istnieje" });
      }

      const hashedPassword = await bcrypt.hash(userValidation.data.password, 10);
      const user = await storage.createUser({
        ...userValidation.data,
        password: hashedPassword,
        role: "parent",
      });

      const parent = await storage.createParent({
        userId: user.id,
        portalAccessGranted: true,
      });

      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Rejestracja udana, ale błąd logowania" });
        }
        const { password, ...userWithoutPassword } = user;
        return res.json({ user: userWithoutPassword, parent });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Błąd podczas rejestracji" });
    }
  });

  return httpServer;
}
