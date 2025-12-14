import { queryClient } from "./queryClient";

const API_BASE = "/api";

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Błąd serwera" }));
    throw new Error(error.message || "Wystąpił błąd");
  }
  return response.json();
}

export const api = {
  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<{ user: User }>(response);
  },

  async logout() {
    const response = await fetch(`${API_BASE}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    queryClient.clear();
    return handleResponse<{ message: string }>(response);
  },

  async getMe() {
    const response = await fetch(`${API_BASE}/auth/me`, {
      credentials: "include",
    });
    return handleResponse<{ user: User }>(response);
  },

  async register(userData: { email: string; password: string; name: string }) {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ user: userData }),
    });
    return handleResponse<{ user: User }>(response);
  },

  async getParentProfile() {
    const response = await fetch(`${API_BASE}/parents/profile`, {
      credentials: "include",
    });
    return handleResponse<{ parent: Parent }>(response);
  },

  async getChildren() {
    const response = await fetch(`${API_BASE}/children`, {
      credentials: "include",
    });
    return handleResponse<{ children: Child[] }>(response);
  },

  async getChild(id: number) {
    const response = await fetch(`${API_BASE}/children/${id}`, {
      credentials: "include",
    });
    return handleResponse<{ child: Child }>(response);
  },

  async createChild(data: { firstName: string; lastName: string; dateOfBirth?: string }) {
    const response = await fetch(`${API_BASE}/children`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ child: Child }>(response);
  },

  async updateChild(childId: number, data: { firstName?: string; lastName?: string; dateOfBirth?: string }) {
    const response = await fetch(`${API_BASE}/children/${childId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ child: Child }>(response);
  },

  async uploadChildAvatar(childId: number, file: File) {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await fetch(`${API_BASE}/children/${childId}/avatar`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    return handleResponse<{ child: Child }>(response);
  },

  async checkChildCanDelete(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/can-delete`, {
      credentials: "include",
    });
    return handleResponse<ChildDeletionInfo>(response);
  },

  async deleteChild(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}`, {
      method: "DELETE",
      credentials: "include",
    });
    return handleResponse<{ success: boolean; message: string }>(response);
  },

  async requestChildDeletion(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/request-deletion`, {
      method: "POST",
      credentials: "include",
    });
    return handleResponse<{ success: boolean; child: Child; message: string }>(response);
  },

  async cancelChildDeletion(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/cancel-deletion`, {
      method: "POST",
      credentials: "include",
    });
    return handleResponse<{ success: boolean; child: Child; message: string }>(response);
  },

  async getDocuments(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/documents`, {
      credentials: "include",
    });
    return handleResponse<{ documents: Document[] }>(response);
  },

  async uploadDocument(formData: FormData) {
    const response = await fetch(`${API_BASE}/documents`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    return handleResponse<{ document: Document }>(response);
  },

  async deleteDocument(id: number) {
    const response = await fetch(`${API_BASE}/documents/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    return handleResponse<{ message: string }>(response);
  },

  async getLabTests(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/lab-tests`, {
      credentials: "include",
    });
    return handleResponse<{ labTests: LabTest[] }>(response);
  },

  async getLabCatalog() {
    const response = await fetch(`${API_BASE}/lab-tests/catalog`, {
      credentials: "include",
    });
    return handleResponse<{ catalog: LabTestCatalog[] }>(response);
  },

  async getCatalogItem(catalogId: number) {
    const response = await fetch(`${API_BASE}/lab-tests/catalog/${catalogId}`, {
      credentials: "include",
    });
    return handleResponse<{ item: LabTestCatalog }>(response);
  },

  async getMessages(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/messages`, {
      credentials: "include",
    });
    return handleResponse<{ messages: Message[] }>(response);
  },

  async sendMessage(data: { childId?: number; recipientId?: number; subject?: string; message: string }) {
    const response = await fetch(`${API_BASE}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ message: Message }>(response);
  },

  async getTimeline(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/timeline`, {
      credentials: "include",
    });
    return handleResponse<{ timeline: Timeline[] }>(response);
  },

  async getConsultations(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/consultations`, {
      credentials: "include",
    });
    return handleResponse<{ consultations: Consultation[] }>(response);
  },

  // Admin APIs
  async getAdminStats() {
    const response = await fetch(`${API_BASE}/admin/stats`, {
      credentials: "include",
    });
    return handleResponse<{ stats: AdminStats }>(response);
  },

  async getAdminUsers() {
    const response = await fetch(`${API_BASE}/admin/users`, {
      credentials: "include",
    });
    return handleResponse<{ data: User[] }>(response);
  },

  async getAdminParents() {
    const response = await fetch(`${API_BASE}/admin/parents`, {
      credentials: "include",
    });
    return handleResponse<{ data: ParentWithUser[] }>(response);
  },

  async getAdminChildren() {
    const response = await fetch(`${API_BASE}/admin/children`, {
      credentials: "include",
    });
    return handleResponse<{ data: Child[] }>(response);
  },

  async getAdminSpecialists() {
    const response = await fetch(`${API_BASE}/admin/specialists`, {
      credentials: "include",
    });
    return handleResponse<{ data: SpecialistWithProfile[] }>(response);
  },

  async getAdminDocuments() {
    const response = await fetch(`${API_BASE}/admin/documents`, {
      credentials: "include",
    });
    return handleResponse<{ data: Document[] }>(response);
  },

  async getAdminChildDocuments(childId: number) {
    const response = await fetch(`${API_BASE}/admin/children/${childId}/documents`, {
      credentials: "include",
    });
    return handleResponse<{ documents: Document[] }>(response);
  },

  getAdminDocumentDownloadUrl(documentId: number) {
    return `${API_BASE}/admin/documents/${documentId}/download`;
  },

  async getAdminLabTests() {
    const response = await fetch(`${API_BASE}/admin/lab-tests`, {
      credentials: "include",
    });
    return handleResponse<{ data: LabTest[] }>(response);
  },

  async getAdminConsultations() {
    const response = await fetch(`${API_BASE}/admin/consultations`, {
      credentials: "include",
    });
    return handleResponse<{ data: Consultation[] }>(response);
  },

  async getAdminAssignments() {
    const response = await fetch(`${API_BASE}/admin/assignments`, {
      credentials: "include",
    });
    return handleResponse<{ data: SpecialistAssignment[] }>(response);
  },

  async createAssignment(data: { childId: number; specialistId: number }) {
    const response = await fetch(`${API_BASE}/admin/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ assignment: SpecialistAssignment }>(response);
  },

  async deleteAssignment(id: number) {
    const response = await fetch(`${API_BASE}/admin/assignments/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    return handleResponse<{ message: string }>(response);
  },

  async getSpecialistChildren() {
    const response = await fetch(`${API_BASE}/specialist/children`, {
      credentials: "include",
    });
    return handleResponse<{ children: Child[] }>(response);
  },

  async getPayments(childId: number) {
    const response = await fetch(`${API_BASE}/children/${childId}/payments`, {
      credentials: "include",
    });
    return handleResponse<{ payments: Payment[] }>(response);
  },

  async createCheckout(data: { childId: number; labTestId?: number; productType?: string; amount?: string }) {
    const response = await fetch(`${API_BASE}/checkout/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ payment: Payment; checkoutUrl: string }>(response);
  },

  async getLabTestSettings() {
    const response = await fetch(`${API_BASE}/admin/lab-tests/settings`, {
      credentials: "include",
    });
    return handleResponse<{ categoryIds: number[]; lastSyncAt: string | null }>(response);
  },

  async updateLabTestSettings(categoryIds: number[]) {
    const response = await fetch(`${API_BASE}/admin/lab-tests/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ categoryIds }),
    });
    return handleResponse<{ message: string; categoryIds: number[] }>(response);
  },

  async syncLabTests(categoryIds: number[]) {
    const response = await fetch(`${API_BASE}/admin/lab-tests/sync`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryIds }),
    });
    return handleResponse<{ message: string; syncedCount: number; deactivatedCount: number }>(response);
  },

  async getWooCategories() {
    const response = await fetch(`${API_BASE}/admin/woocommerce/categories`, {
      credentials: "include",
    });
    return handleResponse<{ categories: WooCategory[] }>(response);
  },

  async getAdminLabTestCatalog() {
    const response = await fetch(`${API_BASE}/admin/lab-tests/catalog`, {
      credentials: "include",
    });
    return handleResponse<{ catalog: LabTestCatalogItem[] }>(response);
  },

  async createAdminUser(data: { email: string; password: string; name: string; role: string }) {
    const response = await fetch(`${API_BASE}/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ user: User }>(response);
  },

  async updateAdminSpecialist(userId: number, data: { name?: string; email?: string; specialty?: string; phone?: string; clinicName?: string; clinicAddress?: string }) {
    const response = await fetch(`${API_BASE}/admin/specialists/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ message: string }>(response);
  },

  async updateAdminChild(childId: number, data: { firstName?: string; lastName?: string; dateOfBirth?: string; diagnosis?: string; stage?: string }) {
    const response = await fetch(`${API_BASE}/admin/children/${childId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ child: Child }>(response);
  },

  async updateAdminParent(parentId: number, data: { name?: string; email?: string; phone?: string; city?: string; portalAccessGranted?: boolean }) {
    const response = await fetch(`${API_BASE}/admin/parents/${parentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return handleResponse<{ parent: Parent }>(response);
  },

  // Public settings (no auth)
  async getPublicSettings() {
    const response = await fetch(`${API_BASE}/settings/public`);
    return handleResponse<{ support_email: string; privacy_policy: string }>(response);
  },

  // Admin support settings
  async getAdminSupportSettings() {
    const response = await fetch(`${API_BASE}/admin/settings/support`, {
      credentials: "include",
    });
    return handleResponse<{ support_email: string; privacy_policy: string }>(response);
  },

  async updateAdminSetting(key: string, value: string) {
    const response = await fetch(`${API_BASE}/admin/settings/${key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ value }),
    });
    return handleResponse<{ setting: { key: string; value: string } }>(response);
  },

  // Contact form
  async submitContactForm(data: { email: string; subject: string; message: string }) {
    const response = await fetch(`${API_BASE}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return handleResponse<{ message: string; contactId: number }>(response);
  },

  // SMTP settings
  async getAdminSmtpSettings() {
    const response = await fetch(`${API_BASE}/admin/settings/smtp`, {
      credentials: "include",
    });
    return handleResponse<SmtpSettings>(response);
  },

  async sendTestEmail(toEmail: string) {
    const response = await fetch(`${API_BASE}/admin/email/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ toEmail }),
    });
    return handleResponse<{ message: string; messageId?: string }>(response);
  },

  async getLogo() {
    const response = await fetch(`${API_BASE}/settings/logo`);
    return handleResponse<{ logo: string | null }>(response);
  },

  async uploadLogo(file: File) {
    const formData = new FormData();
    formData.append('logo', file);
    const response = await fetch(`${API_BASE}/admin/logo`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    return handleResponse<{ logo: string; message: string }>(response);
  },
};

