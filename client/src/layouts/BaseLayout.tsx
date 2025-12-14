import { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  FlaskConical, 
  MessageSquare, 
  Calendar, 
  Settings, 
  LogOut,
  Bell,
  Menu,
  ChevronDown,
  UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import ContactDialog from '@/components/ContactDialog';
import AppLogo from '@/components/ui/AppLogo';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { MOCK_USERS, UserRole } from '@/lib/mockData';
import { cn } from '@/lib/utils';

interface BaseLayoutProps {
  children: React.ReactNode;
  currentRole?: UserRole;
}

export default function BaseLayout({ children, currentRole = 'parent' }: BaseLayoutProps) {
  const [location, setLocation] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [contactDialogOpen, setContactDialogOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState(MOCK_USERS.find(u => u.role === currentRole) || MOCK_USERS[0]);

  const handleRoleChange = (role: UserRole) => {
    const newUser = MOCK_USERS.find(u => u.role === role);
    if (newUser) {
      setCurrentUser(newUser);
      if (role === 'parent') setLocation('/dashboard');
      else if (role === 'specialist') setLocation('/specialist');
      else if (role === 'concierge') setLocation('/concierge');
      else if (role === 'admin') setLocation('/admin');
    }
  };

  const navItems = {
    parent: [
      { icon: LayoutDashboard, label: 'Przegląd', href: '/dashboard' },
      { icon: Users, label: 'Profil Dziecka', href: '/dashboard/profile' },
      { icon: FileText, label: 'Dokumenty', href: '/dashboard/documents' },
      { icon: FlaskConical, label: 'Badania Lab.', href: '/dashboard/labs' },
      { icon: MessageSquare, label: 'Wiadomości', href: '/dashboard/messages' },
      { icon: Calendar, label: 'Konsultacje', href: '/dashboard/schedule' },
    ],
    specialist: [
      { icon: Users, label: 'Moi Pacjenci', href: '/specialist' },
      { icon: Calendar, label: 'Harmonogram', href: '/specialist/schedule' },
      { icon: MessageSquare, label: 'Wiadomości', href: '/specialist/messages' },
      { icon: FileText, label: 'Przegląd Dok.', href: '/specialist/reviews' },
    ],
    admin: [
      { icon: LayoutDashboard, label: 'Przegląd', href: '/admin' },
      { icon: Users, label: 'Użytkownicy', href: '/admin/users' },
      { icon: FlaskConical, label: 'Katalog Badań', href: '/admin/catalog' },
      { icon: Settings, label: 'Ustawienia', href: '/admin/settings' },
    ],
    concierge: [
      { icon: LayoutDashboard, label: 'Przegląd', href: '/concierge' },
      { icon: Users, label: 'Użytkownicy', href: '/concierge/users' },
      { icon: UserCheck, label: 'Przypisania', href: '/concierge/assignments' },
    ]
  };

  const currentNav = navItems[currentUser.role as keyof typeof navItems] || navItems.parent;

  const SidebarContent = () => (
    <div className="flex h-full flex-col gap-4">
      <div className="flex h-16 items-center border-b px-6">
        <AppLogo size="sm" />
      </div>
      <div className="flex-1 px-4 py-4">
        <nav className="flex flex-col gap-1">
          {currentNav.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <button
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-sm" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="border-t p-4">
        <div className="rounded-lg bg-muted/50 p-4">
          <h4 className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Szybkie Akcje</h4>
          <Button 
            size="sm" 
            variant="outline" 
            className="w-full justify-start gap-2 bg-background"
            onClick={() => setContactDialogOpen(true)}
            data-testid="button-contact-support"
          >
            <MessageSquare className="h-3 w-3" />
            Kontakt z Pomocą
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background font-sans">
      <div className="lg:hidden flex h-16 items-center justify-between border-b bg-card px-4">
        <AppLogo size="sm" />
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] min-h-screen">
        <div className="hidden border-r bg-card lg:block">
          <SidebarContent />
        </div>

        <div className="flex flex-col">
          <header className="flex h-16 items-center justify-between border-b bg-card px-6 lg:px-10">
            <div className="font-medium text-muted-foreground">
              {currentUser.role === 'parent' && "Panel Rodzica"}
              {currentUser.role === 'specialist' && "Portal Specjalisty"}
              {currentUser.role === 'concierge' && "Panel Concierge"}
              {currentUser.role === 'admin' && "Administracja"}
            </div>
            
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
                <Bell className="h-5 w-5" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive ring-2 ring-card" />
              </Button>
              
              <div className="h-6 w-px bg-border" />
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-3 outline-none">
                    <div className="text-right hidden sm:block">
                      <div className="text-sm font-medium leading-none">{currentUser.name}</div>
                      <div className="text-xs text-muted-foreground capitalize mt-1">
                        {currentUser.role === 'parent' ? 'Rodzic' : 
                         currentUser.role === 'specialist' ? 'Specjalista' : 
                         currentUser.role === 'concierge' ? 'Concierge' :
                         currentUser.role === 'admin' ? 'Administrator' : currentUser.role}
                      </div>
                    </div>
                    <Avatar className="h-9 w-9 border-2 border-background ring-2 ring-muted">
                      <AvatarImage src={currentUser.avatar} />
                      <AvatarFallback>U</AvatarFallback>
                    </Avatar>
                    <ChevronDown className="h-4 w-4 text-muted-foreground opacity-50" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Moje Konto</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleRoleChange('parent')}>
                    Przełącz na Rodzica
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleRoleChange('specialist')}>
                    Przełącz na Specjalistę
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleRoleChange('concierge')}>
                    Przełącz na Concierge
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleRoleChange('admin')}>
                    Przełącz na Admina
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <Link href="/">
                    <DropdownMenuItem className="text-destructive focus:text-destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      Wyloguj się
                    </DropdownMenuItem>
                  </Link>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          
          <main className="flex-1 bg-secondary/30 p-4 lg:p-10 overflow-y-auto">
            <div className="mx-auto max-w-6xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              {children}
            </div>
          </main>
        </div>
      </div>

      <ContactDialog open={contactDialogOpen} onOpenChange={setContactDialogOpen} />
    </div>
  );
}
