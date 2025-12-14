import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import passport from "passport";
import bcrypt from "bcrypt";
import fs from "fs";
import path from "path";
import { storage } from "./storage";
import { requireAuth, requireRole } from "./middleware";
import { insertUserSchema, insertParentSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";
import { z } from "zod";
import { fileStorageService } from "./services/fileStorage";

const updateSpecialistSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  specialty: z.string().optional(),
  phone: z.string().optional(),
  clinicName: z.string().optional(),
  clinicAddress: z.string().optional(),
});

const updateChildSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  dateOfBirth: z.string().optional(),
  diagnosis: z.string().optional(),
  stage: z.enum(['Initial', 'Assessment', 'Treatment', 'Follow-up']).optional(),
});

const updateParentSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  portalAccessGranted: z.boolean().optional(),
});

const settingsValidation = {
  support_email: z.string().email("Nieprawidłowy format adresu email"),
  privacy_policy: z.string().url("Nieprawidłowy format URL"),
  smtp_host: z.string().min(1, "Host SMTP jest wymagany"),
  smtp_port: z.string().regex(/^\d+$/, "Port musi być liczbą"),
  smtp_user: z.string().min(1, "Nazwa użytkownika SMTP jest wymagana"),
  smtp_password: z.string().min(1, "Hasło SMTP jest wymagane"),
  smtp_from_email: z.string().email("Nieprawidłowy format adresu email nadawcy"),
  smtp_secure: z.enum(["true", "false"], { message: "Wartość musi być 'true' lub 'false'" }),
};

