import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { api, type User, type Child, type Document, type AdminStats, type ParentWithUser, type SpecialistAssignment, type WooCategory, type LabTestCatalogItem, type SpecialistWithProfile, type SmtpSettings } from '@/lib/api';
import { 
  Users, 
  FileText, 
  FlaskConical, 
  Activity,
  UserPlus,
  Baby,
  Loader2,
  Trash2,
  UserCheck,
  Settings,
  RefreshCw,
  Save,
  Download,
  Pencil
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import BaseLayout from '@/layouts/BaseLayout';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { toast } from "sonner";

const chartData = [
  { name: "Sty", total: 12 },
  { name: "Lut", total: 18 },
  { name: "Mar", total: 24 },
  { name: "Kwi", total: 32 },
  { name: "Maj", total: 45 },
  { name: "Cze", total: 56 },
];

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
      <p>{message}</p>
    </div>
  );
}

export default function AdminOverview() {
  const queryClient = useQueryClient();
  const [location, setLocation] = useLocation();
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [syncResult, setSyncResult] = useState<{ syncedCount: number; deactivatedCount: number } | null>(null);
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<string>('');

  // Edit Specialist Dialog State
  const [editSpecialistDialogOpen, setEditSpecialistDialogOpen] = useState(false);
  const [editingSpecialist, setEditingSpecialist] = useState<SpecialistWithProfile | null>(null);
  const [editSpecialistName, setEditSpecialistName] = useState('');
  const [editSpecialistEmail, setEditSpecialistEmail] = useState('');
  const [editSpecialistSpecialty, setEditSpecialistSpecialty] = useState('');
  const [editSpecialistPhone, setEditSpecialistPhone] = useState('');
  const [editSpecialistClinicName, setEditSpecialistClinicName] = useState('');
  const [editSpecialistClinicAddress, setEditSpecialistClinicAddress] = useState('');

  // Edit Child Dialog State
  const [editChildDialogOpen, setEditChildDialogOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<Child | null>(null);
  const [editChildFirstName, setEditChildFirstName] = useState('');
  const [editChildLastName, setEditChildLastName] = useState('');
  const [editChildDateOfBirth, setEditChildDateOfBirth] = useState('');
  const [editChildDiagnosis, setEditChildDiagnosis] = useState('');
  const [editChildStage, setEditChildStage] = useState('');

  // Edit Parent Dialog State
  const [editParentDialogOpen, setEditParentDialogOpen] = useState(false);
  const [editingParent, setEditingParent] = useState<ParentWithUser | null>(null);
  const [editParentName, setEditParentName] = useState('');
  const [editParentEmail, setEditParentEmail] = useState('');
  const [editParentPhone, setEditParentPhone] = useState('');
  const [editParentCity, setEditParentCity] = useState('');
  const [editParentPortalAccess, setEditParentPortalAccess] = useState(false);

  // Child Documents Dialog State
  const [childDocsDialogOpen, setChildDocsDialogOpen] = useState(false);
  const [selectedChildForDocs, setSelectedChildForDocs] = useState<Child | null>(null);

  // Support Settings State
  const [supportEmail, setSupportEmail] = useState('');
  const [privacyPolicy, setPrivacyPolicy] = useState('');

  // SMTP Settings State
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpFromEmail, setSmtpFromEmail] = useState('');
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [testEmailDialogOpen, setTestEmailDialogOpen] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // Map URL paths to tab values
  const getTabFromPath = () => {
    if (location.includes('/admin/users')) return 'parents';
    if (location.includes('/admin/catalog')) return 'catalog';
    if (location.includes('/admin/settings')) return 'settings';
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState(getTabFromPath());

  // Sync tab with URL changes (when sidebar is clicked)
  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    // Update URL when tab changes
    if (value === 'overview') setLocation('/admin');
    else if (value === 'parents' || value === 'children' || value === 'specialists' || value === 'assignments' || value === 'documents') setLocation('/admin/users');
    else if (value === 'catalog') setLocation('/admin/catalog');
    else if (value === 'settings') setLocation('/admin/settings');
  };

  const convertToCSV = (data: Record<string, unknown>[], headers: { key: string; label: string }[]): string => {
    const headerRow = headers.map(h => `"${h.label}"`).join(',');
    const rows = data.map(item => 
      headers.map(h => {
        const value = item[h.key];
        const stringValue = value === null || value === undefined ? '' : String(value);
        return `"${stringValue.replace(/"/g, '""')}"`;
      }).join(',')
    );
    return [headerRow, ...rows].join('\n');
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportParents = () => {
    const headers = [
      { key: 'name', label: 'Imię i Nazwisko' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Telefon' },
      { key: 'city', label: 'Miasto' },
      { key: 'portalAccess', label: 'Dostęp do Portalu' },
    ];
    const data = parents.map((item: ParentWithUser) => ({
      name: item.user.name,
      email: item.user.email,
      phone: item.parent.phone || '-',
      city: item.parent.city || '-',
      portalAccess: item.parent.portalAccessGranted ? 'Aktywny' : 'Nieaktywny',
    }));
    const csv = convertToCSV(data, headers);
    downloadCSV(csv, 'rodzice.csv');
  };

  const exportChildren = () => {
    const headers = [
      { key: 'firstName', label: 'Imię' },
      { key: 'lastName', label: 'Nazwisko' },
      { key: 'dateOfBirth', label: 'Data Urodzenia' },
      { key: 'diagnosis', label: 'Diagnoza' },
      { key: 'stage', label: 'Etap' },
    ];
    const stageLabels: Record<string, string> = {
      'Initial': 'Początkowy',
      'Assessment': 'Ocena',
      'Treatment': 'Leczenie',
      'Follow-up': 'Kontrola',
    };
    const data = children.map((child: Child) => ({
      firstName: child.firstName,
      lastName: child.lastName,
      dateOfBirth: child.dateOfBirth || '-',
      diagnosis: child.diagnosis || '-',
      stage: child.stage ? (stageLabels[child.stage] || child.stage) : '-',
    }));
    const csv = convertToCSV(data, headers);
    downloadCSV(csv, 'dzieci.csv');
  };

  const exportSpecialists = () => {
    const headers = [
      { key: 'name', label: 'Imię i Nazwisko' },
      { key: 'email', label: 'Email' },
      { key: 'specialty', label: 'Specjalność' },
      { key: 'phone', label: 'Telefon' },
      { key: 'clinic', label: 'Klinika' },
    ];
    const data = specialists.map((item: SpecialistWithProfile) => ({
      name: item.user.name,
      email: item.user.email,
      specialty: item.profile?.specialty || '-',
      phone: item.profile?.phone || '-',
      clinic: item.profile?.clinicName || '-',
    }));
    const csv = convertToCSV(data, headers);
    downloadCSV(csv, 'specjalisci.csv');
  };

  const exportDocuments = () => {
    const headers = [
      { key: 'id', label: 'ID' },
      { key: 'fileName', label: 'Nazwa Pliku' },
      { key: 'category', label: 'Kategoria' },
      { key: 'createdAt', label: 'Data Utworzenia' },
    ];
    const data = documents.map((doc: Document) => ({
      id: doc.id,
      fileName: doc.originalName || doc.fileName,
      category: doc.category || '-',
      createdAt: doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('pl-PL') : '-',
    }));
    const csv = convertToCSV(data, headers);
    downloadCSV(csv, 'dokumenty.csv');
  };

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['adminStats'],
    queryFn: api.getAdminStats,
  });

  const { data: parentsData, isLoading: parentsLoading } = useQuery({
    queryKey: ['adminParents'],
    queryFn: api.getAdminParents,
  });

  const { data: childrenData, isLoading: childrenLoading } = useQuery({
    queryKey: ['adminChildren'],
    queryFn: api.getAdminChildren,
  });

  const { data: specialistsData, isLoading: specialistsLoading } = useQuery({
    queryKey: ['adminSpecialists'],
    queryFn: api.getAdminSpecialists,
  });

  const { data: documentsData, isLoading: documentsLoading } = useQuery({
    queryKey: ['adminDocuments'],
    queryFn: api.getAdminDocuments,
  });

  const { data: childDocsData, isLoading: childDocsLoading } = useQuery({
    queryKey: ['adminChildDocuments', selectedChildForDocs?.id],
    queryFn: () => selectedChildForDocs ? api.getAdminChildDocuments(selectedChildForDocs.id) : Promise.resolve({ documents: [] }),
    enabled: !!selectedChildForDocs && childDocsDialogOpen,
  });

  const { data: assignmentsData, isLoading: assignmentsLoading } = useQuery({
    queryKey: ['adminAssignments'],
    queryFn: api.getAdminAssignments,
  });

  const { data: labTestSettingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ['labTestSettings'],
    queryFn: api.getLabTestSettings,
  });

  const { data: wooCategoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['wooCategories'],
    queryFn: api.getWooCategories,
  });

  const { data: catalogData, isLoading: catalogLoading } = useQuery({
    queryKey: ['adminLabTestCatalog'],
    queryFn: api.getAdminLabTestCatalog,
  });

  const { data: supportSettingsData, isLoading: supportSettingsLoading } = useQuery({
    queryKey: ['adminSupportSettings'],
    queryFn: api.getAdminSupportSettings,
  });

  const { data: smtpSettingsData, isLoading: smtpSettingsLoading } = useQuery({
    queryKey: ['adminSmtpSettings'],
    queryFn: api.getAdminSmtpSettings,
  });

  const { data: logoData } = useQuery({
    queryKey: ['appLogo'],
    queryFn: api.getLogo,
  });

  const logoUrl = logoData?.logo;

  const updateSettingsMutation = useMutation({
    mutationFn: (categoryIds: number[]) => api.updateLabTestSettings(categoryIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['labTestSettings'] });
    },
  });

  const syncLabTestsMutation = useMutation({
    mutationFn: (categoryIds: number[]) => api.syncLabTests(categoryIds),
    onSuccess: (data) => {
      setSyncResult({ syncedCount: data.syncedCount, deactivatedCount: data.deactivatedCount });
      queryClient.invalidateQueries({ queryKey: ['labTestSettings'] });
      queryClient.invalidateQueries({ queryKey: ['adminLabTestCatalog'] });
    },
  });

  const createAssignmentMutation = useMutation({
    mutationFn: (data: { childId: number; specialistId: number }) => api.createAssignment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAssignments'] });
      setAssignmentDialogOpen(false);
      setSelectedChildId('');
      setSelectedSpecialistId('');
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: (id: number) => api.deleteAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAssignments'] });
    },
  });

  const createAdminUserMutation = useMutation({
    mutationFn: (data: { email: string; password: string; name: string; role: string }) => api.createAdminUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminParents'] });
      queryClient.invalidateQueries({ queryKey: ['adminSpecialists'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setAddUserDialogOpen(false);
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserName('');
      setNewUserRole('');
    },
  });

  const updateSpecialistMutation = useMutation({
    mutationFn: (data: { userId: number; name?: string; email?: string; specialty?: string; phone?: string; clinicName?: string; clinicAddress?: string }) => 
      api.updateAdminSpecialist(data.userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminSpecialists'] });
      setEditSpecialistDialogOpen(false);
      setEditingSpecialist(null);
    },
  });

  const updateChildMutation = useMutation({
    mutationFn: (data: { childId: number; firstName?: string; lastName?: string; dateOfBirth?: string; diagnosis?: string; stage?: string }) => 
      api.updateAdminChild(data.childId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminChildren'] });
      setEditChildDialogOpen(false);
      setEditingChild(null);
    },
  });

  const updateParentMutation = useMutation({
    mutationFn: (data: { parentId: number; name?: string; email?: string; phone?: string; city?: string; portalAccessGranted?: boolean }) => 
      api.updateAdminParent(data.parentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminParents'] });
      setEditParentDialogOpen(false);
      setEditingParent(null);
    },
  });

  const updateAdminSettingMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) => api.updateAdminSetting(key, value),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['adminSupportSettings'] });
      queryClient.invalidateQueries({ queryKey: ['adminSmtpSettings'] });
      const labels: Record<string, string> = {
        'support_email': 'Email kontaktowy',
        'privacy_policy': 'Polityka prywatności',
        'smtp_host': 'Host SMTP',
        'smtp_port': 'Port SMTP',
        'smtp_user': 'Użytkownik SMTP',
        'smtp_password': 'Hasło SMTP',
        'smtp_from_email': 'Email nadawcy',
        'smtp_secure': 'Bezpieczne połączenie',
      };
      const label = labels[variables.key] || variables.key;
      toast.success(`${label} został zapisany pomyślnie`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Wystąpił błąd podczas zapisywania");
    },
  });

  const sendTestEmailMutation = useMutation({
    mutationFn: (toEmail: string) => api.sendTestEmail(toEmail),
    onSuccess: () => {
      toast.success("Email testowy został wysłany pomyślnie");
      setTestEmailDialogOpen(false);
      setTestEmailAddress('');
    },
    onError: (error: Error) => {
      toast.error(error.message || "Błąd podczas wysyłania emaila testowego");
    },
  });

  const uploadLogoMutation = useMutation({
    mutationFn: (file: File) => api.uploadLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appLogo'] });
      setLogoFile(null);
      toast.success("Logo zostało zaktualizowane");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Błąd podczas przesyłania logo");
    },
  });

  const handleLogoUpload = () => {
    if (logoFile) {
      uploadLogoMutation.mutate(logoFile);
    }
  };

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const canSaveSupportEmail = supportEmail.trim() && isValidEmail(supportEmail);
  const canSavePrivacyPolicy = privacyPolicy.trim() && isValidUrl(privacyPolicy);

  const stats = statsData?.stats;
  const parents = parentsData?.data || [];
  const children = childrenData?.data || [];
  const specialists = specialistsData?.data || [];
  const documents = documentsData?.data || [];
  const assignments = assignmentsData?.data || [];
  const wooCategories = wooCategoriesData?.categories || [];
  const catalogTests = catalogData?.catalog || [];
  const labTestSettings = labTestSettingsData || { categoryIds: [], lastSyncAt: null };

  const childrenMap = useMemo(() => {
    const map = new Map<number, Child>();
    children.forEach((child: Child) => map.set(child.id, child));
    return map;
  }, [children]);

  const specialistsMap = useMemo(() => {
    const map = new Map<number, SpecialistWithProfile>();
    specialists.forEach((item: SpecialistWithProfile) => map.set(item.user.id, item));
    return map;
  }, [specialists]);

  const filteredCatalogTests = catalogTests.filter((test: LabTestCatalogItem) => {
    if (catalogFilter === 'all') return true;
    if (catalogFilter === 'active') return test.isActive === true;
    if (catalogFilter === 'inactive') return test.isActive === false;
    return true;
  });

  const handleCategoryToggle = (categoryId: number) => {
    setSelectedCategoryIds(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate(selectedCategoryIds);
  };

  const handleSync = () => {
    setSyncResult(null);
    syncLabTestsMutation.mutate(selectedCategoryIds);
  };

  useEffect(() => {
    if (labTestSettingsData?.categoryIds) {
      const numericIds = labTestSettingsData.categoryIds.map((id: number | string) => 
        typeof id === 'string' ? parseInt(id, 10) : id
      );
      setSelectedCategoryIds(numericIds);
    }
  }, [labTestSettingsData]);

  useEffect(() => {
    if (supportSettingsData) {
      setSupportEmail(supportSettingsData.support_email || '');
      setPrivacyPolicy(supportSettingsData.privacy_policy || '');
    }
  }, [supportSettingsData]);

  useEffect(() => {
    if (smtpSettingsData) {
      setSmtpHost(smtpSettingsData.smtp_host || '');
      setSmtpPort(smtpSettingsData.smtp_port || '587');
      setSmtpUser(smtpSettingsData.smtp_user || '');
      setSmtpPassword(smtpSettingsData.smtp_password || '');
      setSmtpFromEmail(smtpSettingsData.smtp_from_email || '');
      setSmtpSecure(smtpSettingsData.smtp_secure === 'true');
    }
  }, [smtpSettingsData]);

  const handleCreateAssignment = () => {
    if (selectedChildId && selectedSpecialistId) {
      createAssignmentMutation.mutate({
        childId: parseInt(selectedChildId),
        specialistId: parseInt(selectedSpecialistId),
      });
    }
  };

  const handleEditSpecialist = (item: SpecialistWithProfile) => {
    setEditingSpecialist(item);
    setEditSpecialistName(item.user.name);
    setEditSpecialistEmail(item.user.email);
    setEditSpecialistSpecialty(item.profile?.specialty || '');
    setEditSpecialistPhone(item.profile?.phone || '');
    setEditSpecialistClinicName(item.profile?.clinicName || '');
    setEditSpecialistClinicAddress(item.profile?.clinicAddress || '');
    setEditSpecialistDialogOpen(true);
  };

  const handleSaveSpecialist = () => {
    if (!editingSpecialist) return;
    
    // Required field validation
    if (!editSpecialistName.trim() || !editSpecialistEmail.trim()) {
      return;
    }
    
    // Only send fields with actual values
    const data: Record<string, unknown> = { userId: editingSpecialist.user.id };
    if (editSpecialistName.trim()) data.name = editSpecialistName.trim();
    if (editSpecialistEmail.trim()) data.email = editSpecialistEmail.trim();
    if (editSpecialistSpecialty.trim()) data.specialty = editSpecialistSpecialty.trim();
    if (editSpecialistPhone.trim()) data.phone = editSpecialistPhone.trim();
    if (editSpecialistClinicName.trim()) data.clinicName = editSpecialistClinicName.trim();
    if (editSpecialistClinicAddress.trim()) data.clinicAddress = editSpecialistClinicAddress.trim();
    
    updateSpecialistMutation.mutate(data as { userId: number; name?: string; email?: string; specialty?: string; phone?: string; clinicName?: string; clinicAddress?: string });
  };

  const handleEditChild = (child: Child) => {
    setEditingChild(child);
    setEditChildFirstName(child.firstName);
    setEditChildLastName(child.lastName);
    setEditChildDateOfBirth(child.dateOfBirth || '');
    setEditChildDiagnosis(child.diagnosis || '');
    setEditChildStage(child.stage || '');
    setEditChildDialogOpen(true);
  };

  const handleSaveChild = () => {
    if (!editingChild) return;
    
    // Required field validation
    if (!editChildFirstName.trim() || !editChildLastName.trim()) {
      return;
    }
    
    // Only send fields with actual values
    const data: Record<string, unknown> = { childId: editingChild.id };
    if (editChildFirstName.trim()) data.firstName = editChildFirstName.trim();
    if (editChildLastName.trim()) data.lastName = editChildLastName.trim();
    if (editChildDateOfBirth.trim()) data.dateOfBirth = editChildDateOfBirth.trim();
    if (editChildDiagnosis.trim()) data.diagnosis = editChildDiagnosis.trim();
    if (editChildStage.trim()) data.stage = editChildStage.trim();
    
    updateChildMutation.mutate(data as { childId: number; firstName?: string; lastName?: string; dateOfBirth?: string; diagnosis?: string; stage?: string });
  };

  const handleEditParent = (item: ParentWithUser) => {
    setEditingParent(item);
    setEditParentName(item.user.name);
    setEditParentEmail(item.user.email);
    setEditParentPhone(item.parent.phone || '');
    setEditParentCity(item.parent.city || '');
    setEditParentPortalAccess(item.parent.portalAccessGranted || false);
    setEditParentDialogOpen(true);
  };

  const handleSaveParent = () => {
    if (!editingParent) return;
    
    // Required field validation
    if (!editParentName.trim() || !editParentEmail.trim()) {
      return;
    }
    
    // Only send fields with actual values
    const data: Record<string, unknown> = { parentId: editingParent.parent.id };
    if (editParentName.trim()) data.name = editParentName.trim();
    if (editParentEmail.trim()) data.email = editParentEmail.trim();
    if (editParentPhone.trim()) data.phone = editParentPhone.trim();
    if (editParentCity.trim()) data.city = editParentCity.trim();
    data.portalAccessGranted = editParentPortalAccess;
    
    updateParentMutation.mutate(data as { parentId: number; name?: string; email?: string; phone?: string; city?: string; portalAccessGranted?: boolean });
  };

  const handleViewChildDocs = (child: Child) => {
    setSelectedChildForDocs(child);
    setChildDocsDialogOpen(true);
  };

  const childDocuments = childDocsData?.documents || [];

  return (
    <BaseLayout currentRole="admin">
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">Panel Administratora</h1>
            <p className="text-muted-foreground mt-1">Zarządzanie platformą diagnostyczną</p>
          </div>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2" data-testid="button-export-reports">
                  <Download className="h-4 w-4" /> Eksportuj Raporty
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Wybierz dane do eksportu</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={exportParents} data-testid="menu-item-export-parents">
                  <Users className="h-4 w-4 mr-2" /> Rodzice
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportChildren} data-testid="menu-item-export-children">
                  <Baby className="h-4 w-4 mr-2" /> Dzieci
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportSpecialists} data-testid="menu-item-export-specialists">
                  <UserCheck className="h-4 w-4 mr-2" /> Specjaliści
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportDocuments} data-testid="menu-item-export-documents">
                  <FileText className="h-4 w-4 mr-2" /> Dokumenty
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2" data-testid="button-add-user">
                  <UserPlus className="h-4 w-4" /> Dodaj Użytkownika
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Dodaj Nowego Użytkownika</DialogTitle>
                  <DialogDescription>
                    Wypełnij formularz, aby utworzyć nowego użytkownika w systemie.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="newUserName">Imię i Nazwisko</Label>
                    <Input
                      id="newUserName"
                      data-testid="input-new-user-name"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Jan Kowalski"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="newUserEmail">Email</Label>
                    <Input
                      id="newUserEmail"
                      type="email"
                      data-testid="input-new-user-email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="jan@example.com"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="newUserPassword">Hasło</Label>
                    <Input
                      id="newUserPassword"
                      type="password"
                      data-testid="input-new-user-password"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="newUserRole">Rola</Label>
                    <Select value={newUserRole} onValueChange={setNewUserRole}>
                      <SelectTrigger id="newUserRole" data-testid="select-new-user-role">
                        <SelectValue placeholder="Wybierz rolę" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="parent">Rodzic</SelectItem>
                        <SelectItem value="specialist">Specjalista</SelectItem>
                        <SelectItem value="concierge">Concierge</SelectItem>
                        <SelectItem value="admin">Administrator</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setAddUserDialogOpen(false)}
                    data-testid="button-cancel-add-user"
                  >
                    Anuluj
                  </Button>
                  <Button
                    onClick={() => {
                      if (newUserEmail && newUserPassword && newUserName && newUserRole) {
                        createAdminUserMutation.mutate({
                          email: newUserEmail,
                          password: newUserPassword,
                          name: newUserName,
                          role: newUserRole,
                        });
                      }
                    }}
                    disabled={!newUserEmail || !newUserPassword || !newUserName || !newUserRole || createAdminUserMutation.isPending}
                    data-testid="button-confirm-add-user"
                  >
                    {createAdminUserMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Tworzenie...
                      </>
                    ) : (
                      'Dodaj Użytkownika'
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-8" data-testid="tabs-admin">
            <TabsTrigger value="overview" data-testid="tab-overview">Przegląd</TabsTrigger>
            <TabsTrigger value="parents" data-testid="tab-parents">Rodzice</TabsTrigger>
            <TabsTrigger value="children" data-testid="tab-children">Dzieci</TabsTrigger>
            <TabsTrigger value="specialists" data-testid="tab-specialists">Specjaliści</TabsTrigger>
            <TabsTrigger value="assignments" data-testid="tab-assignments">Przypisania</TabsTrigger>
            <TabsTrigger value="documents" data-testid="tab-documents">Dokumenty</TabsTrigger>
            <TabsTrigger value="catalog" data-testid="tab-catalog">Katalog</TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">Ustawienia</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <Card data-testid="card-total-parents">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Rodzice</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="text-2xl font-bold" data-testid="stat-total-parents">{stats?.totalParents ?? 0}</div>
                  )}
                </CardContent>
              </Card>
              <Card data-testid="card-total-children">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Dzieci</CardTitle>
                  <Baby className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="text-2xl font-bold" data-testid="stat-total-children">{stats?.totalChildren ?? 0}</div>
                  )}
                </CardContent>
              </Card>
              <Card data-testid="card-total-specialists">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Specjaliści</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="text-2xl font-bold" data-testid="stat-total-specialists">{stats?.totalSpecialists ?? 0}</div>
                  )}
                </CardContent>
              </Card>
              <Card data-testid="card-total-documents">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Dokumenty</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="text-2xl font-bold" data-testid="stat-total-documents">{stats?.totalDocuments ?? 0}</div>
                  )}
                </CardContent>
              </Card>
              <Card data-testid="card-pending-documents">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Oczekujące</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="text-2xl font-bold" data-testid="stat-pending-documents">{stats?.pendingDocuments ?? 0}</div>
                  )}
                </CardContent>
              </Card>
              <Card data-testid="card-total-lab-tests">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Badania Lab.</CardTitle>
                  <FlaskConical className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="text-2xl font-bold" data-testid="stat-total-lab-tests">{stats?.totalLabTests ?? 0}</div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-7 gap-8">
              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle>Wzrost Liczby Użytkowników</CardTitle>
                  <CardDescription>Nowe rejestracje rodziców w czasie (dane przykładowe)</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis 
                          dataKey="name" 
                          stroke="#888888" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false} 
                        />
                        <YAxis 
                          stroke="#888888" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false} 
                          tickFormatter={(value) => `${value}`} 
                        />
                        <Tooltip 
                          cursor={{ fill: 'transparent' }}
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Bar 
                          dataKey="total" 
                          fill="currentColor" 
                          radius={[4, 4, 0, 0]} 
                          className="fill-primary" 
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle>Ostatnia Aktywność</CardTitle>
                  <CardDescription>Ostatnie zdarzenia systemowe (dane przykładowe)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="flex items-center">
                        <div className="space-y-1">
                          <p className="text-sm font-medium leading-none">
                            Nowy dokument przesłany
                          </p>
                          <p className="text-sm text-muted-foreground">
                            przez Rodzica • {i} godz. temu
                          </p>
                        </div>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground text-center pt-2">
                      To są dane przykładowe
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="parents">
            <Card>
              <CardHeader>
                <CardTitle>Lista Rodziców</CardTitle>
                <CardDescription>Wszyscy zarejestrowani rodzice w systemie</CardDescription>
              </CardHeader>
              <CardContent>
                {parentsLoading ? (
                  <LoadingSpinner />
                ) : parents.length === 0 ? (
                  <EmptyState message="Brak zarejestrowanych rodziców" />
                ) : (
                  <Table data-testid="table-parents">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Imię i Nazwisko</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Telefon</TableHead>
                        <TableHead>Miasto</TableHead>
                        <TableHead>Dostęp do Portalu</TableHead>
                        <TableHead>Akcje</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parents.map((item: ParentWithUser) => (
                        <TableRow key={item.parent.id} data-testid={`row-parent-${item.parent.id}`}>
                          <TableCell className="font-medium">{item.user.name}</TableCell>
                          <TableCell>{item.user.email}</TableCell>
                          <TableCell>{item.parent.phone || '-'}</TableCell>
                          <TableCell>{item.parent.city || '-'}</TableCell>
                          <TableCell>
                            <Badge variant={item.parent.portalAccessGranted ? 'default' : 'secondary'}>
                              {item.parent.portalAccessGranted ? 'Aktywny' : 'Nieaktywny'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditParent(item)}
                              data-testid={`button-edit-parent-${item.parent.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="children">
            <Card>
              <CardHeader>
                <CardTitle>Lista Dzieci</CardTitle>
                <CardDescription>Wszyscy zarejestrowani pacjenci w systemie</CardDescription>
              </CardHeader>
              <CardContent>
                {childrenLoading ? (
                  <LoadingSpinner />
                ) : children.length === 0 ? (
                  <EmptyState message="Brak zarejestrowanych dzieci" />
                ) : (
                  <Table data-testid="table-children">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Imię i Nazwisko</TableHead>
                        <TableHead>Data Urodzenia</TableHead>
                        <TableHead>Diagnoza</TableHead>
                        <TableHead>Etap</TableHead>
                        <TableHead>Akcje</TableHead>
                        <TableHead>Dokumenty</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {children.map((child: Child) => (
                        <TableRow key={child.id} data-testid={`row-child-${child.id}`}>
                          <TableCell className="font-medium">{child.firstName} {child.lastName}</TableCell>
                          <TableCell>{child.dateOfBirth || '-'}</TableCell>
                          <TableCell>{child.diagnosis || '-'}</TableCell>
                          <TableCell>
                            {child.stage ? (
                              <Badge variant="outline">
                                {child.stage === 'Initial' ? 'Początkowy' :
                                 child.stage === 'Assessment' ? 'Ocena' :
                                 child.stage === 'Treatment' ? 'Leczenie' :
                                 child.stage === 'Follow-up' ? 'Kontrola' :
                                 child.stage}
                              </Badge>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditChild(child)}
                              data-testid={`button-edit-child-${child.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleViewChildDocs(child)}
                              data-testid={`button-view-docs-${child.id}`}
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="specialists">
            <Card>
              <CardHeader>
                <CardTitle>Lista Specjalistów</CardTitle>
                <CardDescription>Wszyscy specjaliści w systemie</CardDescription>
              </CardHeader>
              <CardContent>
                {specialistsLoading ? (
                  <LoadingSpinner />
                ) : specialists.length === 0 ? (
                  <EmptyState message="Brak zarejestrowanych specjalistów" />
                ) : (
                  <Table data-testid="table-specialists">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Imię i Nazwisko</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Specjalność</TableHead>
                        <TableHead>Telefon</TableHead>
                        <TableHead>Klinika</TableHead>
                        <TableHead>Adres</TableHead>
                        <TableHead>Akcje</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {specialists.map((item: SpecialistWithProfile) => (
                        <TableRow key={item.user.id} data-testid={`row-specialist-${item.user.id}`}>
                          <TableCell className="font-medium">{item.user.name}</TableCell>
                          <TableCell>{item.user.email}</TableCell>
                          <TableCell>{item.profile?.specialty || '-'}</TableCell>
                          <TableCell>{item.profile?.phone || '-'}</TableCell>
                          <TableCell>{item.profile?.clinicName || '-'}</TableCell>
                          <TableCell>{item.profile?.clinicAddress || '-'}</TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditSpecialist(item)}
                              data-testid={`button-edit-specialist-${item.user.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Przypisania Specjalistów</CardTitle>
                  <CardDescription>Zarządzaj przypisaniami specjalistów do dzieci</CardDescription>
                </div>
                <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-new-assignment">
                      <UserPlus className="h-4 w-4 mr-2" /> Nowe Przypisanie
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Utwórz Nowe Przypisanie</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Dziecko</label>
                        <Select value={selectedChildId} onValueChange={setSelectedChildId}>
                          <SelectTrigger data-testid="select-child">
                            <SelectValue placeholder="Wybierz dziecko" />
                          </SelectTrigger>
                          <SelectContent>
                            {children.map((child: Child) => (
                              <SelectItem key={child.id} value={child.id.toString()}>
                                {child.firstName} {child.lastName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Specjalista</label>
                        <Select value={selectedSpecialistId} onValueChange={setSelectedSpecialistId}>
                          <SelectTrigger data-testid="select-specialist">
                            <SelectValue placeholder="Wybierz specjalistę" />
                          </SelectTrigger>
                          <SelectContent>
                            {specialists.map((item: SpecialistWithProfile) => (
                              <SelectItem key={item.user.id} value={item.user.id.toString()}>
                                {item.user.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button 
                        onClick={handleCreateAssignment} 
                        disabled={!selectedChildId || !selectedSpecialistId || createAssignmentMutation.isPending}
                        className="w-full"
                        data-testid="button-create-assignment"
                      >
                        {createAssignmentMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Utwórz Przypisanie
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {assignmentsLoading ? (
                  <LoadingSpinner />
                ) : assignments.length === 0 ? (
                  <EmptyState message="Brak przypisań specjalistów" />
                ) : (
                  <Table data-testid="table-assignments">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dziecko</TableHead>
                        <TableHead>Specjalista</TableHead>
                        <TableHead>Data Przypisania</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Akcje</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assignments.map((assignment: SpecialistAssignment) => {
                        const child = childrenMap.get(assignment.childId);
                        const specialist = specialistsMap.get(assignment.specialistId);
                        return (
                        <TableRow key={assignment.id} data-testid={`row-assignment-${assignment.id}`}>
                          <TableCell className="font-medium">
                            {child ? `${child.firstName} ${child.lastName}` : `ID: ${assignment.childId}`}
                          </TableCell>
                          <TableCell>
                            {specialist ? (
                              <div>
                                <div>{specialist.user.name}</div>
                                {specialist.profile?.specialty && (
                                  <div className="text-sm text-muted-foreground">{specialist.profile.specialty}</div>
                                )}
                              </div>
                            ) : `ID: ${assignment.specialistId}`}
                          </TableCell>
                          <TableCell>
                            {assignment.assignedAt 
                              ? new Date(assignment.assignedAt).toLocaleDateString('pl-PL')
                              : '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant={assignment.isActive ? 'default' : 'secondary'}>
                              {assignment.isActive ? 'Aktywne' : 'Nieaktywne'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => deleteAssignmentMutation.mutate(assignment.id)}
                              disabled={deleteAssignmentMutation.isPending}
                              data-testid={`button-delete-assignment-${assignment.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle>Dokumenty do Przeglądu</CardTitle>
                <CardDescription>Wszystkie przesłane dokumenty w systemie</CardDescription>
              </CardHeader>
              <CardContent>
                {documentsLoading ? (
                  <LoadingSpinner />
                ) : documents.length === 0 ? (
                  <EmptyState message="Brak dokumentów do przeglądu" />
                ) : (
                  <Table data-testid="table-documents">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nazwa Pliku</TableHead>
                        <TableHead>Kategoria</TableHead>
                        <TableHead>ID Dziecka</TableHead>
                        <TableHead>Data Przesłania</TableHead>
                        <TableHead>Status Przeglądu</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documents.map((doc: Document) => (
                        <TableRow key={doc.id} data-testid={`row-document-${doc.id}`}>
                          <TableCell className="font-medium">{doc.originalName || doc.fileName}</TableCell>
                          <TableCell>{doc.category || '-'}</TableCell>
                          <TableCell>{doc.childId}</TableCell>
                          <TableCell>{new Date(doc.createdAt).toLocaleDateString('pl-PL')}</TableCell>
                          <TableCell>
                            <Badge variant={doc.isReviewed ? 'default' : 'outline'}>
                              {doc.isReviewed ? 'Przejrzany' : 'Oczekuje'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="catalog" className="space-y-6">
            <Card data-testid="card-lab-test-catalog">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Katalog Badań Laboratoryjnych</CardTitle>
                  <CardDescription>Wszystkie badania w systemie (zsynchronizowane z WooCommerce)</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={catalogFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCatalogFilter('all')}
                    data-testid="filter-all"
                  >
                    Wszystkie
                  </Button>
                  <Button
                    variant={catalogFilter === 'active' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCatalogFilter('active')}
                    data-testid="filter-active"
                  >
                    Aktywne
                  </Button>
                  <Button
                    variant={catalogFilter === 'inactive' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCatalogFilter('inactive')}
                    data-testid="filter-inactive"
                  >
                    Nieaktywne
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {catalogLoading ? (
                  <LoadingSpinner />
                ) : filteredCatalogTests.length === 0 ? (
                  <EmptyState message="Brak badań w katalogu. Przeprowadź synchronizację w Ustawieniach." />
                ) : (
                  <Table data-testid="table-catalog">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nazwa Badania</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Cena</TableHead>
                        <TableHead>Status Magazynu</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Ostatnia Synchronizacja</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCatalogTests.map((test: LabTestCatalogItem) => (
                        <TableRow key={test.id} data-testid={`row-catalog-${test.id}`}>
                          <TableCell className="font-medium">{test.testName}</TableCell>
                          <TableCell>{test.sku || '-'}</TableCell>
                          <TableCell>
                            {test.price ? `${test.price} ${test.currency || 'PLN'}` : '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant={test.stockStatus === 'instock' ? 'default' : 'secondary'}>
                              {test.stockStatus === 'instock' ? 'Dostępne' : 'Niedostępne'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={test.isActive ? 'default' : 'outline'}>
                              {test.isActive ? 'Aktywne' : 'Nieaktywne'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {test.lastSyncedAt 
                              ? new Date(test.lastSyncedAt).toLocaleDateString('pl-PL')
                              : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card data-testid="card-woocommerce-settings">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Synchronizacja Badań z WooCommerce
                  </CardTitle>
                  <CardDescription>
                    Wybierz kategorie produktów WooCommerce do synchronizacji z katalogiem badań
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Kategorie WooCommerce</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => queryClient.invalidateQueries({ queryKey: ['wooCategories'] })}
                        disabled={categoriesLoading}
                        className="gap-1 h-7 px-2"
                        data-testid="button-refresh-categories"
                      >
                        <RefreshCw className={`h-3 w-3 ${categoriesLoading ? 'animate-spin' : ''}`} />
                        Odśwież
                      </Button>
                    </div>
                    {categoriesLoading ? (
                      <LoadingSpinner />
                    ) : wooCategories.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Brak dostępnych kategorii lub WooCommerce nie jest skonfigurowany
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto" data-testid="category-list">
                        {wooCategories.map((category: WooCategory) => (
                          <label
                            key={category.id}
                            className="flex items-center space-x-3 cursor-pointer hover:bg-muted/50 p-2 rounded-md"
                          >
                            <Checkbox
                              checked={selectedCategoryIds.includes(category.id)}
                              onCheckedChange={() => handleCategoryToggle(category.id)}
                              data-testid={`checkbox-category-${category.id}`}
                            />
                            <span className="text-sm">
                              {category.name} 
                              <span className="text-muted-foreground ml-1">({category.count} produktów)</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      onClick={handleSaveSettings}
                      disabled={updateSettingsMutation.isPending}
                      className="gap-2"
                      data-testid="button-save-settings"
                    >
                      {updateSettingsMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      Zapisz Ustawienia
                    </Button>
                    <Button
                      onClick={handleSync}
                      disabled={syncLabTestsMutation.isPending || selectedCategoryIds.length === 0}
                      variant="outline"
                      className="gap-2"
                      data-testid="button-sync-now"
                    >
                      {syncLabTestsMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Synchronizuj Teraz
                    </Button>
                  </div>

                  <div className="border-t pt-4 space-y-2">
                    <div className="text-sm">
                      <span className="text-muted-foreground">Ostatnia synchronizacja: </span>
                      <span className="font-medium" data-testid="text-last-sync">
                        {labTestSettings.lastSyncAt 
                          ? new Date(labTestSettings.lastSyncAt).toLocaleString('pl-PL')
                          : 'Nigdy'}
                      </span>
                    </div>
                    {syncResult && (
                      <div className="text-sm bg-muted/50 p-3 rounded-md" data-testid="sync-result">
                        <p className="font-medium text-green-600">Synchronizacja zakończona!</p>
                        <p>Zsynchronizowano: <span data-testid="text-synced-count">{syncResult.syncedCount}</span> badań</p>
                        <p>Dezaktywowano: <span data-testid="text-deactivated-count">{syncResult.deactivatedCount}</span> badań</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-catalog-stats">
                <CardHeader>
                  <CardTitle>Status Katalogu</CardTitle>
                  <CardDescription>Podsumowanie badań w katalogu</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold" data-testid="stat-total-catalog">
                        {catalogTests.length}
                      </div>
                      <div className="text-sm text-muted-foreground">Łącznie badań</div>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-green-600" data-testid="stat-active-catalog">
                        {catalogTests.filter((t: LabTestCatalogItem) => t.isActive).length}
                      </div>
                      <div className="text-sm text-muted-foreground">Aktywnych</div>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-orange-600" data-testid="stat-inactive-catalog">
                        {catalogTests.filter((t: LabTestCatalogItem) => !t.isActive).length}
                      </div>
                      <div className="text-sm text-muted-foreground">Nieaktywnych</div>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <div className="text-2xl font-bold" data-testid="stat-selected-categories">
                        {selectedCategoryIds.length}
                      </div>
                      <div className="text-sm text-muted-foreground">Wybranych kategorii</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-logo-settings">
                <CardHeader>
                  <CardTitle>Logo Aplikacji</CardTitle>
                  <CardDescription>Prześlij logo które będzie wyświetlane w portalu i emailach</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-6">
                    <div className="flex-shrink-0">
                      {logoUrl ? (
                        <img 
                          src={logoUrl} 
                          alt="Current logo" 
                          className="h-16 max-w-[200px] object-contain border rounded-lg p-2"
                          data-testid="img-current-logo"
                        />
                      ) : (
                        <div className="h-16 w-[200px] border rounded-lg flex items-center justify-center bg-muted/50" data-testid="placeholder-logo">
                          <span className="text-muted-foreground text-sm">Brak logo</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <Label htmlFor="logoUpload">Prześlij nowe logo</Label>
                      <div className="flex gap-2">
                        <Input
                          id="logoUpload"
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                          onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                          data-testid="input-logo-file"
                          className="flex-1"
                        />
                        <Button
                          onClick={handleLogoUpload}
                          disabled={!logoFile || uploadLogoMutation.isPending}
                          data-testid="button-upload-logo"
                        >
                          {uploadLogoMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Dozwolone formaty: JPEG, PNG, GIF, WebP, SVG. Zalecany rozmiar: 200x60px
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-support-settings" className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Ustawienia Kontaktu i Polityki Prywatności</CardTitle>
                  <CardDescription>Konfiguracja formularza kontaktowego i polityki prywatności</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {supportSettingsLoading ? (
                    <LoadingSpinner />
                  ) : (
                    <>
                      <div className="space-y-3">
                        <Label htmlFor="supportEmail">Email kontaktowy</Label>
                        <div className="flex gap-2">
                          <Input
                            id="supportEmail"
                            type="email"
                            data-testid="input-support-email"
                            value={supportEmail}
                            onChange={(e) => setSupportEmail(e.target.value)}
                            placeholder="support@example.com"
                            className="flex-1"
                          />
                          <Button
                            onClick={() => updateAdminSettingMutation.mutate({ key: 'support_email', value: supportEmail })}
                            disabled={updateAdminSettingMutation.isPending || !canSaveSupportEmail}
                            data-testid="button-save-support-email"
                          >
                            {updateAdminSettingMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Na ten adres email będą wysyłane wiadomości z formularza kontaktowego
                        </p>
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="privacyPolicy">Link do polityki prywatności</Label>
                        <div className="flex gap-2">
                          <Input
                            id="privacyPolicy"
                            type="url"
                            data-testid="input-privacy-policy-url"
                            value={privacyPolicy}
                            onChange={(e) => setPrivacyPolicy(e.target.value)}
                            placeholder="https://example.com/polityka-prywatnosci"
                            className="flex-1"
                          />
                          <Button
                            onClick={() => updateAdminSettingMutation.mutate({ key: 'privacy_policy', value: privacyPolicy })}
                            disabled={updateAdminSettingMutation.isPending || !canSavePrivacyPolicy}
                            data-testid="button-save-privacy-policy"
                          >
                            {updateAdminSettingMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Link do zewnętrznej strony z polityką prywatności
                        </p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-smtp-settings" className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Konfiguracja SMTP</CardTitle>
                  <CardDescription>Ustawienia serwera email do wysyłania wiadomości z portalu</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {smtpSettingsLoading ? (
                    <LoadingSpinner />
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="smtpHost">Host SMTP</Label>
                          <Input
                            id="smtpHost"
                            data-testid="input-smtp-host"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            placeholder="smtp.example.com"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpPort">Port SMTP</Label>
                          <Input
                            id="smtpPort"
                            data-testid="input-smtp-port"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(e.target.value)}
                            placeholder="587"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpUser">Nazwa użytkownika</Label>
                          <Input
                            id="smtpUser"
                            data-testid="input-smtp-user"
                            value={smtpUser}
                            onChange={(e) => setSmtpUser(e.target.value)}
                            placeholder="user@example.com"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpPassword">Hasło SMTP</Label>
                          <Input
                            id="smtpPassword"
                            type="password"
                            data-testid="input-smtp-password"
                            value={smtpPassword}
                            onChange={(e) => setSmtpPassword(e.target.value)}
                            placeholder="••••••••"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpFromEmail">Email nadawcy</Label>
                          <Input
                            id="smtpFromEmail"
                            type="email"
                            data-testid="input-smtp-from-email"
                            value={smtpFromEmail}
                            onChange={(e) => setSmtpFromEmail(e.target.value)}
                            placeholder="noreply@example.com"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpSecure">Bezpieczne połączenie (SSL/TLS)</Label>
                          <div className="flex items-center gap-2 h-10">
                            <Checkbox
                              id="smtpSecure"
                              checked={smtpSecure}
                              onCheckedChange={(checked) => setSmtpSecure(checked === true)}
                              data-testid="checkbox-smtp-secure"
                            />
                            <span className="text-sm text-muted-foreground">
                              {smtpSecure ? 'Włączone' : 'Wyłączone'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end pt-4">
                        <Button
                          onClick={async () => {
                            try {
                              await updateAdminSettingMutation.mutateAsync({ key: 'smtp_host', value: smtpHost });
                              await updateAdminSettingMutation.mutateAsync({ key: 'smtp_port', value: smtpPort });
                              await updateAdminSettingMutation.mutateAsync({ key: 'smtp_user', value: smtpUser });
                              await updateAdminSettingMutation.mutateAsync({ key: 'smtp_password', value: smtpPassword });
                              await updateAdminSettingMutation.mutateAsync({ key: 'smtp_from_email', value: smtpFromEmail });
                              await updateAdminSettingMutation.mutateAsync({ key: 'smtp_secure', value: smtpSecure.toString() });
                              toast.success("Ustawienia SMTP zostały zapisane");
                            } catch (error) {
                              toast.error("Błąd podczas zapisywania ustawień SMTP");
                            }
                          }}
                          disabled={updateAdminSettingMutation.isPending || !smtpHost.trim() || !smtpPort.trim()}
                          data-testid="button-save-all-smtp"
                        >
                          {updateAdminSettingMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Zapisywanie...
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Zapisz ustawienia SMTP
                            </>
                          )}
                        </Button>
                      </div>

                      <div className="border-t pt-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">Testuj konfigurację</p>
                            <p className="text-sm text-muted-foreground">
                              Wyślij email testowy aby sprawdzić poprawność ustawień SMTP
                            </p>
                          </div>
                          <Dialog open={testEmailDialogOpen} onOpenChange={setTestEmailDialogOpen}>
                            <DialogTrigger asChild>
                              <Button variant="outline" data-testid="button-open-test-email-dialog">
                                Wyślij Email Testowy
                              </Button>
                            </DialogTrigger>
                            <DialogContent data-testid="dialog-test-email">
                              <DialogHeader>
                                <DialogTitle>Wyślij Email Testowy</DialogTitle>
                                <DialogDescription>
                                  Podaj adres email na który zostanie wysłana wiadomość testowa
                                </DialogDescription>
                              </DialogHeader>
                              <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                  <Label htmlFor="testEmailAddress">Adres email</Label>
                                  <Input
                                    id="testEmailAddress"
                                    type="email"
                                    data-testid="input-test-email-address"
                                    value={testEmailAddress}
                                    onChange={(e) => setTestEmailAddress(e.target.value)}
                                    placeholder="test@example.com"
                                  />
                                </div>
                              </div>
                              <DialogFooter>
                                <Button
                                  variant="outline"
                                  onClick={() => setTestEmailDialogOpen(false)}
                                  data-testid="button-cancel-test-email"
                                >
                                  Anuluj
                                </Button>
                                <Button
                                  onClick={() => sendTestEmailMutation.mutate(testEmailAddress)}
                                  disabled={sendTestEmailMutation.isPending || !isValidEmail(testEmailAddress)}
                                  data-testid="button-send-test-email"
                                >
                                  {sendTestEmailMutation.isPending ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      Wysyłanie...
                                    </>
                                  ) : (
                                    'Wyślij'
                                  )}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Edit Specialist Dialog */}
        <Dialog open={editSpecialistDialogOpen} onOpenChange={setEditSpecialistDialogOpen}>
          <DialogContent className="sm:max-w-[500px]" data-testid="dialog-edit-specialist">
            <DialogHeader>
              <DialogTitle>Edytuj Specjalistę</DialogTitle>
              <DialogDescription>
                Zaktualizuj dane specjalisty w systemie.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="editSpecialistName">Imię i Nazwisko</Label>
                <Input
                  id="editSpecialistName"
                  data-testid="input-edit-specialist-name"
                  value={editSpecialistName}
                  onChange={(e) => setEditSpecialistName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editSpecialistEmail">Email</Label>
                <Input
                  id="editSpecialistEmail"
                  type="email"
                  data-testid="input-edit-specialist-email"
                  value={editSpecialistEmail}
                  onChange={(e) => setEditSpecialistEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editSpecialistSpecialty">Specjalność</Label>
                <Input
                  id="editSpecialistSpecialty"
                  data-testid="input-edit-specialist-specialty"
                  value={editSpecialistSpecialty}
                  onChange={(e) => setEditSpecialistSpecialty(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editSpecialistPhone">Telefon</Label>
                <Input
                  id="editSpecialistPhone"
                  data-testid="input-edit-specialist-phone"
                  value={editSpecialistPhone}
                  onChange={(e) => setEditSpecialistPhone(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editSpecialistClinicName">Nazwa Kliniki</Label>
                <Input
                  id="editSpecialistClinicName"
                  data-testid="input-edit-specialist-clinic-name"
                  value={editSpecialistClinicName}
                  onChange={(e) => setEditSpecialistClinicName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editSpecialistClinicAddress">Adres Kliniki</Label>
                <Input
                  id="editSpecialistClinicAddress"
                  data-testid="input-edit-specialist-clinic-address"
                  value={editSpecialistClinicAddress}
                  onChange={(e) => setEditSpecialistClinicAddress(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditSpecialistDialogOpen(false)}
                data-testid="button-cancel-edit-specialist"
              >
                Anuluj
              </Button>
              <Button
                onClick={handleSaveSpecialist}
                disabled={updateSpecialistMutation.isPending}
                data-testid="button-save-edit-specialist"
              >
                {updateSpecialistMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Zapisywanie...
                  </>
                ) : (
                  'Zapisz'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Child Dialog */}
        <Dialog open={editChildDialogOpen} onOpenChange={setEditChildDialogOpen}>
          <DialogContent className="sm:max-w-[500px]" data-testid="dialog-edit-child">
            <DialogHeader>
              <DialogTitle>Edytuj Dziecko</DialogTitle>
              <DialogDescription>
                Zaktualizuj dane pacjenta w systemie.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="editChildFirstName">Imię</Label>
                <Input
                  id="editChildFirstName"
                  data-testid="input-edit-child-first-name"
                  value={editChildFirstName}
                  onChange={(e) => setEditChildFirstName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editChildLastName">Nazwisko</Label>
                <Input
                  id="editChildLastName"
                  data-testid="input-edit-child-last-name"
                  value={editChildLastName}
                  onChange={(e) => setEditChildLastName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editChildDateOfBirth">Data Urodzenia</Label>
                <Input
                  id="editChildDateOfBirth"
                  type="date"
                  data-testid="input-edit-child-date-of-birth"
                  value={editChildDateOfBirth}
                  onChange={(e) => setEditChildDateOfBirth(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editChildDiagnosis">Diagnoza</Label>
                <Input
                  id="editChildDiagnosis"
                  data-testid="input-edit-child-diagnosis"
                  value={editChildDiagnosis}
                  onChange={(e) => setEditChildDiagnosis(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editChildStage">Etap</Label>
                <Select value={editChildStage} onValueChange={setEditChildStage}>
                  <SelectTrigger id="editChildStage" data-testid="select-edit-child-stage">
                    <SelectValue placeholder="Wybierz etap" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Initial">Początkowy</SelectItem>
                    <SelectItem value="Assessment">Ocena</SelectItem>
                    <SelectItem value="Treatment">Leczenie</SelectItem>
                    <SelectItem value="Follow-up">Kontrola</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditChildDialogOpen(false)}
                data-testid="button-cancel-edit-child"
              >
                Anuluj
              </Button>
              <Button
                onClick={handleSaveChild}
                disabled={updateChildMutation.isPending}
                data-testid="button-save-edit-child"
              >
                {updateChildMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Zapisywanie...
                  </>
                ) : (
                  'Zapisz'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Parent Dialog */}
        <Dialog open={editParentDialogOpen} onOpenChange={setEditParentDialogOpen}>
          <DialogContent className="sm:max-w-[500px]" data-testid="dialog-edit-parent">
            <DialogHeader>
              <DialogTitle>Edytuj Rodzica</DialogTitle>
              <DialogDescription>
                Zaktualizuj dane rodzica w systemie.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="editParentName">Imię i Nazwisko</Label>
                <Input
                  id="editParentName"
                  data-testid="input-edit-parent-name"
                  value={editParentName}
                  onChange={(e) => setEditParentName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editParentEmail">Email</Label>
                <Input
                  id="editParentEmail"
                  type="email"
                  data-testid="input-edit-parent-email"
                  value={editParentEmail}
                  onChange={(e) => setEditParentEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editParentPhone">Telefon</Label>
                <Input
                  id="editParentPhone"
                  data-testid="input-edit-parent-phone"
                  value={editParentPhone}
                  onChange={(e) => setEditParentPhone(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="editParentCity">Miasto</Label>
                <Input
                  id="editParentCity"
                  data-testid="input-edit-parent-city"
                  value={editParentCity}
                  onChange={(e) => setEditParentCity(e.target.value)}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="editParentPortalAccess"
                  checked={editParentPortalAccess}
                  onCheckedChange={(checked) => setEditParentPortalAccess(checked === true)}
                  data-testid="checkbox-edit-parent-portal-access"
                />
                <Label htmlFor="editParentPortalAccess">Dostęp do Portalu</Label>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditParentDialogOpen(false)}
                data-testid="button-cancel-edit-parent"
              >
                Anuluj
              </Button>
              <Button
                onClick={handleSaveParent}
                disabled={updateParentMutation.isPending}
                data-testid="button-save-edit-parent"
              >
                {updateParentMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Zapisywanie...
                  </>
                ) : (
                  'Zapisz'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Child Documents Dialog */}
        <Dialog open={childDocsDialogOpen} onOpenChange={setChildDocsDialogOpen}>
          <DialogContent className="max-w-2xl" data-testid="dialog-child-documents">
            <DialogHeader>
              <DialogTitle>Dokumenty: {selectedChildForDocs?.firstName} {selectedChildForDocs?.lastName}</DialogTitle>
            </DialogHeader>
            {childDocsLoading ? (
              <LoadingSpinner />
            ) : childDocuments.length === 0 ? (
              <EmptyState message="Brak dokumentów dla tego dziecka" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nazwa</TableHead>
                    <TableHead>Kategoria</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Pobierz</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {childDocuments.map((doc: Document) => (
                    <TableRow key={doc.id} data-testid={`row-doc-${doc.id}`}>
                      <TableCell>{doc.originalName}</TableCell>
                      <TableCell>{doc.category || '-'}</TableCell>
                      <TableCell>{new Date(doc.createdAt).toLocaleDateString('pl-PL')}</TableCell>
                      <TableCell>
                        <a href={api.getAdminDocumentDownloadUrl(doc.id)} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="icon" data-testid={`button-download-doc-${doc.id}`}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </a>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </BaseLayout>
  );
}
