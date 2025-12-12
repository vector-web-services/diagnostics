import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type User, type Child, type Document, type AdminStats, type ParentWithUser, type SpecialistAssignment } from '@/lib/api';
import { 
  Users, 
  FileText, 
  FlaskConical, 
  Activity,
  UserPlus,
  Baby,
  Loader2,
  Trash2,
  UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Layout from '@/components/layout/Layout';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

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

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('');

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

  const { data: assignmentsData, isLoading: assignmentsLoading } = useQuery({
    queryKey: ['adminAssignments'],
    queryFn: api.getAdminAssignments,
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

  const stats = statsData?.stats;
  const parents = parentsData?.data || [];
  const children = childrenData?.data || [];
  const specialists = specialistsData?.data || [];
  const documents = documentsData?.data || [];
  const assignments = assignmentsData?.data || [];

  const handleCreateAssignment = () => {
    if (selectedChildId && selectedSpecialistId) {
      createAssignmentMutation.mutate({
        childId: parseInt(selectedChildId),
        specialistId: parseInt(selectedSpecialistId),
      });
    }
  };

  return (
    <Layout currentRole="admin">
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">Panel Administratora</h1>
            <p className="text-muted-foreground mt-1">Zarządzanie platformą diagnostyczną</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" data-testid="button-export-reports">Eksportuj Raporty</Button>
            <Button className="gap-2" data-testid="button-add-user">
              <UserPlus className="h-4 w-4" /> Dodaj Użytkownika
            </Button>
          </div>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6" data-testid="tabs-admin">
            <TabsTrigger value="overview" data-testid="tab-overview">Przegląd</TabsTrigger>
            <TabsTrigger value="parents" data-testid="tab-parents">Rodzice</TabsTrigger>
            <TabsTrigger value="children" data-testid="tab-children">Dzieci</TabsTrigger>
            <TabsTrigger value="specialists" data-testid="tab-specialists">Specjaliści</TabsTrigger>
            <TabsTrigger value="assignments" data-testid="tab-assignments">Przypisania</TabsTrigger>
            <TabsTrigger value="documents" data-testid="tab-documents">Dokumenty</TabsTrigger>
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
                  <div className="space-y-8">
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
                        <div className="ml-auto font-medium text-xs text-primary">Zobacz</div>
                      </div>
                    ))}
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
                              <Badge variant="outline">{child.stage}</Badge>
                            ) : '-'}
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
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {specialists.map((specialist: User) => (
                        <TableRow key={specialist.id} data-testid={`row-specialist-${specialist.id}`}>
                          <TableCell className="font-medium">{specialist.name}</TableCell>
                          <TableCell>{specialist.email}</TableCell>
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
                            {specialists.map((specialist: User) => (
                              <SelectItem key={specialist.id} value={specialist.id.toString()}>
                                {specialist.name}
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
                        <TableHead>ID Dziecka</TableHead>
                        <TableHead>ID Specjalisty</TableHead>
                        <TableHead>Data Przypisania</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Akcje</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assignments.map((assignment: SpecialistAssignment) => (
                        <TableRow key={assignment.id} data-testid={`row-assignment-${assignment.id}`}>
                          <TableCell>{assignment.childId}</TableCell>
                          <TableCell>{assignment.specialistId}</TableCell>
                          <TableCell>{new Date(assignment.assignedAt).toLocaleDateString('pl-PL')}</TableCell>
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
                      ))}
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
        </Tabs>
      </div>
    </Layout>
  );
}
