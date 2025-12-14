import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { 
  FileText, 
  FlaskConical, 
  Upload, 
  Download, 
  Trash2, 
  Clock, 
  AlertCircle,
  CreditCard,
  Calendar as CalendarIcon,
  MessageSquare,
  Send,
  Plus,
  LogOut,
  Loader2,
  Users,
  Info,
  Pencil,
  Camera
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import Layout from '@/components/layout/Layout';
import { useAuth, useRequireAuth } from '@/hooks/useAuth';
import { api, Child, Document, LabTest, Timeline, Message, LabTestCatalog } from '@/lib/api';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

const translateCategory = (cat: string | null | undefined) => {
  if (!cat) return 'Inne';
  const map: Record<string, string> = {
    'Medical Records': 'Dokumentacja Medyczna',
    'Lab Results': 'Wyniki Badań',
    'Prescriptions': 'Recepty',
    'Reports': 'Raporty',
    'Initial': 'Wstępny',
    'Assessment': 'Ocena',
    'Treatment': 'Leczenie',
    'Maintenance': 'Utrzymanie'
  };
  return map[cat] || cat;
};

const translateStatus = (status: string | null | undefined) => {
  if (!status) return 'Nieznany';
  const map: Record<string, string> = {
    'Reviewed': 'Sprawdzone',
    'Pending': 'Oczekujące',
    'Booked': 'Zarezerwowane',
    'Completed': 'Zakończone',
    'Cancelled': 'Anulowane'
  };
  return map[status] || status;
};

function LoadingState() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Ładowanie...</p>
      </div>
    </div>
  );
}

