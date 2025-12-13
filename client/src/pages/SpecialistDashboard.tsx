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
  Send,
  Video
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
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

  const mockSchedule = [
    { id: 1, patientName: 'Piotr Nowak', time: '10:00', date: '2025-12-14', type: 'Konsultacja kontrolna', status: 'upcoming' },
    { id: 2, patientName: 'Zofia Nowak', time: '11:30', date: '2025-12-14', type: 'Omówienie wyników', status: 'upcoming' },
    { id: 3, patientName: 'Anna Kowalska', time: '14:00', date: '2025-12-15', type: 'Pierwsza wizyta', status: 'upcoming' },
    { id: 4, patientName: 'Tomasz Wiśniewski', time: '09:00', date: '2025-12-13', type: 'Konsultacja', status: 'completed' },
  ];

  const mockMessages = [
    { id: 1, from: 'Maria Nowak', avatar: '', message: 'Dziękuję za przesłanie wyników. Czy mogę zapytać o...', time: '2 godz. temu', unread: true },
    { id: 2, from: 'Jan Kowalski', avatar: '', message: 'Termin wizyty jest dla nas odpowiedni.', time: '5 godz. temu', unread: true },
    { id: 3, from: 'Anna Wiśniewska', avatar: '', message: 'Proszę o informację kiedy będą gotowe wyniki.', time: 'wczoraj', unread: false },
  ];

  const mockReviews = [
    { id: 1, patientName: 'Piotr Nowak', documentType: 'Wyniki badań krwi', uploadedAt: '2025-12-12', status: 'pending' },
    { id: 2, patientName: 'Zofia Nowak', documentType: 'Raport neurologiczny', uploadedAt: '2025-12-11', status: 'pending' },
    { id: 3, patientName: 'Anna Kowalska', documentType: 'Historia medyczna', uploadedAt: '2025-12-10', status: 'pending' },
    { id: 4, patientName: 'Tomasz Wiśniewski', documentType: 'Wyniki EEG', uploadedAt: '2025-12-09', status: 'reviewed' },
  ];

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
                        data-testid="input-search-patients"
                      />
                    </div>
                    <Button variant="outline" size="icon" data-testid="btn-filter">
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
                        <TableRow key={child.id} className="cursor-pointer hover:bg-muted/30" data-testid={`row-patient-${child.id}`}>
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
                                <Button variant="ghost" size="icon" data-testid={`btn-actions-${child.id}`}>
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
          </>
        )}

        {currentSection === 'schedule' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Nadchodzące wizyty</CardTitle>
                  <CardDescription>Twoje zaplanowane konsultacje</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockSchedule.filter(s => s.status === 'upcoming').map((appointment) => (
                      <div key={appointment.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors" data-testid={`card-appointment-${appointment.id}`}>
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-full bg-primary/10 text-primary">
                            <Calendar className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="font-medium" data-testid={`text-patient-name-${appointment.id}`}>{appointment.patientName}</div>
                            <div className="text-sm text-muted-foreground">{appointment.type}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium" data-testid={`text-appointment-time-${appointment.id}`}>{appointment.time}</div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(appointment.date), 'd MMM', { locale: pl })}
                          </div>
                        </div>
                        <Button size="sm" variant="outline" className="ml-4" data-testid={`btn-join-${appointment.id}`}>
                          <Video className="h-4 w-4 mr-2" /> Dołącz
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Historia wizyt</CardTitle>
                  <CardDescription>Ostatnie zakończone konsultacje</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockSchedule.filter(s => s.status === 'completed').map((appointment) => (
                      <div key={appointment.id} className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-full bg-green-100 text-green-600">
                            <CheckCircle2 className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="font-medium">{appointment.patientName}</div>
                            <div className="text-sm text-muted-foreground">{appointment.type}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-muted-foreground">{appointment.time}</div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(appointment.date), 'd MMM', { locale: pl })}
                          </div>
                        </div>
                      </div>
                    ))}
                    {mockSchedule.filter(s => s.status === 'completed').length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        Brak zakończonych wizyt
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {currentSection === 'messages' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Konwersacje</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                  {mockMessages.map((msg) => (
                    <button
                      key={msg.id}
                      className="w-full p-4 text-left hover:bg-muted/50 border-b transition-colors flex items-start gap-3"
                      data-testid={`btn-conversation-${msg.id}`}
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{msg.from[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-medium" data-testid={`text-sender-${msg.id}`}>{msg.from}</span>
                          <span className="text-xs text-muted-foreground">{msg.time}</span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate" data-testid={`text-message-preview-${msg.id}`}>{msg.message}</p>
                      </div>
                      {msg.unread && (
                        <div className="h-2 w-2 rounded-full bg-primary mt-2" data-testid={`indicator-unread-${msg.id}`} />
                      )}
                    </button>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="border-b">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback>M</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">Maria Nowak</CardTitle>
                    <CardDescription>Rodzic - Piotr Nowak</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[380px] p-4">
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>M</AvatarFallback>
                      </Avatar>
                      <div className="bg-muted rounded-2xl rounded-tl-none p-3 max-w-[80%]">
                        <p className="text-sm">Dziękuję za przesłanie wyników. Czy mogę zapytać o zalecenia dotyczące diety?</p>
                        <span className="text-xs text-muted-foreground mt-1 block">10:30</span>
                      </div>
                    </div>
                    <div className="flex gap-3 flex-row-reverse">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>S</AvatarFallback>
                      </Avatar>
                      <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-none p-3 max-w-[80%]">
                        <p className="text-sm">Oczywiście, przygotowałem szczegółowe zalecenia. Proszę sprawdzić załączony dokument.</p>
                        <span className="text-xs text-primary-foreground/70 mt-1 block">10:45</span>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Napisz wiadomość..." 
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      className="flex-1"
                      data-testid="input-message"
                    />
                    <Button data-testid="btn-send-message">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {currentSection === 'reviews' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Dokumenty do przeglądu</CardTitle>
                  <CardDescription>Przesłane przez rodziców dokumenty oczekujące na Twoją ocenę</CardDescription>
                </div>
                <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                  {mockReviews.filter(r => r.status === 'pending').length} oczekujące
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pacjent</TableHead>
                    <TableHead>Typ dokumentu</TableHead>
                    <TableHead>Data przesłania</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Akcje</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockReviews.map((review) => (
                    <TableRow key={review.id} data-testid={`row-review-${review.id}`}>
                      <TableCell className="font-medium">{review.patientName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {review.documentType}
                        </div>
                      </TableCell>
                      <TableCell>{format(new Date(review.uploadedAt), 'd MMM yyyy', { locale: pl })}</TableCell>
                      <TableCell>
                        {review.status === 'pending' ? (
                          <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-200">
                            <Clock className="h-3 w-3 mr-1" /> Oczekujące
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Sprawdzone
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant={review.status === 'pending' ? 'default' : 'outline'} data-testid={`btn-review-${review.id}`}>
                          {review.status === 'pending' ? 'Przejrzyj' : 'Zobacz'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
