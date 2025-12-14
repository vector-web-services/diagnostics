import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp, boolean, date, time, decimal, bigint, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ==================== USERS TABLE ====================
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(), // 'parent', 'specialist', 'concierge', 'admin'
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// ==================== PARENTS TABLE ====================
export const parents = pgTable("parents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  phone: text("phone"),
  addressLine1: text("address_line_1"),
  addressLine2: text("address_line_2"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country"),
  emergencyContact: text("emergency_contact"),
  emergencyPhone: text("emergency_phone"),
  preferredContactMethod: text("preferred_contact_method").default("email"),
  portalAccessGranted: boolean("portal_access_granted").default(false),
  packagePurchasedDate: timestamp("package_purchased_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertParentSchema = createInsertSchema(parents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertParent = z.infer<typeof insertParentSchema>;
export type Parent = typeof parents.$inferSelect;

// ==================== CHILDREN TABLE ====================
export const children = pgTable("children", {
  id: serial("id").primaryKey(),
  parentId: integer("parent_id").notNull().references(() => parents.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  dateOfBirth: date("date_of_birth"),
  gender: text("gender"),
  diagnosis: text("diagnosis"),
  diagnosisDate: date("diagnosis_date"),
  medicalHistory: text("medical_history"),
  allergies: text("allergies"),
  currentMedications: text("current_medications"),
  notes: text("notes"),
  stage: text("stage").default("Initial"), // Initial, Assessment, Treatment, Maintenance
  avatar: text("avatar"),
  deletionRequestedAt: timestamp("deletion_requested_at"),
  deletionScheduledFor: timestamp("deletion_scheduled_for"),
  deletionStatus: text("deletion_status"), // 'pending', 'scheduled', 'cancelled'
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertChildSchema = createInsertSchema(children).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertChild = z.infer<typeof insertChildSchema>;
export type Child = typeof children.$inferSelect;

// ==================== DOCUMENTS TABLE ====================
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().references(() => children.id),
  uploadedBy: integer("uploaded_by").notNull().references(() => users.id),
  fileName: text("file_name").notNull(), // stored filename with hash
  originalName: text("original_name").notNull(), // original upload name
  filePath: text("file_path"), // full path/key for storage (local path or Azure blob path)
  storageProvider: text("storage_provider").default("local"), // 'local' or 'azure'
  fileType: text("file_type"),
  fileSize: bigint("file_size", { mode: "number" }),
  category: text("category"), // medical_records, lab_results, prescriptions, reports
  description: text("description"),
  isReviewed: boolean("is_reviewed").default(false),
  reviewedBy: integer("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

// ==================== LAB TEST CATALOG TABLE ====================
export const labTestCatalog = pgTable("lab_test_catalog", {
  id: serial("id").primaryKey(),
  wooProductId: text("woo_product_id").unique(),
  testName: text("test_name").notNull(),
  testCode: text("test_code"),
  sku: text("sku"),
  category: text("category"),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }),
  currency: text("currency").default("PLN"),
  laboratory: text("laboratory"),
  turnaroundDays: integer("turnaround_days"),
  imageUrl: text("image_url"),
  stockStatus: text("stock_status"),
  isActive: boolean("is_active").default(true),
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertLabTestCatalogSchema = createInsertSchema(labTestCatalog).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertLabTestCatalog = z.infer<typeof insertLabTestCatalogSchema>;
export type LabTestCatalog = typeof labTestCatalog.$inferSelect;

// ==================== APP SETTINGS TABLE ====================
export const appSettings = pgTable("app_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value"),
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAppSettingSchema = createInsertSchema(appSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAppSetting = z.infer<typeof insertAppSettingSchema>;
export type AppSetting = typeof appSettings.$inferSelect;

// ==================== LAB TESTS TABLE ====================
export const labTests = pgTable("lab_tests", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().references(() => children.id),
  catalogId: integer("catalog_id").references(() => labTestCatalog.id),
  testName: text("test_name").notNull(),
  testCode: text("test_code"),
  laboratory: text("laboratory"),
  orderedBy: integer("ordered_by").notNull().references(() => users.id),
  orderedAt: timestamp("ordered_at").defaultNow().notNull(),
  bookingDate: date("booking_date"),
  bookingTime: time("booking_time"),
  status: text("status").default("Pending"), // Pending, Booked, Completed, Cancelled
  paymentStatus: text("payment_status").default("Pending"), // Pending, Paid
  resultsFileId: integer("results_file_id").references(() => documents.id),
  notes: text("notes"),
  price: decimal("price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertLabTestSchema = createInsertSchema(labTests).omit({
  id: true,
  orderedAt: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertLabTest = z.infer<typeof insertLabTestSchema>;
export type LabTest = typeof labTests.$inferSelect;

// ==================== CONSULTATIONS TABLE ====================
export const consultations = pgTable("consultations", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().references(() => children.id),
  specialistId: integer("specialist_id").notNull().references(() => users.id),
  scheduledBy: integer("scheduled_by").notNull().references(() => users.id),
  consultationDate: timestamp("consultation_date").notNull(),
  durationMinutes: integer("duration_minutes").default(60),
  consultationType: text("consultation_type"), // initial, follow_up, results_review
  status: text("status").default("scheduled"), // scheduled, completed, cancelled
  meetingLink: text("meeting_link"),
  notes: text("notes"),
  summary: text("summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertConsultationSchema = createInsertSchema(consultations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertConsultation = z.infer<typeof insertConsultationSchema>;
export type Consultation = typeof consultations.$inferSelect;

// ==================== TIMELINE TABLE ====================
export const timeline = pgTable("timeline", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().references(() => children.id),
  stage: text("stage").notNull(), // event type identifier
  details: text("details"), // event description/content
  updatedBy: integer("updated_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTimelineSchema = createInsertSchema(timeline).omit({
  id: true,
  createdAt: true,
});
export type InsertTimeline = z.infer<typeof insertTimelineSchema>;
export type Timeline = typeof timeline.$inferSelect;

// ==================== SPECIALIST ASSIGNMENTS TABLE ====================
export const specialistAssignments = pgTable("specialist_assignments", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().references(() => children.id),
  specialistId: integer("specialist_id").notNull().references(() => users.id),
  assignedBy: integer("assigned_by").notNull().references(() => users.id),
  role: text("role").default("primary"),
  isActive: boolean("is_active").default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueAssignment: uniqueIndex("unique_child_specialist").on(table.childId, table.specialistId),
}));

export const insertSpecialistAssignmentSchema = createInsertSchema(specialistAssignments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertSpecialistAssignment = z.infer<typeof insertSpecialistAssignmentSchema>;
export type SpecialistAssignment = typeof specialistAssignments.$inferSelect;

// ==================== DOCUMENT NOTES TABLE ====================
export const documentNotes = pgTable("document_notes", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull().references(() => documents.id),
  specialistId: integer("specialist_id").notNull().references(() => users.id),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDocumentNoteSchema = createInsertSchema(documentNotes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertDocumentNote = z.infer<typeof insertDocumentNoteSchema>;
export type DocumentNote = typeof documentNotes.$inferSelect;

// ==================== MESSAGES TABLE ====================
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").references(() => children.id),
  senderId: integer("sender_id").notNull().references(() => users.id),
  recipientId: integer("recipient_id").references(() => users.id),
  subject: text("subject"),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  readAt: timestamp("read_at"),
  parentMessageId: integer("parent_message_id"),
  editedAt: timestamp("edited_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// ==================== CONSULTATION ALLOWANCE TABLE ====================
export const consultationAllowance = pgTable("consultation_allowance", {
  id: serial("id").primaryKey(),
  childId: integer("child_id").notNull().unique().references(() => children.id),
  totalGranted: integer("total_granted").default(0),
  totalUsed: integer("total_used").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertConsultationAllowanceSchema = createInsertSchema(consultationAllowance).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertConsultationAllowance = z.infer<typeof insertConsultationAllowanceSchema>;
export type ConsultationAllowance = typeof consultationAllowance.$inferSelect;

// ==================== SPECIALISTS TABLE ====================
export const specialists = pgTable("specialists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique().references(() => users.id),
  specialty: text("specialty"),
  phone: text("phone"),
  clinicName: text("clinic_name"),
  clinicAddress: text("clinic_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSpecialistSchema = createInsertSchema(specialists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertSpecialist = z.infer<typeof insertSpecialistSchema>;
export type Specialist = typeof specialists.$inferSelect;

// ==================== PAYMENTS TABLE ====================
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  wooOrderId: text("woo_order_id").unique(),
  userId: integer("user_id").notNull().references(() => users.id),
  childId: integer("child_id").notNull().references(() => children.id),
  labTestId: integer("lab_test_id").references(() => labTests.id),
  portalProductId: text("portal_product_id"),
  productType: text("product_type"),
  amount: decimal("amount", { precision: 10, scale: 2 }),
  currency: text("currency").default("PLN"),
  status: text("status").default("pending"),
  checkoutUrl: text("checkout_url"),
  returnUrlSuccess: text("return_url_success"),
  returnUrlCancel: text("return_url_cancel"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;