export interface User {
  id: number;
  email: string;
  name: string;
  role: "parent" | "specialist" | "concierge" | "admin";
  avatar?: string | null;
}

export interface Parent {
  id: number;
  userId: number;
  phone?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  postalCode?: string | null;
  country?: string | null;
  portalAccessGranted?: boolean | null;
}

export interface Child {
  id: number;
  parentId: number;
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  diagnosis?: string | null;
  diagnosisDate?: string | null;
  stage?: string | null;
  avatar?: string | null;
  deletionRequestedAt?: string | null;
  deletionScheduledFor?: string | null;
  deletionStatus?: string | null;
}

export interface ChildDeletionInfo {
  canDeleteImmediately: boolean;
  hasHistory: boolean;
  details: {
    documents: number;
    labTests: number;
    messages: number;
    timeline: number;
    consultations: number;
    assignments: number;
  };
  deletionStatus?: string | null;
  deletionScheduledFor?: string | null;
}

export interface Document {
  id: number;
  childId: number;
  uploadedBy: number;
  fileName: string;
  originalName: string;
  fileType?: string | null;
  fileSize?: number | null;
  category?: string | null;
  description?: string | null;
  isReviewed?: boolean | null;
  createdAt: string;
}

export interface LabTest {
  id: number;
  childId: number;
  catalogId?: number | null;
  testName: string;
  testCode?: string | null;
  laboratory?: string | null;
  status?: string | null;
  paymentStatus?: string | null;
  bookingDate?: string | null;
  price?: string | null;
}