const contactFormSchema = z.object({
  email: z.string().email("Nieprawidłowy format adresu email"),
  subject: z.string().optional(),
  message: z.string().min(1, "Wiadomość jest wymagana"),
});
import { upload, UPLOADS_PATH } from "./upload";
import { createWooCommerceClient } from "./woocommerce";
import { sendEmail, getSmtpConfig, testSmtpConnection } from "./email";
import {
  getBaseUrl,
  welcomeParentEmail,
  welcomeSpecialistEmail,
  newMessageFromSpecialistEmail,
  newMessageFromParentEmail,
  newMessageFromConciergeEmail,
  labTestAssignedEmail,
  consultationScheduledEmail,
  documentUploadedEmail,
  documentReviewedEmail,
  specialistAssignedEmail,
  treatmentStageUpdatedEmail,
  supportRequestConfirmationEmail,
  supportRequestAdminEmail,
} from "./emailTemplates";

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
        const allChildren = await storage.getAllChildren();
        return res.json({ children: allChildren });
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

      const oldStage = child.stage;
      const updated = await storage.updateChild(childId, req.body);

      if (req.body.stage && req.body.stage !== oldStage) {
        try {
          const parent = await storage.getParent(child.parentId);
          if (parent) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const childName = `${child.firstName} ${child.lastName}`;
              const portalUrl = `${getBaseUrl()}/dashboard`;
              const emailTemplate = await treatmentStageUpdatedEmail(
                parentUser.name,
                childName,
                req.body.stage,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        } catch (emailError) {
          console.error("Error sending treatment stage update email:", emailError);
        }
      }

      res.json({ child: updated });
    } catch (error) {
      console.error("Update child error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji dziecka" });
    }
  });

  // Check if child can be deleted immediately (no history)
  app.get("/api/children/:id/can-delete", requireRole("parent"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      const parent = await storage.getParentByUserId(user.id);
      if (!parent || child.parentId !== parent.id) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const historyResult = await storage.hasChildHistory(childId);
      res.json({ 
        canDeleteImmediately: !historyResult.hasHistory,
        hasHistory: historyResult.hasHistory,
        details: historyResult.details,
        deletionStatus: child.deletionStatus,
        deletionScheduledFor: child.deletionScheduledFor,
      });
    } catch (error) {
      console.error("Check can delete error:", error);
      res.status(500).json({ message: "Błąd podczas sprawdzania" });
    }
  });

  // Delete child immediately (only if no history)
  app.delete("/api/children/:id", requireRole("parent"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      const parent = await storage.getParentByUserId(user.id);
      if (!parent || child.parentId !== parent.id) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const historyResult = await storage.hasChildHistory(childId);
      if (historyResult.hasHistory) {
        return res.status(400).json({ 
          message: "Nie można usunąć dziecka z historią. Użyj opcji 'Wnioskuj o usunięcie'.",
          hasHistory: true,
          details: historyResult.details,
        });
      }

      // Delete avatar file if exists
      if (child.avatar) {
        const avatarPath = path.join(UPLOADS_PATH, path.basename(child.avatar));
        if (fs.existsSync(avatarPath)) {
          fs.unlinkSync(avatarPath);
        }
      }

      await storage.deleteChild(childId);
      res.json({ success: true, message: "Dziecko zostało usunięte" });
    } catch (error) {
      console.error("Delete child error:", error);
      res.status(500).json({ message: "Błąd podczas usuwania dziecka" });
    }
  });

  // Request child deletion (GDPR - scheduled for 30 days)
  app.post("/api/children/:id/request-deletion", requireRole("parent"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      const parent = await storage.getParentByUserId(user.id);
      if (!parent || child.parentId !== parent.id) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      if (child.deletionStatus === 'scheduled') {
        return res.status(400).json({ message: "Usunięcie już zostało zaplanowane" });
      }

      // Schedule deletion for 30 days from now
      const scheduledFor = new Date();
      scheduledFor.setDate(scheduledFor.getDate() + 30);

      const updated = await storage.requestChildDeletion(childId, scheduledFor);
      res.json({ 
        success: true, 
        child: updated,
        message: `Usunięcie zaplanowane na ${scheduledFor.toLocaleDateString('pl-PL')}`,
      });
    } catch (error) {
      console.error("Request deletion error:", error);
      res.status(500).json({ message: "Błąd podczas planowania usunięcia" });
    }
  });

  // Cancel child deletion request
  app.post("/api/children/:id/cancel-deletion", requireRole("parent"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      const parent = await storage.getParentByUserId(user.id);
      if (!parent || child.parentId !== parent.id) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      if (!child.deletionStatus || child.deletionStatus !== 'scheduled') {
        return res.status(400).json({ message: "Brak aktywnego wniosku o usunięcie" });
      }

      const updated = await storage.cancelChildDeletion(childId);
      res.json({ 
        success: true, 
        child: updated,
        message: "Wniosek o usunięcie został anulowany",
      });
    } catch (error) {
      console.error("Cancel deletion error:", error);
      res.status(500).json({ message: "Błąd podczas anulowania" });
    }
  });

  // Upload child avatar
  app.post("/api/children/:id/avatar", requireAuth, upload.single("avatar"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      const child = await storage.getChild(childId);
      
      if (!child) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const user = req.user as Express.User;
      
      if (user.role === "parent") {
        const parent = await storage.getParentByUserId(user.id);
        if (!parent || child.parentId !== parent.id) {
          if (req.file) fs.unlinkSync(req.file.path);
          return res.status(403).json({ message: "Brak uprawnień" });
        }
      } else if (user.role !== "concierge" && user.role !== "admin") {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "Brak pliku" });
      }

      // Delete old avatar if exists
      if (child.avatar) {
        const oldAvatarPath = path.join(UPLOADS_PATH, path.basename(child.avatar));
        if (fs.existsSync(oldAvatarPath)) {
          fs.unlinkSync(oldAvatarPath);
        }
      }

      const avatarUrl = `/uploads/${req.file.filename}`;
      const updated = await storage.updateChild(childId, { avatar: avatarUrl });
      res.json({ child: updated });
    } catch (error) {
      console.error("Upload child avatar error:", error);
      if (req.file) fs.unlinkSync(req.file.path);
      res.status(500).json({ message: "Błąd podczas przesyłania zdjęcia" });
    }
  });

  // Get assigned children for specialist
  app.get("/api/specialist/children", requireRole("specialist"), async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      const assignments = await storage.getAssignmentsBySpecialistId(user.id);
      const childIds = assignments.map(a => a.childId);
      const allChildren = await storage.getAllChildren();
      const assignedChildren = allChildren.filter(c => childIds.includes(c.id));
      res.json({ children: assignedChildren });
    } catch (error) {
      console.error("Get specialist children error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania pacjentów" });
    }
  });

  // ==================== DOCUMENT ROUTES ====================
  
  // Helper function to check child access
  async function hasChildAccess(user: Express.User, childId: number): Promise<boolean> {
    if (user.role === "admin" || user.role === "concierge") {
      return true;
    }
    
    if (user.role === "parent") {
      const parent = await storage.getParentByUserId(user.id);
      const child = await storage.getChild(childId);
      return parent !== undefined && child !== undefined && child.parentId === parent.id;
    }
    
    if (user.role === "specialist") {
      const assignments = await storage.getAssignmentsByChildId(childId);
      return assignments.some(a => a.specialistId === user.id);
    }
    
    return false;
  }

  // Get documents for a child
  app.get("/api/children/:childId/documents", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const documents = await storage.getDocumentsByChildId(childId);
      res.json({ documents });
    } catch (error) {
      console.error("Get documents error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dokumentów" });
    }
  });

  // Upload document
  app.post("/api/documents", requireAuth, upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Brak pliku" });
      }

      const { childId, category, description } = req.body;
      const user = req.user as Express.User;

      if (!childId) {
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ message: "Brak ID dziecka" });
      }

      const childIdNum = parseInt(childId);
      if (!await hasChildAccess(user, childIdNum)) {
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const storedFile = await fileStorageService.upload(req.file, childIdNum);

      const document = await storage.createDocument({
        childId: childIdNum,
        uploadedBy: user.id,
        fileName: storedFile.fileName,
        originalName: req.file.originalname,
        filePath: storedFile.filePath,
        storageProvider: storedFile.provider,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        category: category || "other",
        description: description || null,
      });

      try {
        const child = await storage.getChild(childIdNum);
        if (child) {
          const parent = await storage.getParent(child.parentId);
          if (parent) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const childName = `${child.firstName} ${child.lastName}`;
              const portalUrl = `${getBaseUrl()}/dashboard`;
              const emailTemplate = await documentUploadedEmail(
                parentUser.name,
                user.name,
                childName,
                req.file.originalname,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        }
      } catch (emailError) {
        console.error("Error sending document uploaded email:", emailError);
      }

      res.status(201).json({ document });
    } catch (error) {
      console.error("Upload document error:", error);
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ message: "Błąd podczas przesyłania dokumentu" });
    }
  });

  // Download document
  app.get("/api/documents/:id/download", requireAuth, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);

      if (!document) {
        return res.status(404).json({ message: "Dokument nie znaleziony" });
      }

      const user = req.user as Express.User;
      if (!await hasChildAccess(user, document.childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      let fileBuffer: Buffer;
      
      if (document.filePath && document.storageProvider) {
        try {
          fileBuffer = await fileStorageService.download(document.filePath, document.storageProvider);
        } catch {
          return res.status(404).json({ message: "Plik nie znaleziony" });
        }
      } else {
        const legacyPath = path.join(UPLOADS_PATH, document.fileName);
        if (!fs.existsSync(legacyPath)) {
          return res.status(404).json({ message: "Plik nie znaleziony" });
        }
        fileBuffer = fs.readFileSync(legacyPath);
      }

      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(document.originalName)}"`);
      res.setHeader("Content-Type", document.fileType || "application/octet-stream");
      res.send(fileBuffer);
    } catch (error) {
      console.error("Download document error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dokumentu" });
    }
  });

  // Get document metadata
  app.get("/api/documents/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);

      if (!document) {
        return res.status(404).json({ message: "Dokument nie znaleziony" });
      }

      const user = req.user as Express.User;
      if (!await hasChildAccess(user, document.childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      res.json({ document });
    } catch (error) {
      console.error("Get document error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dokumentu" });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);

      if (!document) {
        return res.status(404).json({ message: "Dokument nie znaleziony" });
      }

      const user = req.user as Express.User;
      if (!await hasChildAccess(user, document.childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      if (document.filePath && document.storageProvider) {
        try {
          await fileStorageService.delete(document.filePath, document.storageProvider);
        } catch (e) {
          console.error("Error deleting file from storage:", e);
        }
      } else {
        const legacyPath = path.join(UPLOADS_PATH, document.fileName);
        if (fs.existsSync(legacyPath)) {
          fs.unlinkSync(legacyPath);
        }
      }

      await storage.deleteDocument(documentId);
      res.json({ message: "Dokument usunięty" });
    } catch (error) {
      console.error("Delete document error:", error);
      res.status(500).json({ message: "Błąd podczas usuwania dokumentu" });
    }
  });

  // Mark document as reviewed (specialists only)
  app.put("/api/documents/:id/review", requireRole("specialist"), async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);

      if (!document) {
        return res.status(404).json({ message: "Dokument nie znaleziony" });
      }

      const user = req.user as Express.User;
      if (!await hasChildAccess(user, document.childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      // Update document as reviewed
      const updated = await storage.updateDocument(documentId, {
        isReviewed: true,
        reviewedBy: user.id,
        reviewedAt: new Date(),
      });

      // Send email notification to parent
      try {
        const child = await storage.getChild(document.childId);
        if (child) {
          const parent = await storage.getParent(child.parentId);
          if (parent) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const portalUrl = `${getBaseUrl()}/dashboard/documents`;
              const emailTemplate = await documentReviewedEmail(
                parentUser.name,
                `${child.firstName} ${child.lastName}`,
                document.originalName,
                user.name,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        }
      } catch (emailError) {
        console.error("Error sending document reviewed email:", emailError);
      }

      res.json({ document: updated });
    } catch (error) {
      console.error("Review document error:", error);
      res.status(500).json({ message: "Błąd podczas oznaczania dokumentu jako przejrzany" });
    }
  });

  // ==================== LAB TEST ROUTES ====================
  
  // Get lab test catalog
  app.get("/api/lab-tests/catalog", requireAuth, async (req: Request, res: Response) => {
    try {
      const catalog = await storage.getActiveCatalogTests();
      res.json({ catalog });
    } catch (error) {
      console.error("Get lab catalog error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania katalogu" });
    }
  });

  // Get catalog item by ID
  app.get("/api/lab-tests/catalog/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const catalogId = parseInt(req.params.id);
      const catalog = await storage.getActiveCatalogTests();
      const item = catalog.find(c => c.id === catalogId);
      
      if (!item) {
        return res.status(404).json({ message: "Test nie znaleziony w katalogu" });
      }
      
      res.json({ item });
    } catch (error) {
      console.error("Get catalog item error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania testu" });
    }
  });

  // Get lab tests for a child
  app.get("/api/children/:childId/lab-tests", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const labTests = await storage.getLabTestsByChildId(childId);
      res.json({ labTests });
    } catch (error) {
      console.error("Get lab tests error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania testów laboratoryjnych" });
    }
  });

  // Create lab test order
  app.post("/api/lab-tests", requireAuth, async (req: Request, res: Response) => {
    try {
      const { childId } = req.body;
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, parseInt(childId))) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const labTest = await storage.createLabTest({
        ...req.body,
        orderedBy: user.id,
      });

      try {
        const child = await storage.getChild(parseInt(childId));
        if (child) {
          const parent = await storage.getParent(child.parentId);
          if (parent) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const childName = `${child.firstName} ${child.lastName}`;
              const portalUrl = `${getBaseUrl()}/dashboard`;
              const emailTemplate = await labTestAssignedEmail(
                parentUser.name,
                childName,
                labTest.testName,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        }
      } catch (emailError) {
        console.error("Error sending lab test assigned email:", emailError);
      }

      res.status(201).json({ labTest });
    } catch (error) {
      console.error("Create lab test error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia testu" });
    }
  });

  // Update lab test
  app.put("/api/lab-tests/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const testId = parseInt(req.params.id);
      const test = await storage.getLabTestsByChildId(0);
      
      const labTest = await storage.updateLabTest(testId, req.body);
      res.json({ labTest });
    } catch (error) {
      console.error("Update lab test error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji testu" });
    }
  });

  // ==================== MESSAGING ROUTES ====================
  
  // Get messages for a child
  app.get("/api/children/:childId/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const messages = await storage.getMessagesByChildId(childId);
      res.json({ messages });
    } catch (error) {
      console.error("Get messages error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania wiadomości" });
    }
  });

  // Create message
  app.post("/api/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const { childId } = req.body;
      const user = req.user as Express.User;

      if (childId && !await hasChildAccess(user, parseInt(childId))) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const message = await storage.createMessage({
        ...req.body,
        senderId: user.id,
      });

      try {
        if (childId && req.body.recipientId) {
          const child = await storage.getChild(parseInt(childId));
          const recipient = await storage.getUser(req.body.recipientId);
          if (child && recipient) {
            const childName = `${child.firstName} ${child.lastName}`;
            const messagePreview = req.body.message?.substring(0, 100) || "";
            const portalUrl = `${getBaseUrl()}/dashboard`;

            if (user.role === "specialist") {
              const parent = await storage.getParent(child.parentId);
              if (parent) {
                const parentUser = await storage.getUser(parent.userId);
                if (parentUser) {
                  const emailTemplate = await newMessageFromSpecialistEmail(
                    parentUser.name,
                    user.name,
                    childName,
                    messagePreview,
                    portalUrl
                  );
                  await sendEmail({
                    to: parentUser.email,
                    subject: emailTemplate.subject,
                    html: emailTemplate.html,
                    text: emailTemplate.text,
                  });
                }
              }
            } else if (user.role === "parent") {
              const emailTemplate = await newMessageFromParentEmail(
                recipient.name,
                user.name,
                childName,
                messagePreview,
                portalUrl
              );
              await sendEmail({
                to: recipient.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            } else if (user.role === "concierge") {
              const parent = await storage.getParent(child.parentId);
              if (parent) {
                const parentUser = await storage.getUser(parent.userId);
                if (parentUser) {
                  const emailTemplate = await newMessageFromConciergeEmail(
                    parentUser.name,
                    user.name,
                    messagePreview,
                    portalUrl
                  );
                  await sendEmail({
                    to: parentUser.email,
                    subject: emailTemplate.subject,
                    html: emailTemplate.html,
                    text: emailTemplate.text,
                  });
                }
              }
            }
          }
        }
      } catch (emailError) {
        console.error("Error sending message notification email:", emailError);
      }

      res.status(201).json({ message });
    } catch (error) {
      console.error("Create message error:", error);
      res.status(500).json({ message: "Błąd podczas wysyłania wiadomości" });
    }
  });

  // Mark message as read
  app.put("/api/messages/:id/read", requireAuth, async (req: Request, res: Response) => {
    try {
      const messageId = parseInt(req.params.id);
      await storage.markMessageAsRead(messageId);
      res.json({ message: "Oznaczono jako przeczytane" });
    } catch (error) {
      console.error("Mark message as read error:", error);
      res.status(500).json({ message: "Błąd podczas oznaczania wiadomości" });
    }
  });

  // ==================== TIMELINE ROUTES ====================
  
  // Get timeline for a child
  app.get("/api/children/:childId/timeline", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const timeline = await storage.getTimelineByChildId(childId);
      res.json({ timeline });
    } catch (error) {
      console.error("Get timeline error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania historii" });
    }
  });

  // Create timeline entry
  app.post("/api/timeline", requireAuth, async (req: Request, res: Response) => {
    try {
      const { childId } = req.body;
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, parseInt(childId))) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const entry = await storage.createTimelineEntry({
        ...req.body,
        updatedBy: user.id,
      });

      res.status(201).json({ entry });
    } catch (error) {
      console.error("Create timeline entry error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia wpisu" });
    }
  });

  // ==================== CONSULTATION ROUTES ====================
  
  // Get consultations for a child
  app.get("/api/children/:childId/consultations", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const consultations = await storage.getConsultationsByChildId(childId);
      res.json({ consultations });
    } catch (error) {
      console.error("Get consultations error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania konsultacji" });
    }
  });

  // Create consultation
  app.post("/api/consultations", requireAuth, async (req: Request, res: Response) => {
    try {
      const { childId } = req.body;
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, parseInt(childId))) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const consultation = await storage.createConsultation({
        ...req.body,
        scheduledBy: user.id,
      });

      try {
        const child = await storage.getChild(parseInt(childId));
        if (child && req.body.specialistId && req.body.scheduledAt) {
          const parent = await storage.getParent(child.parentId);
          const specialist = await storage.getUser(req.body.specialistId);
          if (parent && specialist) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const childName = `${child.firstName} ${child.lastName}`;
              const scheduledDate = new Date(req.body.scheduledAt);
              const date = scheduledDate.toLocaleDateString('pl-PL');
              const time = scheduledDate.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
              const portalUrl = `${getBaseUrl()}/dashboard`;
              const emailTemplate = await consultationScheduledEmail(
                parentUser.name,
                childName,
                specialist.name,
                date,
                time,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        }
      } catch (emailError) {
        console.error("Error sending consultation scheduled email:", emailError);
      }

      res.status(201).json({ consultation });
    } catch (error) {
      console.error("Create consultation error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia konsultacji" });
    }
  });

  // ==================== ADMIN ROUTES ====================
  
  // Get platform statistics
  app.get("/api/admin/stats", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const stats = await storage.getAdminStats();
      res.json({ stats });
    } catch (error) {
      console.error("Get admin stats error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania statystyk" });
    }
  });

  // Get all users
  app.get("/api/admin/users", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allUsers = await storage.getAllUsers();
      const usersWithoutPasswords = allUsers.map(({ password, ...user }) => user);
      res.json({ data: usersWithoutPasswords });
    } catch (error) {
      console.error("Get all users error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania użytkowników" });
    }
  });

  // Create new user (admin only)
  app.post("/api/admin/users", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { email, password, name, role } = req.body;

      if (!email || !password || !name || !role) {
        return res.status(400).json({ message: "Wymagane pola: email, password, name, role" });
      }

      const validRoles = ["parent", "specialist", "concierge", "admin"];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ message: "Nieprawidłowa rola użytkownika" });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Użytkownik z tym adresem email już istnieje" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        role,
      });

      if (role === "parent") {
        await storage.createParent({
          userId: user.id,
          portalAccessGranted: true,
        });
      }

      if (role === "parent" || role === "specialist") {
        try {
          const loginUrl = `${getBaseUrl()}/login`;
          const emailTemplate = role === "parent"
            ? await welcomeParentEmail(name, email, password, loginUrl)
            : await welcomeSpecialistEmail(name, email, password, loginUrl);
          await sendEmail({
            to: email,
            subject: emailTemplate.subject,
            html: emailTemplate.html,
            text: emailTemplate.text,
          });
        } catch (emailError) {
          console.error("Error sending welcome email:", emailError);
        }
      }

      const { password: _, ...userWithoutPassword } = user;
      res.status(201).json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia użytkownika" });
    }
  });

  // Get all parents with user info
  app.get("/api/admin/parents", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allParents = await storage.getAllParents();
      const parentsWithoutPasswords = allParents.map(parent => ({
        ...parent,
        user: { ...parent.user, password: undefined }
      }));
      res.json({ data: parentsWithoutPasswords });
    } catch (error) {
      console.error("Get all parents error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania rodziców" });
    }
  });

  // Get all children
  app.get("/api/admin/children", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allChildren = await storage.getAllChildren();
      res.json({ data: allChildren });
    } catch (error) {
      console.error("Get all children error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dzieci" });
    }
  });

  // Get all specialists with profile information
  app.get("/api/admin/specialists", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const specialistsWithProfiles = await storage.getAllSpecialistsWithProfiles();
      const data = specialistsWithProfiles.map(({ user, profile }) => ({
        user: { ...user, password: undefined },
        profile
      }));
      res.json({ data });
    } catch (error) {
      console.error("Get all specialists error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania specjalistów" });
    }
  });

  // Get all documents (for review queue)
  app.get("/api/admin/documents", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allDocuments = await storage.getAllDocuments();
      res.json({ data: allDocuments });
    } catch (error) {
      console.error("Get all documents error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dokumentów" });
    }
  });

  // Get documents for a specific child (admin/concierge only)
  app.get("/api/admin/children/:childId/documents", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const child = await storage.getChild(childId);
      
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const documents = await storage.getDocumentsByChildId(childId);
      res.json({ documents });
    } catch (error) {
      console.error("Get child documents (admin) error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dokumentów" });
    }
  });

  // Download any document (admin/concierge only, bypasses normal access checks)
  app.get("/api/admin/documents/:id/download", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);

      if (!document) {
        return res.status(404).json({ message: "Dokument nie znaleziony" });
      }

      let fileBuffer: Buffer;
      
      if (document.filePath && document.storageProvider) {
        try {
          fileBuffer = await fileStorageService.download(document.filePath, document.storageProvider);
        } catch {
          return res.status(404).json({ message: "Plik nie znaleziony" });
        }
      } else {
        const legacyPath = path.join(UPLOADS_PATH, document.fileName);
        if (!fs.existsSync(legacyPath)) {
          return res.status(404).json({ message: "Plik nie znaleziony" });
        }
        fileBuffer = fs.readFileSync(legacyPath);
      }

      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(document.originalName)}"`);
      res.setHeader("Content-Type", document.fileType || "application/octet-stream");
      res.send(fileBuffer);
    } catch (error) {
      console.error("Download document (admin) error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania dokumentu" });
    }
  });

  // Get all lab tests
  app.get("/api/admin/lab-tests", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allLabTests = await storage.getAllLabTests();
      res.json({ data: allLabTests });
    } catch (error) {
      console.error("Get all lab tests error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania testów laboratoryjnych" });
    }
  });

  // ==================== LAB TEST CATALOG SYNC ROUTES ====================

  // Get full lab test catalog (including inactive) for admin
  app.get("/api/admin/lab-tests/catalog", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const catalog = await storage.getAllCatalogTests();
      res.json({ catalog });
    } catch (error) {
      console.error("Get full catalog error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania katalogu" });
    }
  });

  // Get WooCommerce sync settings
  app.get("/api/admin/lab-tests/settings", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const categorySetting = await storage.getSetting("woocommerce_lab_test_categories");
      const lastSyncSetting = await storage.getSetting("woocommerce_last_sync");
      
      res.json({
        categoryIds: categorySetting?.value ? JSON.parse(categorySetting.value) : [],
        lastSyncAt: lastSyncSetting?.value || null,
      });
    } catch (error) {
      console.error("Get lab test settings error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania ustawień" });
    }
  });

  // Update WooCommerce sync settings
  app.put("/api/admin/lab-tests/settings", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      const { categoryIds } = req.body;

      if (!Array.isArray(categoryIds)) {
        return res.status(400).json({ message: "categoryIds musi być tablicą" });
      }

      await storage.setSetting(
        "woocommerce_lab_test_categories",
        JSON.stringify(categoryIds),
        user.id
      );

      res.json({ message: "Ustawienia zapisane", categoryIds });
    } catch (error) {
      console.error("Update lab test settings error:", error);
      res.status(500).json({ message: "Błąd podczas zapisywania ustawień" });
    }
  });

  // Get WooCommerce categories
  app.get("/api/admin/woocommerce/categories", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const wooClient = createWooCommerceClient();
      if (!wooClient) {
        return res.status(503).json({ message: "WooCommerce nie jest skonfigurowany" });
      }

      const categories = await wooClient.getCategories();
      res.json({ categories });
    } catch (error) {
      console.error("Get WooCommerce categories error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania kategorii WooCommerce" });
    }
  });

  // Sync lab tests from WooCommerce
  app.post("/api/admin/lab-tests/sync", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      const wooClient = createWooCommerceClient();
      
      if (!wooClient) {
        return res.status(503).json({ message: "WooCommerce nie jest skonfigurowany" });
      }

      // Accept categoryIds from request body, or fall back to saved settings
      let categoryIds = req.body.categoryIds;
      if (!categoryIds || categoryIds.length === 0) {
        const categorySetting = await storage.getSetting("woocommerce_lab_test_categories");
        categoryIds = categorySetting?.value ? JSON.parse(categorySetting.value) : [];
      }

      if (categoryIds.length === 0) {
        return res.status(400).json({ message: "Najpierw wybierz kategorie produktów" });
      }
      
      // Save the categories before syncing
      await storage.setSetting("woocommerce_lab_test_categories", JSON.stringify(categoryIds), user.id);

      const products = await wooClient.getProductsByCategory(categoryIds);
      
      let syncedCount = 0;
      const activeWooProductIds: string[] = [];

      for (const product of products) {
        const wooProductId = product.id.toString();
        activeWooProductIds.push(wooProductId);

        await storage.upsertCatalogTest({
          testName: product.name,
          description: product.short_description || product.description || null,
          price: product.price || product.regular_price || "0",
          currency: "PLN",
          wooProductId,
          sku: product.sku || null,
          imageUrl: product.images?.[0]?.src || null,
          stockStatus: product.stock_status || "instock",
          isActive: true,
          lastSyncedAt: new Date(),
        });
        syncedCount++;
      }

      const deactivatedCount = await storage.deactivateMissingCatalogTests(activeWooProductIds);

      await storage.setSetting("woocommerce_last_sync", new Date().toISOString(), user.id);

      res.json({
        message: "Synchronizacja zakończona",
        syncedCount,
        deactivatedCount,
      });
    } catch (error) {
      console.error("Sync lab tests error:", error);
      res.status(500).json({ message: "Błąd podczas synchronizacji" });
    }
  });

  // Get all consultations
  app.get("/api/admin/consultations", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allConsultations = await storage.getAllConsultations();
      res.json({ data: allConsultations });
    } catch (error) {
      console.error("Get all consultations error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania konsultacji" });
    }
  });

  // Get all specialist assignments
  app.get("/api/admin/assignments", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const allAssignments = await storage.getAllAssignments();
      res.json({ data: allAssignments });
    } catch (error) {
      console.error("Get all assignments error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania przypisań" });
    }
  });

  // Create specialist assignment
  app.post("/api/admin/assignments", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      const { childId, specialistId, role, notes } = req.body;

      if (!childId || !specialistId) {
        return res.status(400).json({ message: "Wymagane: childId i specialistId" });
      }

      const assignment = await storage.createAssignment({
        childId,
        specialistId,
        assignedBy: user.id,
        role: role || "primary",
        isActive: true,
        notes: notes || null,
      });

      try {
        const child = await storage.getChild(childId);
        const specialist = await storage.getUser(specialistId);
        if (child && specialist) {
          const parent = await storage.getParent(child.parentId);
          if (parent) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const childName = `${child.firstName} ${child.lastName}`;
              const specialistProfile = await storage.getSpecialistProfile(specialistId);
              const specialty = specialistProfile?.specialty || "Specjalista";
              const portalUrl = `${getBaseUrl()}/dashboard`;
              const emailTemplate = await specialistAssignedEmail(
                parentUser.name,
                childName,
                specialist.name,
                specialty,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        }
      } catch (emailError) {
        console.error("Error sending specialist assigned email:", emailError);
      }

      res.status(201).json({ data: assignment });
    } catch (error) {
      console.error("Create assignment error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia przypisania" });
    }
  });

  // Update assignment
  app.put("/api/admin/assignments/:id", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      const assignment = await storage.updateAssignment(assignmentId, req.body);

      if (!assignment) {
        return res.status(404).json({ message: "Przypisanie nie znalezione" });
      }

      res.json({ data: assignment });
    } catch (error) {
      console.error("Update assignment error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji przypisania" });
    }
  });

  // Delete assignment
  app.delete("/api/admin/assignments/:id", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.id);
      const deleted = await storage.deleteAssignment(assignmentId);

      if (!deleted) {
        return res.status(404).json({ message: "Przypisanie nie znalezione" });
      }

      res.json({ message: "Przypisanie usunięte" });
    } catch (error) {
      console.error("Delete assignment error:", error);
      res.status(500).json({ message: "Błąd podczas usuwania przypisania" });
    }
  });

  // Update specialist profile (admin)
  app.put("/api/admin/specialists/:userId", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      
      // Validate request body with Zod
      const validation = updateSpecialistSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: fromZodError(validation.error).message 
        });
      }
      
      const { name, email, specialty, phone, clinicName, clinicAddress } = validation.data;

      // Get existing user
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Użytkownik nie znaleziony" });
      }

      // Build update object only with provided fields
      const userUpdateData: { name?: string; email?: string } = {};
      if (name && name.trim()) userUpdateData.name = name;
      if (email && email.trim()) userUpdateData.email = email;
      
      // Update user if there are changes
      if (Object.keys(userUpdateData).length > 0) {
        await storage.updateUser(userId, userUpdateData);
      }

      // Get existing profile to preserve non-updated fields
      const existingProfile = await storage.getSpecialistProfile(userId);
      
      // Update or create specialist profile
      await storage.upsertSpecialistProfile({
        userId,
        specialty: specialty !== undefined && specialty.trim() ? specialty : (existingProfile?.specialty || null),
        phone: phone !== undefined && phone.trim() ? phone : (existingProfile?.phone || null),
        clinicName: clinicName !== undefined && clinicName.trim() ? clinicName : (existingProfile?.clinicName || null),
        clinicAddress: clinicAddress !== undefined && clinicAddress.trim() ? clinicAddress : (existingProfile?.clinicAddress || null),
      });

      res.json({ message: "Profil specjalisty zaktualizowany" });
    } catch (error) {
      console.error("Update specialist error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji specjalisty" });
    }
  });

  // Update child (admin)
  app.put("/api/admin/children/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.id);
      
      // Validate request body with Zod
      const validation = updateChildSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: fromZodError(validation.error).message 
        });
      }
      
      const { firstName, lastName, dateOfBirth, diagnosis, stage } = validation.data;

      const child = await storage.getChild(childId);
      if (!child) {
        return res.status(404).json({ message: "Dziecko nie znalezione" });
      }

      const oldStage = child.stage;

      // Build update object only with non-empty provided fields
      const updateData: Record<string, unknown> = {};
      if (firstName && firstName.trim()) updateData.firstName = firstName;
      if (lastName && lastName.trim()) updateData.lastName = lastName;
      if (dateOfBirth !== undefined) updateData.dateOfBirth = dateOfBirth || child.dateOfBirth;
      if (diagnosis !== undefined) updateData.diagnosis = diagnosis || child.diagnosis;
      if (stage !== undefined) updateData.stage = stage || child.stage;

      const updated = await storage.updateChild(childId, updateData);

      if (stage && stage !== oldStage) {
        try {
          const parent = await storage.getParent(child.parentId);
          if (parent) {
            const parentUser = await storage.getUser(parent.userId);
            if (parentUser) {
              const childName = `${child.firstName} ${child.lastName}`;
              const portalUrl = `${getBaseUrl()}/dashboard`;
              const emailTemplate = await treatmentStageUpdatedEmail(
                parentUser.name,
                childName,
                stage,
                portalUrl
              );
              await sendEmail({
                to: parentUser.email,
                subject: emailTemplate.subject,
                html: emailTemplate.html,
                text: emailTemplate.text,
              });
            }
          }
        } catch (emailError) {
          console.error("Error sending treatment stage update email:", emailError);
        }
      }

      res.json({ child: updated });
    } catch (error) {
      console.error("Update child error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji dziecka" });
    }
  });

  // Update parent (admin)
  app.put("/api/admin/parents/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const parentId = parseInt(req.params.id);
      
      // Validate request body with Zod
      const validation = updateParentSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: fromZodError(validation.error).message 
        });
      }
      
      const { name, email, phone, city, portalAccessGranted } = validation.data;

      const parent = await storage.getParent(parentId);
      if (!parent) {
        return res.status(404).json({ message: "Rodzic nie znaleziony" });
      }

      // Build user update object only with non-empty provided fields
      const userUpdateData: { name?: string; email?: string } = {};
      if (name && name.trim()) userUpdateData.name = name;
      if (email && email.trim()) userUpdateData.email = email;
      
      // Update user if there are changes
      if (Object.keys(userUpdateData).length > 0) {
        const user = await storage.getUser(parent.userId);
        if (user) {
          await storage.updateUser(parent.userId, userUpdateData);
        }
      }

      // Build parent update object only with provided fields
      const parentUpdateData: Record<string, unknown> = {};
      if (phone !== undefined && phone.trim()) parentUpdateData.phone = phone;
      if (city !== undefined && city.trim()) parentUpdateData.city = city;
      if (portalAccessGranted !== undefined) parentUpdateData.portalAccessGranted = portalAccessGranted;

      // Only update parent if there are changes
      let updated = parent;
      if (Object.keys(parentUpdateData).length > 0) {
        updated = await storage.updateParent(parentId, parentUpdateData);
      }

      res.json({ parent: updated });
    } catch (error) {
      console.error("Update parent error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji rodzica" });
    }
  });

  // ==================== PAYMENT / CHECKOUT ROUTES ====================
  
  // Get payments for a child
  app.get("/api/children/:childId/payments", requireAuth, async (req: Request, res: Response) => {
    try {
      const childId = parseInt(req.params.childId);
      const user = req.user as Express.User;

      if (!await hasChildAccess(user, childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const payments = await storage.getPaymentsByChildId(childId);
      res.json({ payments });
    } catch (error) {
      console.error("Get payments error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania płatności" });
    }
  });

  // Create checkout session (generates WooCommerce checkout URL)
  app.post("/api/checkout/create", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as Express.User;
      const { childId, labTestId, productType, amount, returnUrlSuccess, returnUrlCancel } = req.body;

      if (!childId) {
        return res.status(400).json({ message: "Brak ID dziecka" });
      }

      const childIdNum = parseInt(childId);
      if (!await hasChildAccess(user, childIdNum)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const wooBaseUrl = process.env.WOOCOMMERCE_STORE_URL;
      const wooConsumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
      const wooConsumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;

      if (!wooBaseUrl || !wooConsumerKey || !wooConsumerSecret) {
        return res.status(500).json({ message: "Brak konfiguracji WooCommerce" });
      }

      let productName = "Portal ASD";
      let productPrice = amount || "0";
      let portalProductId = null;

      if (labTestId) {
        const labTest = await storage.getLabTestsByChildId(childIdNum);
        const test = labTest.find(t => t.id === parseInt(labTestId));
        if (test) {
          productName = test.testName;
          productPrice = test.price || "0";
          portalProductId = `lab_test_${test.id}`;
        }
      }

      const credentials = Buffer.from(`${wooConsumerKey}:${wooConsumerSecret}`).toString('base64');
      
      const orderData = {
        payment_method: "bacs",
        payment_method_title: "Portal Payment",
        set_paid: false,
        billing: {
          email: user.email,
          first_name: user.name.split(' ')[0] || user.name,
          last_name: user.name.split(' ').slice(1).join(' ') || '',
        },
        line_items: [
          {
            name: productName,
            quantity: 1,
            total: productPrice.toString(),
          }
        ],
        meta_data: [
          { key: "portal_user_id", value: user.id.toString() },
          { key: "portal_child_id", value: childId.toString() },
          { key: "portal_lab_test_id", value: labTestId?.toString() || "" },
          { key: "portal_product_type", value: productType || "lab_test" },
        ]
      };

      const orderResponse = await fetch(`${wooBaseUrl}/wp-json/wc/v3/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${credentials}`,
        },
        body: JSON.stringify(orderData),
      });

      if (!orderResponse.ok) {
        const errorText = await orderResponse.text();
        console.error("WooCommerce order creation failed:", errorText);
        return res.status(500).json({ message: "Błąd tworzenia zamówienia w WooCommerce" });
      }

      const wooOrder = await orderResponse.json() as { id: number; order_key: string };
      const checkoutUrl = `${wooBaseUrl}/checkout/order-pay/${wooOrder.id}/?pay_for_order=true&key=${wooOrder.order_key}`;

      const payment = await storage.createPayment({
        wooOrderId: wooOrder.id.toString(),
        userId: user.id,
        childId: childIdNum,
        labTestId: labTestId ? parseInt(labTestId) : null,
        portalProductId,
        productType: productType || "lab_test",
        amount: productPrice.toString(),
        currency: "PLN",
        status: "pending",
        checkoutUrl,
        returnUrlSuccess: returnUrlSuccess || null,
        returnUrlCancel: returnUrlCancel || null,
      });

      res.status(201).json({ payment, checkoutUrl });
    } catch (error) {
      console.error("Create checkout error:", error);
      res.status(500).json({ message: "Błąd podczas tworzenia płatności" });
    }
  });

  // WooCommerce webhook handler
  app.post("/api/webhooks/woocommerce", async (req: Request, res: Response) => {
    try {
      const webhookTopic = req.headers['x-wc-webhook-topic'] as string;
      const webhookResource = req.headers['x-wc-webhook-resource'] as string;
      
      console.log("Webhook received - Topic:", webhookTopic, "Resource:", webhookResource, "Body keys:", Object.keys(req.body || {}));
      
      // Handle WooCommerce ping/verification request or any non-order webhook
      if (!req.body?.id || webhookResource === 'action') {
        console.log("WooCommerce webhook ping/test received - responding OK");
        return res.status(200).json({ message: "Webhook ping successful" });
      }

      const webhookSecret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;
      const signature = req.headers['x-wc-webhook-signature'] as string;

      if (webhookSecret && signature) {
        const crypto = await import('crypto');
        const expectedSignature = crypto
          .createHmac('sha256', webhookSecret)
          .update(JSON.stringify(req.body))
          .digest('base64');
        
        if (signature !== expectedSignature) {
          console.error("Invalid webhook signature");
          return res.status(401).json({ message: "Invalid signature" });
        }
      }

      const { id: wooOrderId, status, date_paid } = req.body;

      const payment = await storage.getPaymentByWooOrderId(wooOrderId.toString());
      
      if (!payment) {
        console.log(`Payment not found for WooCommerce order ${wooOrderId}`);
        return res.status(200).json({ message: "Order not tracked in portal" });
      }

      let portalStatus = payment.status;
      let paidAt = null;

      if (status === 'completed' || status === 'processing') {
        portalStatus = 'completed';
        paidAt = date_paid ? new Date(date_paid) : new Date();
        
        if (payment.labTestId) {
          await storage.updateLabTest(payment.labTestId, { paymentStatus: 'Paid' });
        }
      } else if (status === 'failed' || status === 'cancelled') {
        portalStatus = 'failed';
      } else if (status === 'refunded') {
        portalStatus = 'refunded';
        
        if (payment.labTestId) {
          await storage.updateLabTest(payment.labTestId, { paymentStatus: 'Pending' });
        }
      }

      await storage.updatePayment(payment.id, { 
        status: portalStatus,
        paidAt 
      });

      res.status(200).json({ message: "Webhook processed" });
    } catch (error) {
      console.error("Webhook processing error:", error);
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });

  // ==================== LOGO ROUTES ====================

  // Get public logo (no auth required)
  app.get("/api/settings/logo", async (req: Request, res: Response) => {
    try {
      const logoSetting = await storage.getSetting("app_logo");
      res.json({ logo: logoSetting?.value || null });
    } catch (error) {
      console.error("Get logo error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania logo" });
    }
  });

  // Upload logo (admin only)
  app.post("/api/admin/logo", requireRole("admin"), upload.single("logo"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Brak pliku logo" });
      }

      const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp", "image/svg+xml"];
      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "Nieprawidłowy format obrazu. Dozwolone: JPEG, PNG, GIF, WebP, SVG" });
      }

      const user = req.user as Express.User;
      
      // Delete old logo if exists
      const oldLogoSetting = await storage.getSetting("app_logo");
      if (oldLogoSetting?.value) {
        const oldLogoPath = path.join(UPLOADS_PATH, path.basename(oldLogoSetting.value));
        if (fs.existsSync(oldLogoPath)) {
          fs.unlinkSync(oldLogoPath);
        }
      }

      const logoUrl = `/uploads/${req.file.filename}`;
      await storage.setSetting("app_logo", logoUrl, user.id);

      res.json({ logo: logoUrl, message: "Logo zostało zaktualizowane" });
    } catch (error) {
      console.error("Upload logo error:", error);
      if (req.file) fs.unlinkSync(req.file.path);
      res.status(500).json({ message: "Błąd podczas przesyłania logo" });
    }
  });

  // ==================== PUBLIC SETTINGS ROUTES ====================

  // Get public settings (no auth required)
  app.get("/api/settings/public", async (req: Request, res: Response) => {
    try {
      const supportEmail = await storage.getSetting("support_email");
      const privacyPolicy = await storage.getSetting("privacy_policy");
      
      res.json({
        support_email: supportEmail?.value || "",
        privacy_policy: privacyPolicy?.value || "",
      });
    } catch (error) {
      console.error("Get public settings error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania ustawień" });
    }
  });

  // Update admin setting
  app.put("/api/admin/settings/:key", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { key } = req.params;
      const { value } = req.body;
      const user = req.user as Express.User;

      if (!key || value === undefined) {
        return res.status(400).json({ message: "Wymagany klucz i wartość" });
      }

      const allowedKeys = ["support_email", "privacy_policy", "smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_from_email", "smtp_secure", "app_logo"];
      if (!allowedKeys.includes(key)) {
        return res.status(400).json({ message: "Niedozwolony klucz ustawienia" });
      }

      // Validate value based on key
      const validator = settingsValidation[key as keyof typeof settingsValidation];
      if (validator) {
        const result = validator.safeParse(value);
        if (!result.success) {
          return res.status(400).json({ message: result.error.errors[0]?.message || "Nieprawidłowa wartość" });
        }
      }

      const setting = await storage.setSetting(key, value, user.id);
      res.json({ setting });
    } catch (error) {
      console.error("Update setting error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji ustawienia" });
    }
  });

  // Get admin settings
  app.get("/api/admin/settings/support", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const supportEmail = await storage.getSetting("support_email");
      const privacyPolicy = await storage.getSetting("privacy_policy");
      
      res.json({
        support_email: supportEmail?.value || "",
        privacy_policy: privacyPolicy?.value || "",
      });
    } catch (error) {
      console.error("Get admin settings error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania ustawień" });
    }
  });

  // Get SMTP settings
  app.get("/api/admin/settings/smtp", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const [host, port, user, password, fromEmail, secure] = await Promise.all([
        storage.getSetting("smtp_host"),
        storage.getSetting("smtp_port"),
        storage.getSetting("smtp_user"),
        storage.getSetting("smtp_password"),
        storage.getSetting("smtp_from_email"),
        storage.getSetting("smtp_secure"),
      ]);
      
      res.json({
        smtp_host: host?.value || "",
        smtp_port: port?.value || "587",
        smtp_user: user?.value || "",
        smtp_password: password?.value || "",
        smtp_from_email: fromEmail?.value || "",
        smtp_secure: secure?.value || "true",
      });
    } catch (error) {
      console.error("Get SMTP settings error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania ustawień SMTP" });
    }
  });

  // Send test email
  app.post("/api/admin/email/test", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { toEmail } = req.body;

      if (!toEmail) {
        return res.status(400).json({ message: "Adres email odbiorcy jest wymagany" });
      }

      const emailValidation = z.string().email().safeParse(toEmail);
      if (!emailValidation.success) {
        return res.status(400).json({ message: "Nieprawidłowy format adresu email" });
      }

      const config = await getSmtpConfig();
      if (!config) {
        return res.status(400).json({ 
          message: "SMTP nie jest skonfigurowany. Najpierw zapisz ustawienia SMTP." 
        });
      }

      const result = await sendEmail({
        to: toEmail,
        subject: "Test SMTP - Portal ASD Diagnostyka",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>Testowa wiadomość email</h2>
            <p>Gratulacje! Konfiguracja SMTP działa poprawnie.</p>
            <p>Ta wiadomość została wysłana z portalu ASD Diagnostyka.</p>
            <hr />
            <p style="color: #666; font-size: 12px;">
              Wiadomość wygenerowana automatycznie - prosimy nie odpowiadać.
            </p>
          </div>
        `,
        text: "Testowa wiadomość email. Konfiguracja SMTP działa poprawnie.",
      });

      if (result.success) {
        res.json({ 
          message: "Email testowy został wysłany pomyślnie",
          messageId: result.messageId 
        });
      } else {
        res.status(500).json({ message: result.error || "Błąd podczas wysyłania emaila" });
      }
    } catch (error) {
      console.error("Test email error:", error);
      res.status(500).json({ message: "Błąd podczas wysyłania emaila testowego" });
    }
  });

  // ==================== CONTACT FORM ROUTES ====================

  // Submit contact form
  app.post("/api/contact", async (req: Request, res: Response) => {
    try {
      // Validate input
      const validation = contactFormSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: fromZodError(validation.error).message 
        });
      }

      const { email, subject, message } = validation.data;

      const supportEmailSetting = await storage.getSetting("support_email");
      const supportEmail = supportEmailSetting?.value;

      // Find an admin user to associate this message with
      const adminUsers = await storage.getAllUsers();
      const adminUser = adminUsers.find(u => u.role === "admin");
      
      if (!adminUser) {
        console.error("No admin user found for contact message");
        return res.status(500).json({ message: "Błąd konfiguracji systemu - brak administratora" });
      }

      // Store as a message in the system (senderId = admin, as the system is routing the message)
      const contactMessage = await storage.createMessage({
        senderId: adminUser.id,
        recipientId: adminUser.id,
        childId: null,
        subject: subject || "Kontakt z portalu",
        message: `Od: ${email}\n\n${message}`,
      });

      try {
        const confirmationTemplate = await supportRequestConfirmationEmail(
          email,
          subject || "Kontakt z portalu"
        );
        await sendEmail({
          to: email,
          subject: confirmationTemplate.subject,
          html: confirmationTemplate.html,
          text: confirmationTemplate.text,
        });

        const adminEmail = supportEmail || adminUser.email;
        const adminTemplate = await supportRequestAdminEmail(
          adminEmail,
          email,
          subject || "Kontakt z portalu",
          message
        );
        await sendEmail({
          to: adminEmail,
          subject: adminTemplate.subject,
          html: adminTemplate.html,
          text: adminTemplate.text,
        });
      } catch (emailError) {
        console.error("Error sending contact form emails:", emailError);
      }

      res.status(201).json({ 
        message: "Wiadomość została wysłana",
        contactId: contactMessage.id 
      });
    } catch (error) {
      console.error("Contact form error:", error);
      res.status(500).json({ message: "Błąd podczas wysyłania wiadomości" });
    }
  });

  // Get payment by ID
  app.get("/api/payments/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const paymentId = parseInt(req.params.id);
      const payment = await storage.getPayment(paymentId);

      if (!payment) {
        return res.status(404).json({ message: "Płatność nie znaleziona" });
      }

      const user = req.user as Express.User;
      if (!await hasChildAccess(user, payment.childId)) {
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      res.json({ payment });
    } catch (error) {
      console.error("Get payment error:", error);
      res.status(500).json({ message: "Błąd podczas pobierania płatności" });
    }
  });

  return httpServer;
}
