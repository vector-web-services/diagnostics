import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { api, type Child, type ParentWithUser, type SpecialistWithProfile, type SpecialistAssignment } from '@/lib/api';
import { 
  Users, 
  Baby,
  Loader2,
  UserCheck,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import BaseLayout from '@/layouts/BaseLayout';
import { toast } from "sonner";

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

export default function ConciergeOverview() {
  const queryClient = useQueryClient();
  const [location, setLocation] = useLocation();
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('');

  const getTabFromPath = () => {
    if (location.includes('/concierge/users')) return 'parents';
    if (location.includes('/concierge/assignments')) return 'assignments';
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState(getTabFromPath());

  useEffect(() => {
    setActiveTab(getTabFromPath());
  }, [location]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === 'overview') setLocation('/concierge');
    else if (value === 'parents' || value === 'children' || value === 'specialists') setLocation('/concierge/users');
    else if (value === 'assignments') setLocation('/concierge/assignments');
  };

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['adminStats'],
    queryFn: api.getAdminStats
  });

  const { data: parentsData, isLoading: parentsLoading } = useQuery({
    queryKey: ['adminParents'],
    queryFn: api.getAdminParents
  });

  const { data: childrenData, isLoading: childrenLoading } = useQuery({
    queryKey: ['adminChildren'],
    queryFn: api.getAdminChildren
  });

  const { data: specialistsData, isLoading: specialistsLoading } = useQuery({
    queryKey: ['adminSpecialists'],
    queryFn: api.getAdminSpecialists
  });

  const { data: assignmentsData, isLoading: assignmentsLoading } = useQuery({
    queryKey: ['adminAssignments'],
    queryFn: api.getAdminAssignments
  });

  const stats = statsData?.stats;
  const parents = parentsData?.data || [];
  const children = childrenData?.data || [];
  const specialists = specialistsData?.data || [];
  const assignments: SpecialistAssignment[] = assignmentsData?.data || [];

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

  const createAssignmentMutation = useMutation({
    mutationFn: api.createAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAssignments'] });
      setAssignmentDialogOpen(false);
      setSelectedChildId('');
      setSelectedSpecialistId('');
      toast.success('Przypisano specjalistę do pacjenta');
    },
    onError: () => {
      toast.error('Błąd podczas przypisywania specjalisty');
    }
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: api.deleteAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAssignments'] });
      toast.success('Usunięto przypisanie');
    },
    onError: () => {
      toast.error('Błąd podczas usuwania przypisania');
    }
  });

  const handleCreateAssignment = () => {
    if (selectedChildId && selectedSpecialistId) {
      createAssignmentMutation.mutate({
        childId: parseInt(selectedChildId),
        specialistId: parseInt(selectedSpecialistId)
      });
    }
  };

  const getParentForChild = (parentId: number | null) => {
    if (!parentId) return null;
    return parents.find((p: ParentWithUser) => p.parent.id === parentId);
  };

  const stageLabels: Record<string, string> = {
    'Initial': 'Początkowy',
    'Assessment': 'Ocena',
    'Treatment': 'Leczenie',
    'Follow-up': 'Kontrola',
  };

  const stageBadgeVariants: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
    'Initial': 'outline',
    'Assessment': 'secondary',
    'Treatment': 'default',
    'Follow-up': 'outline',
  };

  return (
    <BaseLayout currentRole="concierge">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-concierge-title">Panel Concierge</h1>
          <p className="text-muted-foreground">Przegląd pacjentów i zarządzanie przypisaniami specjalistów</p>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5" data-testid="tabs-concierge">
            <TabsTrigger value="overview" data-testid="tab-overview">Przegląd</TabsTrigger>
            <TabsTrigger value="parents" data-testid="tab-parents">Rodzice</TabsTrigger>
            <TabsTrigger value="children" data-testid="tab-children">Dzieci</TabsTrigger>
            <TabsTrigger value="specialists" data-testid="tab-specialists">Specjaliści</TabsTrigger>
            <TabsTrigger value="assignments" data-testid="tab-assignments">Przypisania</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <Card data-testid="card-stats-parents">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Rodzice</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{statsLoading ? '-' : stats?.totalParents || 0}</div>
                </CardContent>
              </Card>
              <Card data-testid="card-stats-children">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Dzieci</CardTitle>
                  <Baby className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{statsLoading ? '-' : stats?.totalChildren || 0}</div>
                </CardContent>
              </Card>
              <Card data-testid="card-stats-specialists">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Specjaliści</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{statsLoading ? '-' : stats?.totalSpecialists || 0}</div>
                </CardContent>
              </Card>
              <Card data-testid="card-stats-assignments">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Przypisania</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{assignmentsLoading ? '-' : assignments.length}</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Ostatnie Przypisania</CardTitle>
                <CardDescription>Lista przypisań specjalistów do pacjentów</CardDescription>
              </CardHeader>
              <CardContent>
                {assignmentsLoading ? (
                  <LoadingSpinner />
                ) : assignments.length === 0 ? (
                  <EmptyState message="Brak przypisań" />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dziecko</TableHead>
                        <TableHead>Specjalista</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assignments.slice(0, 5).map((assignment: SpecialistAssignment) => {
                        const child = childrenMap.get(assignment.childId);
                        const specialist = specialistsMap.get(assignment.specialistId);
                        return (
                          <TableRow key={assignment.id} data-testid={`row-assignment-${assignment.id}`}>
                            <TableCell>{child ? `${child.firstName} ${child.lastName}` : '-'}</TableCell>
                            <TableCell>{specialist ? specialist.user.name : '-'}</TableCell>
                            <TableCell>
                              <Badge variant={assignment.isActive ? 'default' : 'secondary'}>
                                {assignment.isActive ? 'Aktywny' : 'Nieaktywny'}
                              </Badge>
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

          <TabsContent value="parents" className="space-y-4">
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
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Imię i Nazwisko</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Telefon</TableHead>
                        <TableHead>Miasto</TableHead>
                        <TableHead>Dostęp</TableHead>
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

          <TabsContent value="children" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Lista Dzieci</CardTitle>
                <CardDescription>Wszystkie dzieci zarejestrowane w systemie</CardDescription>
              </CardHeader>
              <CardContent>
                {childrenLoading ? (
                  <LoadingSpinner />
                ) : children.length === 0 ? (
                  <EmptyState message="Brak zarejestrowanych dzieci" />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Imię i Nazwisko</TableHead>
                        <TableHead>Data Urodzenia</TableHead>
                        <TableHead>Diagnoza</TableHead>
                        <TableHead>Etap</TableHead>
                        <TableHead>Rodzic</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {children.map((child: Child) => {
                        const parentInfo = getParentForChild(child.parentId);
                        return (
                          <TableRow key={child.id} data-testid={`row-child-${child.id}`}>
                            <TableCell className="font-medium">{child.firstName} {child.lastName}</TableCell>
                            <TableCell>{child.dateOfBirth || '-'}</TableCell>
                            <TableCell>{child.diagnosis || '-'}</TableCell>
                            <TableCell>
                              {child.stage && (
                                <Badge variant={stageBadgeVariants[child.stage] || 'outline'}>
                                  {stageLabels[child.stage] || child.stage}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>{parentInfo?.user.name || '-'}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="specialists" className="space-y-4">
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
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Imię i Nazwisko</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Specjalizacja</TableHead>
                        <TableHead>Klinika</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {specialists.map((spec: SpecialistWithProfile) => (
                        <TableRow key={spec.user.id} data-testid={`row-specialist-${spec.user.id}`}>
                          <TableCell className="font-medium">{spec.user.name}</TableCell>
                          <TableCell>{spec.user.email}</TableCell>
                          <TableCell>{spec.profile?.specialty || '-'}</TableCell>
                          <TableCell>{spec.profile?.clinicName || '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Przypisania Specjalistów</CardTitle>
                  <CardDescription>Zarządzaj przypisaniami specjalistów do pacjentów</CardDescription>
                </div>
                <Button onClick={() => setAssignmentDialogOpen(true)} data-testid="button-add-assignment">
                  <UserCheck className="mr-2 h-4 w-4" />
                  Dodaj Przypisanie
                </Button>
              </CardHeader>
              <CardContent>
                {assignmentsLoading ? (
                  <LoadingSpinner />
                ) : assignments.length === 0 ? (
                  <EmptyState message="Brak przypisań specjalistów" />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dziecko</TableHead>
                        <TableHead>Specjalista</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[80px]">Akcje</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assignments.map((assignment: SpecialistAssignment) => {
                        const child = childrenMap.get(assignment.childId);
                        const specialist = specialistsMap.get(assignment.specialistId);
                        return (
                          <TableRow key={assignment.id} data-testid={`row-assignment-${assignment.id}`}>
                            <TableCell className="font-medium">{child ? `${child.firstName} ${child.lastName}` : '-'}</TableCell>
                            <TableCell>{specialist ? specialist.user.name : '-'}</TableCell>
                            <TableCell>
                              <Badge variant={assignment.isActive ? 'default' : 'secondary'}>
                                {assignment.isActive ? 'Aktywny' : 'Nieaktywny'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => deleteAssignmentMutation.mutate(assignment.id)}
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
        </Tabs>

        <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Dodaj Przypisanie Specjalisty</DialogTitle>
              <DialogDescription>Przypisz specjalistę do dziecka/pacjenta</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Dziecko</Label>
                <Select value={selectedChildId} onValueChange={setSelectedChildId}>
                  <SelectTrigger data-testid="select-child">
                    <SelectValue placeholder="Wybierz dziecko" />
                  </SelectTrigger>
                  <SelectContent>
                    {children.map((child: Child) => (
                      <SelectItem key={child.id} value={String(child.id)}>
                        {child.firstName} {child.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Specjalista</Label>
                <Select value={selectedSpecialistId} onValueChange={setSelectedSpecialistId}>
                  <SelectTrigger data-testid="select-specialist">
                    <SelectValue placeholder="Wybierz specjalistę" />
                  </SelectTrigger>
                  <SelectContent>
                    {specialists.map((spec: SpecialistWithProfile) => (
                      <SelectItem key={spec.user.id} value={String(spec.user.id)}>
                        {spec.user.name} {spec.profile?.specialty ? `(${spec.profile.specialty})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button 
                onClick={handleCreateAssignment} 
                disabled={!selectedChildId || !selectedSpecialistId || createAssignmentMutation.isPending}
                data-testid="button-confirm-assignment"
              >
                {createAssignmentMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Przypisz
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </BaseLayout>
  );
}