export interface LabTestCatalog {
  id: number;
  testName: string;
  testCode?: string | null;
  category?: string | null;
  description?: string | null;
  price?: string | null;
  laboratory?: string | null;
  imageUrl?: string | null;
  turnaroundDays?: number | null;
}

export interface Message {
  id: number;
  childId?: number | null;
  senderId: number;
  recipientId?: number | null;
  subject?: string | null;
  message: string;
  isRead?: boolean | null;
  createdAt: string;
}

export interface Timeline {
  id: number;
  childId: number;
  stage: string;
  details?: string | null;
  updatedBy: number;
  createdAt: string;
}

export interface Consultation {
  id: number;
  childId: number;
  specialistId: number;
  consultationDate: string;
  durationMinutes?: number | null;
  consultationType?: string | null;
  status?: string | null;
  notes?: string | null;
}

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

export interface SpecialistProfile {
  id: number;
  userId: number;
  specialty?: string | null;
  phone?: string | null;
  clinicName?: string | null;
  clinicAddress?: string | null;
}

export interface SpecialistWithProfile {
  user: User;
  profile: SpecialistProfile | null;
}

export interface SpecialistAssignment {
  id: number;
  childId: number;
  specialistId: number;
  assignedAt: string;
  isActive: boolean;
}

export interface Payment {
  id: number;
  wooOrderId?: string | null;
  userId: number;
  childId: number;
  labTestId?: number | null;
  portalProductId?: string | null;
  productType?: string | null;
  amount?: string | null;
  currency?: string | null;
  status?: string | null;
  checkoutUrl?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface WooCategory {
  id: number;
  name: string;
  slug: string;
  parent: number;
  count: number;
}

export interface LabTestCatalogItem {
  id: number;
  wooProductId?: string | null;
  testName: string;
  testCode?: string | null;
  sku?: string | null;
  category?: string | null;
  description?: string | null;
  price?: string | null;
  currency?: string | null;
  laboratory?: string | null;
  turnaroundDays?: number | null;
  imageUrl?: string | null;
  stockStatus?: string | null;
  isActive?: boolean | null;
  lastSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SmtpSettings {
  smtp_host: string;
  smtp_port: string;
  smtp_user: string;
  smtp_password: string;
  smtp_from_email: string;
  smtp_secure: string;
}
