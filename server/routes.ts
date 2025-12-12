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

  // ==================== PARENT ROUTES ====================
  
  // Get current parent's profile
  app.get("/api/parents/profile", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      if (user.role !== "parent") {
        return res.status(403).json({ message: "Tylko rodzice mają profile rodziców" });
      }

      const parent = await storage.getParentByUserId(user.id);
      if (!parent) {
        return res.status(404).json({ message: "Profil rodzica nie znaleziony" });
      }

      res.json({ parent });
    } catch (error) {
      console.error("Get parent profile error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania profilu" });
    }
  });

  // Update current parent's profile
  app.put("/api/parents/profile", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      if (user.role !== "parent") {
        return res.status(403).json({ message: "Tylko rodzice mogą aktualizować profil rodzica" });
      }

      const parent = await storage.getParentByUserId(user.id);
      if (!parent) {
        return res.status(404).json({ message: "Profil rodzica nie znaleziony" });
      }

      const updated = await storage.updateParent(parent.id, req.body);
      res.json({ parent: updated });
    } catch (error) {
      console.error("Update parent profile error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji profilu" });
    }
  });

  // ==================== CHILDREN ROUTES ====================
  
  // Get children for current user
  app.get("/api/children", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      
      if (user.role === "parent") {
        const parent = await storage.getParentByUserId(user.id);
        if (!parent) {
          return res.status(404).json({ message: "Profil rodzica nie znaleziony" });
        }
        const children = await storage.getChildrenByParentId(parent.id);
        return res.json({ children });
      }
      
      if (user.role === "specialist") {
        const assignments = await storage.getAssignmentsBySpecialistId(user.id);
        const childrenPromises = assignments.map(a => storage.getChild(a.childId));
        const children = (await Promise.all(childrenPromises)).filter(c => c !== undefined);
        return res.json({ children });
      }
      
      if (user.role === "concierge" || user.role === "admin") {
        return res.status(501).json({ message: "Wkrótce dostępne - lista wszystkich dzieci" });
      }
      
      res.status(403).json({ message: "Brak uprawnień" });
    } catch (error) {
      console.error("Get children error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dzieci" });
    }
  });

  // Create new child (parents only)
  app.post("/api/children", requireRole("parent"), async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      const parent = await storage.getParentByUserId(user.id);
      if (!parent) {
        return res.status(404).json({ message: "Profil rodzica nie znaleziony" });
      }

      const child = await storage.createChild({
        ...req.body,
        parentId: parent.id,
      });

      res.status(201).json({ child });
    } catch (error) {
      console.error("Create child error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia dziecka" });
    }
  });

  // Get child by ID
  app.get("/api/children/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      
      if (user.role === "parent") {
        const parent = await storage.getParentByUserId(user.id);
        if (!parent || child.parentId !== parent.id) {
          return res.status(403).json({ message: "Brak uprawnień" });
        }
      } else if (user.role === "specialist") {
        const assignments = await storage.getAssignmentsByChildId(childId);
        const hasAccess = assignments.some(a => a.specialistId === user.id);
        if (!hasAccess) {
          return res.status(403).json({ message: "Brak uprawnień" });
        }
      } else if (user.role !== "concierge" && user.role !== "admin") {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      res.json({ child });
    } catch (error) {
      console.error("Get child error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dziecka" });
    }
  });

  // Update child
  app.put("/api/children/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      
      if (user.role === "parent") {
        const parent = await storage.getParentByUserId(user.id);
        if (!parent || child.parentId !== parent.id) {
          return res.status(403).json({ message: "Brak uprawnień" });
        }
      } else if (user.role === "specialist") {
        const assignments = await storage.getAssignmentsByChildId(childId);
        const hasAccess = assignments.some(a => a.specialistId === user.id);
        if (!hasAccess) {
          return res.status(403).json({ message: "Brak uprawnień" });
        }
      } else if (user.role !== "concierge" && user.role !== "admin") {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const updated = await storage.updateChild(childId, req.body);
      res.json({ child: updated });
    } catch (error) {
      console.error("Update child error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji dziecka" });
    }
  });

  return httpServer;
}