export default function ParentDashboard() {
  const [location] = useLocation();
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading, isAuthenticated } = useRequireAuth();
  const { logout, isLoggingOut } = useAuth();
  const [activeChildId, setActiveChildId] = useState<number | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedLabTest, setSelectedLabTest] = useState<LabTest | null>(null);
  const [catalogDetails, setCatalogDetails] = useState<LabTestCatalog | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  
  const [addChildDialogOpen, setAddChildDialogOpen] = useState(false);
  const [newChildFirstName, setNewChildFirstName] = useState('');
  const [newChildLastName, setNewChildLastName] = useState('');
  const [newChildDateOfBirth, setNewChildDateOfBirth] = useState('');

  const [editChildDialogOpen, setEditChildDialogOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<Child | null>(null);
  const [editChildFirstName, setEditChildFirstName] = useState('');
  const [editChildLastName, setEditChildLastName] = useState('');
  const [editChildDateOfBirth, setEditChildDateOfBirth] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const createChildMutation = useMutation({
    mutationFn: (data: { firstName: string; lastName: string; dateOfBirth?: string }) => 
      api.createChild(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      setAddChildDialogOpen(false);
      setNewChildFirstName('');
      setNewChildLastName('');
      setNewChildDateOfBirth('');
      if (data.child) {
        setActiveChildId(data.child.id);
      }
      toast.success('Dziecko zostało dodane');
    },
    onError: () => {
      toast.error('Błąd podczas dodawania dziecka');
    },
  });

  const updateChildMutation = useMutation({
    mutationFn: async ({ childId, data, avatarFile, hasDataChanges }: { 
      childId: number; 
      data: { firstName?: string; lastName?: string; dateOfBirth?: string }; 
      avatarFile?: File | null;
      hasDataChanges: boolean;
    }) => {
      let result;
      if (hasDataChanges) {
        result = await api.updateChild(childId, data);
      }
      if (avatarFile) {
        result = await api.uploadChildAvatar(childId, avatarFile);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      closeEditDialog();
      toast.success('Dane dziecka zostały zaktualizowane');
    },
    onError: () => {
      toast.error('Błąd podczas aktualizacji danych dziecka');
    },
  });

  const closeEditDialog = () => {
    setEditChildDialogOpen(false);
    setEditingChild(null);
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditChildFirstName('');
    setEditChildLastName('');
    setEditChildDateOfBirth('');
  };

  const getCurrentSection = () => {
    if (location === '/dashboard' || location === '/dashboard/') return 'overview';
    if (location.startsWith('/dashboard/profile')) return 'profile';
    if (location.startsWith('/dashboard/documents')) return 'documents';
    if (location.startsWith('/dashboard/labs')) return 'labs';
    if (location.startsWith('/dashboard/messages')) return 'messages';
    if (location.startsWith('/dashboard/schedule')) return 'schedule';
    return 'overview';
  };

  const currentSection = getCurrentSection();

  const { data: childrenData, isLoading: childrenLoading, error: childrenError } = useQuery({
    queryKey: ['children'],
    queryFn: () => api.getChildren(),
    enabled: !!user && isAuthenticated,
    retry: false,
  });

  const children = childrenData?.children || [];

  useEffect(() => {
    if (children.length > 0 && activeChildId === null) {
      setActiveChildId(children[0].id);
    }
  }, [children, activeChildId]);

  const activeChild = children.find(c => c.id === activeChildId) || (children.length > 0 ? children[0] : null);

  const { data: documentsData, isLoading: documentsLoading } = useQuery({
    queryKey: ['documents', activeChildId],
    queryFn: () => api.getDocuments(activeChildId!),
    enabled: !!activeChildId && !!user,
    retry: false,
  });

  const { data: labTestsData, isLoading: labTestsLoading } = useQuery({
    queryKey: ['labTests', activeChildId],
    queryFn: () => api.getLabTests(activeChildId!),
    enabled: !!activeChildId && !!user,
    retry: false,
  });

  const { data: timelineData, isLoading: timelineLoading } = useQuery({
    queryKey: ['timeline', activeChildId],
    queryFn: () => api.getTimeline(activeChildId!),
    enabled: !!activeChildId && !!user,
    retry: false,
  });

  const { data: messagesData, isLoading: messagesLoading } = useQuery({
    queryKey: ['messages', activeChildId],
    queryFn: () => api.getMessages(activeChildId!),
    enabled: !!activeChildId && !!user,
    retry: false,
  });

  const documents = documentsData?.documents || [];
  const labTests = labTestsData?.labTests || [];
  const timeline = timelineData?.timeline || [];
  const messages = messagesData?.messages || [];

  const handleShowDetails = async (labTest: LabTest) => {
    setSelectedLabTest(labTest);
    setDetailsDialogOpen(true);
    setCatalogDetails(null);
    
    if (labTest.catalogId) {
      setDetailsLoading(true);
      try {
        const response = await api.getCatalogItem(labTest.catalogId);
        setCatalogDetails(response.item);
      } catch (error) {
        console.error("Error fetching catalog details:", error);
      } finally {
        setDetailsLoading(false);
      }
    }
  };

  if (authLoading) {
    return <LoadingState />;
  }

  if (!user || !isAuthenticated) {
    return <LoadingState />;
  }

  if (childrenLoading) {
    return <LoadingState />;
  }

  const handleAddChild = () => {
    if (newChildFirstName.trim() && newChildLastName.trim()) {
      createChildMutation.mutate({
        firstName: newChildFirstName.trim(),
        lastName: newChildLastName.trim(),
        dateOfBirth: newChildDateOfBirth || undefined,
      });
    }
  };

  const openEditDialog = (child: Child) => {
    setEditingChild(child);
    setEditChildFirstName(child.firstName);
    setEditChildLastName(child.lastName);
    setEditChildDateOfBirth(child.dateOfBirth ? child.dateOfBirth.split('T')[0] : '');
    setAvatarPreview(child.avatar || null);
    setAvatarFile(null);
    setEditChildDialogOpen(true);
  };

  const handleEditChild = () => {
    if (editingChild && editChildFirstName.trim() && editChildLastName.trim()) {
      const hasDataChanges = 
        editChildFirstName.trim() !== editingChild.firstName ||
        editChildLastName.trim() !== editingChild.lastName ||
        (editChildDateOfBirth || '') !== (editingChild.dateOfBirth ? editingChild.dateOfBirth.split('T')[0] : '');
      
      if (!hasDataChanges && !avatarFile) {
        closeEditDialog();
        return;
      }
      
      updateChildMutation.mutate({
        childId: editingChild.id,
        data: {
          firstName: editChildFirstName.trim(),
          lastName: editChildLastName.trim(),
          dateOfBirth: editChildDateOfBirth || undefined,
        },
        avatarFile: avatarFile,
        hasDataChanges: hasDataChanges,
      });
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addChildDialog = (
    <Dialog open={addChildDialogOpen} onOpenChange={setAddChildDialogOpen}>
      <DialogContent className="sm:max-w-[425px]" data-testid="dialog-add-child">
        <DialogHeader>
          <DialogTitle>Dodaj dziecko</DialogTitle>
          <DialogDescription>
            Wprowadź dane dziecka, aby dodać je do swojego konta.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="newChildFirstName">Imię *</Label>
            <Input
              id="newChildFirstName"
              data-testid="input-child-firstname"
              value={newChildFirstName}
              onChange={(e) => setNewChildFirstName(e.target.value)}
              placeholder="np. Jan"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="newChildLastName">Nazwisko *</Label>
            <Input
              id="newChildLastName"
              data-testid="input-child-lastname"
              value={newChildLastName}
              onChange={(e) => setNewChildLastName(e.target.value)}
              placeholder="np. Kowalski"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="newChildDateOfBirth">Data urodzenia</Label>
            <Input
              id="newChildDateOfBirth"
              type="date"
              data-testid="input-child-dob"
              value={newChildDateOfBirth}
              onChange={(e) => setNewChildDateOfBirth(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setAddChildDialogOpen(false)}
            data-testid="btn-cancel-add-child"
          >
            Anuluj
          </Button>
          <Button
            onClick={handleAddChild}
            disabled={createChildMutation.isPending || !newChildFirstName.trim() || !newChildLastName.trim()}
            data-testid="btn-save-add-child"
          >
            {createChildMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Dodawanie...
              </>
            ) : (
              'Dodaj'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  const editChildDialog = (
    <Dialog open={editChildDialogOpen} onOpenChange={(open) => !open && closeEditDialog()}>
      <DialogContent className="sm:max-w-[425px]" data-testid="dialog-edit-child">
        <DialogHeader>
          <DialogTitle>Edytuj dane dziecka</DialogTitle>
          <DialogDescription>
            Zaktualizuj dane dziecka lub dodaj zdjęcie profilowe.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="flex justify-center">
            <div className="relative">
              <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                <AvatarImage src={avatarPreview || undefined} />
                <AvatarFallback className="text-2xl">
                  {editChildFirstName ? editChildFirstName[0] : '?'}
                </AvatarFallback>
              </Avatar>
              <label 
                htmlFor="avatar-upload" 
                className="absolute bottom-0 right-0 p-1.5 bg-primary text-primary-foreground rounded-full cursor-pointer hover:bg-primary/90 transition-colors"
                data-testid="btn-avatar-upload"
              >
                <Camera className="h-4 w-4" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                  data-testid="input-avatar-file"
                />
              </label>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="editChildFirstName">Imię *</Label>
            <Input
              id="editChildFirstName"
              data-testid="input-edit-child-firstname"
              value={editChildFirstName}
              onChange={(e) => setEditChildFirstName(e.target.value)}
              placeholder="np. Jan"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="editChildLastName">Nazwisko *</Label>
            <Input
              id="editChildLastName"
              data-testid="input-edit-child-lastname"
              value={editChildLastName}
              onChange={(e) => setEditChildLastName(e.target.value)}
              placeholder="np. Kowalski"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="editChildDateOfBirth">Data urodzenia</Label>
            <Input
              id="editChildDateOfBirth"
              type="date"
              data-testid="input-edit-child-dob"
              value={editChildDateOfBirth}
              onChange={(e) => setEditChildDateOfBirth(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={closeEditDialog}
            data-testid="btn-cancel-edit-child"
          >
            Anuluj
          </Button>
          <Button
            onClick={handleEditChild}
            disabled={updateChildMutation.isPending || !editChildFirstName.trim() || !editChildLastName.trim()}
            data-testid="btn-save-edit-child"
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
  );

  if (children.length === 0 || !activeChild) {
    return (
      <Layout currentRole="parent">
        <div className="flex items-center justify-center min-h-[50vh]">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>Brak dzieci</CardTitle>
              <CardDescription>
                Nie masz jeszcze żadnych zarejestrowanych dzieci. Kliknij przycisk poniżej, aby dodać dziecko.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setAddChildDialogOpen(true)} className="w-full gap-2" data-testid="btn-add-child-empty">
                <Plus className="h-4 w-4" />
                Dodaj dziecko
              </Button>
            </CardContent>
          </Card>
        </div>
        {addChildDialog}
      </Layout>
    );
  }

  return (
    <Layout currentRole="parent">
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">Panel Główny</h1>
            <p className="text-muted-foreground mt-1">Witaj ponownie, {user.name}</p>
          </div>
          
          <div className="flex items-center gap-3">
            {children.length > 0 && (
              <div className="flex items-center gap-3 bg-card p-1.5 rounded-xl border shadow-sm">
                {children.map(child => (
                  <button
                    key={child.id}
                    onClick={() => setActiveChildId(child.id)}
                    data-testid={`btn-select-child-${child.id}`}
                    className={`
                      flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all
                      ${activeChildId === child.id 
                        ? 'bg-primary text-primary-foreground shadow-sm' 
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'}
                    `}
                  >
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={child.avatar || undefined} />
                      <AvatarFallback>{child.firstName[0]}</AvatarFallback>
                    </Avatar>
                    {child.firstName}
                  </button>
                ))}
              </div>
            )}
            
            <Button 
              variant="outline" 
              onClick={() => setAddChildDialogOpen(true)}
              data-testid="btn-add-child"
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Dodaj dziecko
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => logout()}
              disabled={isLoggingOut}
              data-testid="btn-logout"
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              {isLoggingOut ? 'Wylogowywanie...' : 'Wyloguj'}
            </Button>
          </div>
        </div>

        {activeChild ? (
          <>
            <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  <Avatar className="h-20 w-20 border-4 border-background shadow-lg">
                    <AvatarImage src={activeChild.avatar || undefined} />
                    <AvatarFallback className="text-xl">{activeChild.firstName[0]}</AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-bold font-heading">{activeChild.firstName} {activeChild.lastName}</h2>
                      {activeChild.stage && (
                        <Badge variant="outline" className="bg-background/50 backdrop-blur-sm">
                          Etap: {translateCategory(activeChild.stage)}
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(activeChild)}
                        data-testid="btn-edit-child"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-sm">
                      <div>
                        <span className="text-muted-foreground block text-xs uppercase tracking-wider">Data Urodzenia</span>
                        <span className="font-medium">
                          {activeChild.dateOfBirth 
                            ? format(new Date(activeChild.dateOfBirth), 'd MMMM yyyy', { locale: pl })
                            : 'Nie podano'}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-xs uppercase tracking-wider">Diagnoza</span>
                        <span className="font-medium">{activeChild.diagnosis || 'Brak diagnozy'}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-xs uppercase tracking-wider">Następny Krok</span>
                        <span className="font-medium text-primary">Konsultacja Kontrolna</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="w-full md:w-auto flex flex-col gap-2">
                    <Button className="w-full shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all">
                      Umów Konsultację
                    </Button>
                    <div className="text-xs text-center text-muted-foreground">
                      pozostały 2 kredyty
                    </div>
                    <Progress value={66} className="h-1.5 w-full" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {currentSection === 'documents' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Dokumentacja Medyczna i Raporty</h3>
                  <Button variant="outline" className="gap-2 border-dashed">
                    <Upload className="h-4 w-4" /> Prześlij Dokument
                  </Button>
                </div>
                
                {documentsLoading ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map(i => (
                      <Card key={i}>
                        <CardHeader>
                          <Skeleton className="h-10 w-10 rounded-lg" />
                        </CardHeader>
                        <CardContent>
                          <Skeleton className="h-4 w-full mb-2" />
                          <Skeleton className="h-3 w-2/3" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : documents.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Brak dokumentów dla tego dziecka</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {documents.map((doc) => (
                      <Card key={doc.id} className="group hover:border-primary/50 transition-colors">
                        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                          <div className="p-2 bg-primary/10 rounded-lg text-primary">
                            <FileText className="h-5 w-5" />
                          </div>
                          {doc.isReviewed ? (
                            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">Sprawdzone</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-200">Oczekujące</Badge>
                          )}
                        </CardHeader>
                        <CardContent>
                          <div className="font-semibold truncate mb-1" title={doc.originalName}>{doc.originalName}</div>
                          <div className="text-xs text-muted-foreground flex justify-between">
                            <span>{format(new Date(doc.createdAt), 'd MMM yyyy', { locale: pl })}</span>
                            <span>{doc.fileSize ? `${(doc.fileSize / 1024).toFixed(0)} KB` : ''}</span>
                          </div>
                          {doc.category && (
                            <div className="mt-2 text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded inline-block">
                              {translateCategory(doc.category)}
                            </div>
                          )}
                        </CardContent>
                        <CardFooter className="pt-0 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                    
                    <button className="flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-xl p-6 hover:bg-muted/50 transition-colors text-muted-foreground hover:text-primary hover:border-primary/50 h-full min-h-[180px]">
                      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                        <Plus className="h-6 w-6" />
                      </div>
                      <span className="font-medium text-sm">Prześlij Nowy Plik</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {currentSection === 'labs' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Zlecone Badania</h3>
                {labTestsLoading ? (
                  <Card>
                    <CardContent className="p-4 space-y-4">
                      {[1, 2, 3].map(i => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </CardContent>
                  </Card>
                ) : labTests.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      <FlaskConical className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Brak zleconych badań</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="rounded-xl border bg-card overflow-hidden">
                    {labTests.map((lab, index) => (
                      <div key={lab.id} className={`p-4 flex flex-col md:flex-row items-center justify-between gap-4 ${index !== labTests.length - 1 ? 'border-b' : ''}`}>
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`p-2 rounded-full ${
                            lab.status === 'Completed' ? 'bg-emerald-100 text-emerald-600' :
                            lab.status === 'Booked' ? 'bg-blue-100 text-blue-600' :
                            'bg-amber-100 text-amber-600'
                          }`}>
                            <FlaskConical className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="font-semibold">{lab.testName}</div>
                            <div className="text-sm text-muted-foreground">
                              {lab.bookingDate ? `Data: ${format(new Date(lab.bookingDate), 'd MMM yyyy', { locale: pl })}` : 'Wymagane działanie'}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 md:gap-4">
                          <Badge variant="outline" className={`
                            ${lab.status === 'Completed' ? 'border-emerald-200 text-emerald-700 bg-emerald-50' :
                              lab.status === 'Booked' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                              'border-amber-200 text-amber-700 bg-amber-50'}
                          `}>
                            {translateStatus(lab.status)}
                          </Badge>
                          
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="gap-2"
                            onClick={() => handleShowDetails(lab)}
                            data-testid={`btn-lab-details-${lab.id}`}
                          >
                            <Info className="h-4 w-4" /> Szczegóły
                          </Button>
                          
                          {lab.status === 'Pending' && lab.price && (
                            <Button size="sm" className="gap-2">
                              <CreditCard className="h-4 w-4" /> Zapłać {lab.price} PLN
                            </Button>
                          )}
                          {lab.status === 'Completed' && (
                            <Button size="sm" variant="outline" className="gap-2">
                              <Download className="h-4 w-4" /> Wyniki
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>{selectedLabTest?.testName}</DialogTitle>
                      <DialogDescription>Szczegóły badania laboratoryjnego</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      {detailsLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                      ) : catalogDetails ? (
                        <>
                          {catalogDetails.imageUrl && (
                            <img 
                              src={catalogDetails.imageUrl} 
                              alt={catalogDetails.testName}
                              className="w-full h-48 object-cover rounded-lg"
                            />
                          )}
                          <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ 
                            __html: catalogDetails.description || '<p class="text-muted-foreground">Brak opisu dla tego badania.</p>' 
                          }} />
                          {catalogDetails.price && (
                            <div className="flex items-center justify-between pt-4 border-t">
                              <span className="text-muted-foreground">Cena:</span>
                              <span className="font-semibold">{catalogDetails.price} PLN</span>
                            </div>
                          )}
                          {catalogDetails.turnaroundDays && (
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">Czas oczekiwania na wyniki:</span>
                              <span className="font-semibold">{catalogDetails.turnaroundDays} dni</span>
                            </div>
                          )}
                          {catalogDetails.laboratory && (
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">Laboratorium:</span>
                              <span className="font-semibold">{catalogDetails.laboratory}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-muted-foreground text-center py-4">
                          Szczegóły tego badania nie są dostępne w sklepie.
                        </p>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {currentSection === 'overview' && (
              <Card>
                  <CardHeader>
                    <CardTitle>Oś Czasu Opieki</CardTitle>
                    <CardDescription>Ostatnia aktywność i kamienie milowe</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {timelineLoading ? (
                      <div className="space-y-6">
                        {[1, 2, 3].map(i => (
                          <Skeleton key={i} className="h-20 w-full" />
                        ))}
                      </div>
                    ) : timeline.length === 0 ? (
                      <div className="text-center text-muted-foreground py-8">
                        <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>Brak wpisów na osi czasu</p>
                      </div>
                    ) : (
                      <div className="relative pl-6 border-l-2 border-muted space-y-8">
                        {timeline.map((item) => (
                          <div key={item.id} className="relative">
                            <div className="absolute -left-[31px] top-0 h-6 w-6 rounded-full border-2 border-background flex items-center justify-center bg-blue-100 text-blue-600">
                              <CalendarIcon className="h-3 w-3" />
                            </div>
                            <div>
                              <span className="text-xs text-muted-foreground font-medium">
                                {format(new Date(item.createdAt), 'd MMM, HH:mm', { locale: pl })}
                              </span>
                              <h4 className="font-semibold mt-0.5">{translateCategory(item.stage)}</h4>
                              {item.details && (
                                <p className="text-sm text-muted-foreground mt-1">{item.details}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
            )}

            {currentSection === 'messages' && (
              <div className="h-[500px] flex flex-col">
                <Card className="flex-1 flex flex-col h-full overflow-hidden">
                  <div className="border-b p-4 flex items-center justify-between bg-muted/30">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=150" />
                        <AvatarFallback>DC</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-semibold">Specjalista</div>
                        <div className="text-xs text-muted-foreground">Wiadomości</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon">
                      <AlertCircle className="h-5 w-5 text-muted-foreground" />
                    </Button>
                  </div>
                  
                  <ScrollArea className="flex-1 p-4">
                    {messagesLoading ? (
                      <div className="space-y-4">
                        {[1, 2, 3].map(i => (
                          <Skeleton key={i} className="h-16 w-3/4" />
                        ))}
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="text-center text-muted-foreground py-8">
                        <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>Brak wiadomości</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {messages.map((msg) => (
                          <div key={msg.id} className={`flex gap-3 ${msg.senderId === user.id ? 'flex-row-reverse' : ''}`}>
                            <Avatar className="h-8 w-8 mt-1">
                              <AvatarFallback>{msg.senderId === user.id ? 'Ja' : 'S'}</AvatarFallback>
                            </Avatar>
                            <div className={`p-3 rounded-2xl max-w-[80%] text-sm ${
                              msg.senderId === user.id 
                                ? 'bg-primary text-primary-foreground rounded-tr-none' 
                                : 'bg-muted rounded-tl-none'
                            }`}>
                              <p>{msg.message}</p>
                              <span className={`text-[10px] mt-1 block ${
                                msg.senderId === user.id ? 'text-primary-foreground/70' : 'text-muted-foreground'
                              }`}>
                                {format(new Date(msg.createdAt), 'd MMM, HH:mm', { locale: pl })}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                  
                  <div className="p-4 border-t bg-muted/30">
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon">
                        <Upload className="h-5 w-5 text-muted-foreground" />
                      </Button>
                      <Input placeholder="Wpisz wiadomość..." className="bg-background border-muted" />
                      <Button size="icon">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {currentSection === 'profile' && (
              <Card>
                <CardHeader>
                  <CardTitle>Profil Dziecka</CardTitle>
                  <CardDescription>Szczegółowe informacje o {activeChild.firstName}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-6">
                    <Avatar className="h-24 w-24">
                      <AvatarImage src={activeChild.avatar || undefined} />
                      <AvatarFallback className="text-2xl">{activeChild.firstName[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-2xl font-bold">{activeChild.firstName} {activeChild.lastName}</h3>
                      <p className="text-muted-foreground">{activeChild.gender || 'Nie podano płci'}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Data urodzenia</h4>
                      <p className="font-medium">
                        {activeChild.dateOfBirth 
                          ? format(new Date(activeChild.dateOfBirth), 'd MMMM yyyy', { locale: pl })
                          : 'Nie podano'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Diagnoza</h4>
                      <p className="font-medium">{activeChild.diagnosis || 'Brak diagnozy'}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Etap leczenia</h4>
                      <Badge variant="outline">{translateCategory(activeChild.stage)}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {currentSection === 'schedule' && (
              <Card>
                <CardHeader>
                  <CardTitle>Konsultacje</CardTitle>
                  <CardDescription>Zaplanowane i przeszłe wizyty</CardDescription>
                </CardHeader>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Brak zaplanowanych konsultacji</p>
                  <Button className="mt-4">Umów konsultację</Button>
                </CardContent>
              </Card>
            )}
          </>
        ) : null}
      </div>

      {addChildDialog}
      {editChildDialog}
    </Layout>
  );
}
