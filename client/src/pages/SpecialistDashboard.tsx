import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { 
  Users, 
  Search, 
  Filter, 
  MoreHorizontal,
  FileText,
  Calendar,
  Loader2,
  MessageSquare,
  Clock,
  CheckCircle2,
  Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import Layout from '@/components/layout/Layout';
import { api, type Child } from '@/lib/api';
import { useRequireAuth } from '@/hooks/useAuth';

export default function SpecialistDashboard() {
  useRequireAuth();
  const [location] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [messageText, setMessageText] = useState('');

  const getCurrentSection = () => {
    if (location === '/specialist' || location === '/specialist/') return 'patients';
    if (location.startsWith('/specialist/schedule')) return 'schedule';
    if (location.startsWith('/specialist/messages')) return 'messages';
    if (location.startsWith('/specialist/reviews')) return 'reviews';
    return 'patients';
  };

  const currentSection = getCurrentSection();

  const { data, isLoading } = useQuery({
    queryKey: ['specialist-children'],
    queryFn: () => api.getSpecialistChildren(),
  });

  const children = data?.children ?? [];

  const filteredPatients = children.filter((child: Child) => 
    child.firstName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    child.lastName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDateOfBirth = (dateOfBirth: string | null | undefined) => {
    if (!dateOfBirth) return 'Brak danych';
    try {
      return format(new Date(dateOfBirth), 'd MMMM yyyy', { locale: pl });
    } catch {
      return dateOfBirth;
    }
  };

  const getSectionTitle = () => {
    switch (currentSection) {
      case 'schedule': return 'Harmonogram';
      case 'messages': return 'Wiadomości';
      case 'reviews': return 'Przegląd Dokumentów';
      default: return 'Portal Specjalisty';
    }
  };

  const getSectionDescription = () => {
    switch (currentSection) {
      case 'schedule': return 'Zarządzaj swoimi konsultacjami i wizytami';
      case 'messages': return 'Komunikacja z rodzicami i innymi specjalistami';
      case 'reviews': return 'Dokumenty oczekujące na przegląd';
      default: return 'Zarządzaj przydzielonymi przypadkami i przeglądami';
    }
  };

  return (
    <Layout currentRole="specialist">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">{getSectionTitle()}</h1>
            <p className="text-muted-foreground mt-1">{getSectionDescription()}</p>
          </div>
          {currentSection === 'patients' && (
            <Button className="shadow-lg shadow-primary/20">
              <Users className="mr-2 h-4 w-4" /> Przypisz Nowego Pacjenta
            </Button>
          )}
        </div>

        {currentSection === 'patients' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Aktywni Pacjenci</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{children.length}</div>
                  <p className="text-xs text-muted-foreground">+2 od zeszłego miesiąca</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Oczekujące Przeglądy</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">5</div>
                  <p className="text-xs text-muted-foreground">Dokumenty oczekujące na zatwierdzenie</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Nadchodzące Konsultacje</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">8</div>
                  <p className="text-xs text-muted-foreground">Zaplanowane na ten tydzień</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-muted">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Moi Pacjenci</CardTitle>
                <CardDescription>Lista dzieci pod Twoją opieką</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Szukaj pacjentów..." 
                    className="pl-9 bg-background" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Button variant="outline" size="icon">
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery ? 'Nie znaleziono pacjentów pasujących do wyszukiwania' : 'Brak przypisanych pacjentów'}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pacjent</TableHead>
                    <TableHead>Etap</TableHead>
                    <TableHead>Diagnoza</TableHead>
                    <TableHead>Ostatnia Aktywność</TableHead>
                    <TableHead className="text-right">Akcje</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatients.map((child: Child) => (
                    <TableRow key={child.id} className="cursor-pointer hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={child.avatar || undefined} />
                            <AvatarFallback>{child.firstName[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{child.firstName} {child.lastName}</div>
                            <div className="text-xs text-muted-foreground">Ur.: {formatDateOfBirth(child.dateOfBirth)}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                          {child.stage || 'Initial'}
                        </Badge>
                      </TableCell>
                      <TableCell>{child.diagnosis || 'W trakcie diagnozy'}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        Wyniki badań przesłane 2 dni temu
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Zobacz Panel</DropdownMenuItem>
                            <DropdownMenuItem>Zleć Badanie</DropdownMenuItem>
                            <DropdownMenuItem>Umów Konsultację</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
