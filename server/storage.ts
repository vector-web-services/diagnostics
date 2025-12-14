import { 
  type User, 
  type InsertUser,
  type Parent,
  type InsertParent,
  type Child,
  type InsertChild,
  type Document,
  type InsertDocument,
  type LabTest,
  type InsertLabTest,
  type LabTestCatalog,
  type InsertLabTestCatalog,
  type Message,
  type InsertMessage,
  type Timeline,
  type InsertTimeline,
  type Consultation,
  type InsertConsultation,
  type SpecialistAssignment,
  type InsertSpecialistAssignment,
  type Payment,
  type InsertPayment,
  type AppSetting,
  type InsertAppSetting,
  type Specialist,
  type InsertSpecialist,
  users,
  parents,
  children,
  documents,
  labTests,
  labTestCatalog,
  messages,
  timeline,
  consultations,
  specialistAssignments,
  consultationAllowance,
  payments,
  appSettings,
  specialists
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, count, isNull, not } from "drizzle-orm";

export interface AdminStats {
  totalParents: number;
  totalChildren: number;
  totalSpecialists: number;
  totalDocuments: number;
  totalLabTests: number;
  pendingDocuments: number;
}

export interface ParentWithUser {
  parent: Parent;
  user: User;
}

export interface SpecialistWithProfile {
  user: User;
  profile: Specialist | null;
}

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined>;
  
  // Parent methods
  getParent(id: number): Promise<Parent | undefined>;
  getParentByUserId(userId: number): Promise<Parent | undefined>;
  createParent(parent: InsertParent): Promise<Parent>;
  updateParent(id: number, data: Partial<InsertParent>): Promise<Parent | undefined>;
  
  // Children methods
  getChildrenByParentId(parentId: number): Promise<Child[]>;
  getChild(id: number): Promise<Child | undefined>;
  createChild(child: InsertChild): Promise<Child>;
  updateChild(id: number, data: Partial<InsertChild>): Promise<Child | undefined>;
  
  // Document methods
  getDocumentsByChildId(childId: number): Promise<Document[]>;
  getDocument(id: number): Promise<Document | undefined>;
  createDocument(document: InsertDocument): Promise<Document>;
  updateDocument(id: number, data: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: number): Promise<boolean>;
  
  // Lab test methods
  getLabTestsByChildId(childId: number): Promise<LabTest[]>;
  createLabTest(labTest: InsertLabTest): Promise<LabTest>;
  updateLabTest(id: number, data: Partial<InsertLabTest>): Promise<LabTest | undefined>;
  
  // Lab catalog methods
  getActiveCatalogTests(): Promise<LabTestCatalog[]>;
  createCatalogTest(test: InsertLabTestCatalog): Promise<LabTestCatalog>;
  
  // Messages methods
  getMessagesByChildId(childId: number): Promise<Message[]>;
  getConversation(senderId: number, recipientId: number, childId?: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: number): Promise<void>;
  
  // Timeline methods
  getTimelineByChildId(childId: number): Promise<Timeline[]>;
  createTimelineEntry(entry: InsertTimeline): Promise<Timeline>;
  
  // Consultation methods
  getConsultationsByChildId(childId: number): Promise<Consultation[]>;
  createConsultation(consultation: InsertConsultation): Promise<Consultation>;
  
  // Specialist assignments
  getAssignmentsByChildId(childId: number): Promise<SpecialistAssignment[]>;
  getAssignmentsBySpecialistId(specialistId: number): Promise<SpecialistAssignment[]>;
  createAssignment(assignment: InsertSpecialistAssignment): Promise<SpecialistAssignment>;
  updateAssignment(id: number, data: Partial<InsertSpecialistAssignment>): Promise<SpecialistAssignment | undefined>;
  deleteAssignment(id: number): Promise<boolean>;
  
  // Specialist profile methods
  getSpecialistProfile(userId: number): Promise<Specialist | undefined>;
  upsertSpecialistProfile(data: InsertSpecialist): Promise<Specialist>;
  getAllSpecialistsWithProfiles(): Promise<SpecialistWithProfile[]>;
  
  // Admin methods
  getAllUsers(): Promise<User[]>;
  getAllParents(): Promise<ParentWithUser[]>;
  getAllChildren(): Promise<Child[]>;
  getAllSpecialists(): Promise<User[]>;
  getAllDocuments(): Promise<Document[]>;
  getAllLabTests(): Promise<LabTest[]>;
  getAllConsultations(): Promise<Consultation[]>;
  getAllAssignments(): Promise<SpecialistAssignment[]>;
  getAdminStats(): Promise<AdminStats>;
  
  // Payment methods
  getPaymentsByChildId(childId: number): Promise<Payment[]>;
  getPaymentsByUserId(userId: number): Promise<Payment[]>;
  getPayment(id: number): Promise<Payment | undefined>;
  getPaymentByWooOrderId(wooOrderId: string): Promise<Payment | undefined>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: number, data: Partial<InsertPayment>): Promise<Payment | undefined>;
  
  // App settings methods
  getSetting(key: string): Promise<AppSetting | undefined>;
  setSetting(key: string, value: string, updatedBy?: number): Promise<AppSetting>;
  
  // Lab catalog sync methods
  getAllCatalogTests(): Promise<LabTestCatalog[]>;
  getCatalogTestByWooProductId(wooProductId: string): Promise<LabTestCatalog | undefined>;
  upsertCatalogTest(test: InsertLabTestCatalog): Promise<LabTestCatalog>;
  deactivateMissingCatalogTests(activeWooProductIds: string[]): Promise<number>;
  
  // Child deletion methods (GDPR)
  hasChildHistory(childId: number): Promise<{hasHistory: boolean; details: {documents: number; labTests: number; messages: number; timeline: number; consultations: number; assignments: number}}>;
  deleteChildCompletely(childId: number): Promise<boolean>;
  requestChildDeletion(childId: number, scheduledFor: Date): Promise<Child | undefined>;
  cancelChildDeletion(childId: number): Promise<Child | undefined>;
  deleteChild(childId: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  // Parent methods
  async getParent(id: number): Promise<Parent | undefined> {
    const [parent] = await db.select().from(parents).where(eq(parents.id, id));
    return parent || undefined;
  }

  async getParentByUserId(userId: number): Promise<Parent | undefined> {
    const [parent] = await db.select().from(parents).where(eq(parents.userId, userId));
    return parent || undefined;
  }

  async createParent(insertParent: InsertParent): Promise<Parent> {
    const [parent] = await db.insert(parents).values(insertParent).returning();
    return parent;
  }

  async updateParent(id: number, data: Partial<InsertParent>): Promise<Parent | undefined> {
    const [parent] = await db.update(parents).set(data).where(eq(parents.id, id)).returning();
    return parent || undefined;
  }

  // Children methods
  async getChildrenByParentId(parentId: number): Promise<Child[]> {
    return await db.select().from(children).where(eq(children.parentId, parentId));
  }

  async getChild(id: number): Promise<Child | undefined> {
    const [child] = await db.select().from(children).where(eq(children.id, id));
    return child || undefined;
  }

  async createChild(insertChild: InsertChild): Promise<Child> {
    const [child] = await db.insert(children).values(insertChild).returning();
    return child;
  }

  async updateChild(id: number, data: Partial<InsertChild>): Promise<Child | undefined> {
    const [child] = await db.update(children).set(data).where(eq(children.id, id)).returning();
    return child || undefined;
  }

  // Document methods
  async getDocumentsByChildId(childId: number): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.childId, childId)).orderBy(desc(documents.createdAt));
  }

  async getDocument(id: number): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document || undefined;
  }

  async createDocument(insertDocument: InsertDocument): Promise<Document> {
    const [document] = await db.insert(documents).values(insertDocument).returning();
    return document;
  }

  async updateDocument(id: number, data: Partial<InsertDocument>): Promise<Document | undefined> {
    const [document] = await db.update(documents).set(data).where(eq(documents.id, id)).returning();
    return document || undefined;
  }

  async deleteDocument(id: number): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Lab test methods
  async getLabTestsByChildId(childId: number): Promise<LabTest[]> {
    return await db.select().from(labTests).where(eq(labTests.childId, childId)).orderBy(desc(labTests.orderedAt));
  }

  async createLabTest(insertLabTest: InsertLabTest): Promise<LabTest> {
    const [labTest] = await db.insert(labTests).values(insertLabTest).returning();
    return labTest;
  }

  async updateLabTest(id: number, data: Partial<InsertLabTest>): Promise<LabTest | undefined> {
    const [labTest] = await db.update(labTests).set(data).where(eq(labTests.id, id)).returning();
    return labTest || undefined;
  }

  // Lab catalog methods
  async getActiveCatalogTests(): Promise<LabTestCatalog[]> {
    return await db.select().from(labTestCatalog).where(eq(labTestCatalog.isActive, true));
  }

  async createCatalogTest(insertTest: InsertLabTestCatalog): Promise<LabTestCatalog> {
    const [test] = await db.insert(labTestCatalog).values(insertTest).returning();
    return test;
  }

  // Messages methods
  async getMessagesByChildId(childId: number): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.childId, childId)).orderBy(desc(messages.createdAt));
  }

  async getConversation(senderId: number, recipientId: number, childId?: number): Promise<Message[]> {
    if (childId) {
      return await db.select().from(messages)
        .where(eq(messages.childId, childId))
        .orderBy(messages.createdAt);
    }
    return await db.select().from(messages).orderBy(messages.createdAt);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async markMessageAsRead(id: number): Promise<void> {
    await db.update(messages).set({ isRead: true, readAt: new Date() }).where(eq(messages.id, id));
  }

  // Timeline methods
  async getTimelineByChildId(childId: number): Promise<Timeline[]> {
    return await db.select().from(timeline).where(eq(timeline.childId, childId)).orderBy(desc(timeline.createdAt));
  }

  async createTimelineEntry(insertEntry: InsertTimeline): Promise<Timeline> {
    const [entry] = await db.insert(timeline).values(insertEntry).returning();
    return entry;
  }

  // Consultation methods
  async getConsultationsByChildId(childId: number): Promise<Consultation[]> {
    return await db.select().from(consultations).where(eq(consultations.childId, childId)).orderBy(consultations.consultationDate);
  }

  async createConsultation(insertConsultation: InsertConsultation): Promise<Consultation> {
    const [consultation] = await db.insert(consultations).values(insertConsultation).returning();
    return consultation;
  }

  // Specialist assignment methods
  async getAssignmentsByChildId(childId: number): Promise<SpecialistAssignment[]> {
    return await db.select().from(specialistAssignments).where(and(
      eq(specialistAssignments.childId, childId),
      eq(specialistAssignments.isActive, true)
    ));
  }

  async getAssignmentsBySpecialistId(specialistId: number): Promise<SpecialistAssignment[]> {
    return await db.select().from(specialistAssignments).where(and(
      eq(specialistAssignments.specialistId, specialistId),
      eq(specialistAssignments.isActive, true)
    ));
  }

  async createAssignment(insertAssignment: InsertSpecialistAssignment): Promise<SpecialistAssignment> {
    const [assignment] = await db.insert(specialistAssignments).values(insertAssignment).returning();
    return assignment;
  }

  async updateAssignment(id: number, data: Partial<InsertSpecialistAssignment>): Promise<SpecialistAssignment | undefined> {
    const [assignment] = await db.update(specialistAssignments).set(data).where(eq(specialistAssignments.id, id)).returning();
    return assignment || undefined;
  }

  async deleteAssignment(id: number): Promise<boolean> {
    const result = await db.delete(specialistAssignments).where(eq(specialistAssignments.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Specialist profile methods
  async getSpecialistProfile(userId: number): Promise<Specialist | undefined> {
    const [profile] = await db.select().from(specialists).where(eq(specialists.userId, userId));
    return profile || undefined;
  }

  async upsertSpecialistProfile(data: InsertSpecialist): Promise<Specialist> {
    const existing = await this.getSpecialistProfile(data.userId);
    if (existing) {
      const [updated] = await db.update(specialists)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(specialists.userId, data.userId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(specialists).values(data).returning();
    return created;
  }

  async getAllSpecialistsWithProfiles(): Promise<SpecialistWithProfile[]> {
    const rows = await db.select()
      .from(users)
      .leftJoin(specialists, eq(users.id, specialists.userId))
      .where(eq(users.role, "specialist"))
      .orderBy(desc(users.createdAt));
    
    return rows.map(row => ({
      user: row.users,
      profile: row.specialists || null
    }));
  }

  // Admin methods
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getAllParents(): Promise<ParentWithUser[]> {
    const result = await db
      .select()
      .from(parents)
      .innerJoin(users, eq(parents.userId, users.id))
      .orderBy(desc(parents.createdAt));
    
    return result.map(row => ({
      parent: row.parents,
      user: row.users
    }));
  }

  async getAllChildren(): Promise<Child[]> {
    return await db.select().from(children).orderBy(desc(children.createdAt));
  }

  async getAllSpecialists(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, "specialist")).orderBy(desc(users.createdAt));
  }

  async getAllDocuments(): Promise<Document[]> {
    return await db.select().from(documents).orderBy(desc(documents.createdAt));
  }

  async getAllLabTests(): Promise<LabTest[]> {
    return await db.select().from(labTests).orderBy(desc(labTests.orderedAt));
  }

  async getAllConsultations(): Promise<Consultation[]> {
    return await db.select().from(consultations).orderBy(desc(consultations.consultationDate));
  }

  async getAllAssignments(): Promise<SpecialistAssignment[]> {
    return await db.select().from(specialistAssignments).orderBy(desc(specialistAssignments.createdAt));
  }

  async getAdminStats(): Promise<AdminStats> {
    const [parentCount] = await db.select({ count: count() }).from(parents);
    const [childCount] = await db.select({ count: count() }).from(children);
    const [specialistCount] = await db.select({ count: count() }).from(users).where(eq(users.role, "specialist"));
    const [documentCount] = await db.select({ count: count() }).from(documents);
    const [labTestCount] = await db.select({ count: count() }).from(labTests);
    const [pendingDocCount] = await db.select({ count: count() }).from(documents).where(eq(documents.isReviewed, false));

    return {
      totalParents: parentCount.count,
      totalChildren: childCount.count,
      totalSpecialists: specialistCount.count,
      totalDocuments: documentCount.count,
      totalLabTests: labTestCount.count,
      pendingDocuments: pendingDocCount.count,
    };
  }

  // Payment methods
  async getPaymentsByChildId(childId: number): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.childId, childId)).orderBy(desc(payments.createdAt));
  }

  async getPaymentsByUserId(userId: number): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt));
  }

  async getPayment(id: number): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment || undefined;
  }

  async getPaymentByWooOrderId(wooOrderId: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.wooOrderId, wooOrderId));
    return payment || undefined;
  }

  async createPayment(insertPayment: InsertPayment): Promise<Payment> {
    const [payment] = await db.insert(payments).values(insertPayment).returning();
    return payment;
  }

  async updatePayment(id: number, data: Partial<InsertPayment>): Promise<Payment | undefined> {
    const [payment] = await db.update(payments).set(data).where(eq(payments.id, id)).returning();
    return payment || undefined;
  }

  // App settings methods
  async getSetting(key: string): Promise<AppSetting | undefined> {
    const [setting] = await db.select().from(appSettings).where(eq(appSettings.key, key));
    return setting || undefined;
  }

  async setSetting(key: string, value: string, updatedBy?: number): Promise<AppSetting> {
    const existing = await this.getSetting(key);
    if (existing) {
      const [updated] = await db.update(appSettings)
        .set({ value, updatedBy, updatedAt: new Date() })
        .where(eq(appSettings.key, key))
        .returning();
      return updated;
    }
    const [created] = await db.insert(appSettings)
      .values({ key, value, updatedBy })
      .returning();
    return created;
  }

  // Lab catalog sync methods
  async getAllCatalogTests(): Promise<LabTestCatalog[]> {
    return await db.select().from(labTestCatalog).orderBy(labTestCatalog.testName);
  }

  async getCatalogTestByWooProductId(wooProductId: string): Promise<LabTestCatalog | undefined> {
    const [test] = await db.select().from(labTestCatalog).where(eq(labTestCatalog.wooProductId, wooProductId));
    return test || undefined;
  }

  async upsertCatalogTest(test: InsertLabTestCatalog): Promise<LabTestCatalog> {
    if (test.wooProductId) {
      const existing = await this.getCatalogTestByWooProductId(test.wooProductId);
      if (existing) {
        const [updated] = await db.update(labTestCatalog)
          .set({ ...test, updatedAt: new Date() })
          .where(eq(labTestCatalog.wooProductId, test.wooProductId))
          .returning();
        return updated;
      }
    }
    const [created] = await db.insert(labTestCatalog).values(test).returning();
    return created;
  }

  async deactivateMissingCatalogTests(activeWooProductIds: string[]): Promise<number> {
    // Get all currently active WooCommerce-linked tests
    const allWooTests = await db.select()
      .from(labTestCatalog)
      .where(and(
        not(isNull(labTestCatalog.wooProductId)),
        eq(labTestCatalog.isActive, true)
      ));
    
    // Log when deactivating all products (empty sync result)
    if (activeWooProductIds.length === 0 && allWooTests.length > 0) {
      console.log(`deactivateMissingCatalogTests: WooCommerce returned 0 products, deactivating ${allWooTests.length} tests`);
    }
    
    let deactivatedCount = 0;
    for (const test of allWooTests) {
      if (test.wooProductId && !activeWooProductIds.includes(test.wooProductId)) {
        await db.update(labTestCatalog)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(labTestCatalog.id, test.id));
        deactivatedCount++;
      }
    }
    return deactivatedCount;
  }

  // Child deletion methods (GDPR)
  async hasChildHistory(childId: number): Promise<{hasHistory: boolean; details: {documents: number; labTests: number; messages: number; timeline: number; consultations: number; assignments: number}}> {
    const [docCount] = await db.select({ count: count() }).from(documents).where(eq(documents.childId, childId));
    const [labCount] = await db.select({ count: count() }).from(labTests).where(eq(labTests.childId, childId));
    const [msgCount] = await db.select({ count: count() }).from(messages).where(eq(messages.childId, childId));
    const [timeCount] = await db.select({ count: count() }).from(timeline).where(eq(timeline.childId, childId));
    const [consultCount] = await db.select({ count: count() }).from(consultations).where(eq(consultations.childId, childId));
    const [assignCount] = await db.select({ count: count() }).from(specialistAssignments).where(eq(specialistAssignments.childId, childId));

    const details = {
      documents: docCount.count,
      labTests: labCount.count,
      messages: msgCount.count,
      timeline: timeCount.count,
      consultations: consultCount.count,
      assignments: assignCount.count,
    };

    const hasHistory = Object.values(details).some(c => c > 0);
    return { hasHistory, details };
  }

  async deleteChildCompletely(childId: number): Promise<boolean> {
    // Delete all related records first (cascade)
    await db.delete(specialistAssignments).where(eq(specialistAssignments.childId, childId));
    await db.delete(consultations).where(eq(consultations.childId, childId));
    await db.delete(timeline).where(eq(timeline.childId, childId));
    await db.delete(messages).where(eq(messages.childId, childId));
    await db.delete(labTests).where(eq(labTests.childId, childId));
    await db.delete(documents).where(eq(documents.childId, childId));
    await db.delete(consultationAllowance).where(eq(consultationAllowance.childId, childId));
    await db.delete(payments).where(eq(payments.childId, childId));
    
    // Finally delete the child record
    const result = await db.delete(children).where(eq(children.id, childId));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async requestChildDeletion(childId: number, scheduledFor: Date): Promise<Child | undefined> {
    const [updated] = await db.update(children)
      .set({
        deletionRequestedAt: new Date(),
        deletionScheduledFor: scheduledFor,
        deletionStatus: 'scheduled',
        updatedAt: new Date(),
      })
      .where(eq(children.id, childId))
      .returning();
    return updated || undefined;
  }

  async cancelChildDeletion(childId: number): Promise<Child | undefined> {
    const [updated] = await db.update(children)
      .set({
        deletionRequestedAt: null,
        deletionScheduledFor: null,
        deletionStatus: null,
        updatedAt: new Date(),
      })
      .where(eq(children.id, childId))
      .returning();
    return updated || undefined;
  }

  async deleteChild(childId: number): Promise<boolean> {
    const result = await db.delete(children).where(eq(children.id, childId));
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
