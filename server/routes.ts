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
import { upload, UPLOADS_PATH } from "./upload";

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

      const updated = await storage.updateChild(childId, req.body);
      res.json({ child: updated });
    } catch (error) {
      console.error("Update child error:", error);
      res.status(500).json({ message: "Błąd podczas aktualizacji dziecka" });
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
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "Brak ID dziecka" });
      }

      const childIdNum = parseInt(childId);
      if (!await hasChildAccess(user, childIdNum)) {
        fs.unlinkSync(req.file.path);
        return res.status(403).json({ message: "Brak uprawnień" });
      }

      const document = await storage.createDocument({
        childId: childIdNum,
        uploadedBy: user.id,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        category: category || "other",
        description: description || null,
      });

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

      const filePath = path.join(UPLOADS_PATH, document.fileName);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Plik nie znaleziony" });
      }

      res.download(filePath, document.originalName);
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

      const filePath = path.join(UPLOADS_PATH, document.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      await storage.deleteDocument(documentId);
      res.json({ message: "Dokument usunięty" });
    } catch (error) {
      console.error("Delete document error:", error);
      res.status(500).json({ message: "Błąd podczas usuwania dokumentu" });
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

  // Get all specialists
  app.get("/api/admin/specialists", requireRole("admin", "concierge"), async (req: Request, res: Response) => {
    try {
      const specialists = await storage.getAllSpecialists();
      const specialistsWithoutPasswords = specialists.map(({ password, ...user }) => user);
      res.json({ data: specialistsWithoutPasswords });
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

  return httpServer;
}
