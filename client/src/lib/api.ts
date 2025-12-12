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
