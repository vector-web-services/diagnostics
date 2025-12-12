import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import generatedImage from '@assets/generated_images/soft_abstract_calming_blue_and_teal_gradient_background.png';

export default function Login() {
  const { login, loginError, isLoggingIn } = useAuth();
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  
  const [parentEmail, setParentEmail] = useState('');
  const [parentPassword, setParentPassword] = useState('');
  
  const [specialistEmail, setSpecialistEmail] = useState('');
  const [specialistPassword, setSpecialistPassword] = useState('');
  
  const [conciergeEmail, setConciergeEmail] = useState('');
  const [conciergePassword, setConciergePassword] = useState('');
  
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const handleLogin = (email: string, password: string) => {
    login({ email, password });
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-background">
      <div className="absolute inset-0 z-0">
        <img 
          src={generatedImage} 
          alt="Background" 
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4 shadow-sm backdrop-blur-sm border border-primary/20">
            <div className="h-6 w-6 rounded-full bg-primary" />
          </div>
          <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">ASD Diagnostics Portal</h1>
          <p className="text-muted-foreground mt-2">Zintegrowany portal diagnostyki i terapii autyzmu</p>
        </div>

        <Card className="border-muted shadow-xl backdrop-blur-md bg-card/90">
          <CardHeader>
            <CardTitle>Witaj ponownie</CardTitle>
            <CardDescription>Zaloguj się, aby uzyskać dostęp do panelu</CardDescription>
          </CardHeader>
          <CardContent>
            {loginError && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{loginError}</AlertDescription>
              </Alert>
            )}
            
            {showAdminLogin ? (
              <form onSubmit={(e) => { e.preventDefault(); handleLogin(adminEmail, adminPassword); }} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-admin">Email</Label>
                  <Input 
                    id="email-admin" 
                    type="email"
                    placeholder="admin@portal.com" 
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    data-testid="input-email-admin"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-admin">Hasło</Label>
                  <Input 
                    id="password-admin" 
                    type="password" 
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    data-testid="input-password-admin"
                  />
                </div>
                <Button 
                  type="submit"
                  className="w-full" 
                  disabled={isLoggingIn}
                  data-testid="btn-login-admin"
                >
                   {isLoggingIn ? "Logowanie..." : "Zaloguj jako Administrator"}
                </Button>
              </form>
            ) : (
              <Tabs defaultValue="parent" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="parent">Rodzic</TabsTrigger>
                  <TabsTrigger value="specialist">Specjalista</TabsTrigger>
                  <TabsTrigger value="concierge">Concierge</TabsTrigger>
                </TabsList>
                
                <TabsContent value="parent">
                  <form onSubmit={(e) => { e.preventDefault(); handleLogin(parentEmail, parentPassword); }} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email-parent">Email</Label>
                      <Input 
                        id="email-parent" 
                        type="email"
                        placeholder="rodzic@example.com" 
                        value={parentEmail}
                        onChange={(e) => setParentEmail(e.target.value)}
                        data-testid="input-email-parent"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password-parent">Hasło</Label>
                      <Input 
                        id="password-parent" 
                        type="password" 
                        value={parentPassword}
                        onChange={(e) => setParentPassword(e.target.value)}
                        data-testid="input-password-parent"
                      />
                    </div>
                    <Button 
                      type="submit"
                      className="w-full" 
                      disabled={isLoggingIn}
                      data-testid="btn-login-parent"
                    >
                      {isLoggingIn ? "Logowanie..." : "Zaloguj jako Rodzic"}
                    </Button>
                  </form>
                </TabsContent>
                
                <TabsContent value="specialist">
                  <form onSubmit={(e) => { e.preventDefault(); handleLogin(specialistEmail, specialistPassword); }} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email-spec">Email</Label>
                      <Input 
                        id="email-spec" 
                        type="email"
                        placeholder="dr.nazwisko@klinika.com" 
                        value={specialistEmail}
                        onChange={(e) => setSpecialistEmail(e.target.value)}
                        data-testid="input-email-specialist"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password-spec">Hasło</Label>
                      <Input 
                        id="password-spec" 
                        type="password" 
                        value={specialistPassword}
                        onChange={(e) => setSpecialistPassword(e.target.value)}
                        data-testid="input-password-specialist"
                      />
                    </div>
                    <Button 
                      type="submit"
                      className="w-full" 
                      disabled={isLoggingIn}
                      data-testid="btn-login-specialist"
                    >
                       {isLoggingIn ? "Logowanie..." : "Zaloguj jako Specjalista"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="concierge">
                  <form onSubmit={(e) => { e.preventDefault(); handleLogin(conciergeEmail, conciergePassword); }} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email-concierge">Email</Label>
                      <Input 
                        id="email-concierge" 
                        type="email"
                        placeholder="concierge@portal.com" 
                        value={conciergeEmail}
                        onChange={(e) => setConciergeEmail(e.target.value)}
                        data-testid="input-email-concierge"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password-concierge">Hasło</Label>
                      <Input 
                        id="password-concierge" 
                        type="password" 
                        value={conciergePassword}
                        onChange={(e) => setConciergePassword(e.target.value)}
                        data-testid="input-password-concierge"
                      />
                    </div>
                    <Button 
                      type="submit"
                      className="w-full" 
                      disabled={isLoggingIn}
                      data-testid="btn-login-concierge"
                    >
                       {isLoggingIn ? "Logowanie..." : "Zaloguj jako Concierge"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
          <CardFooter className="flex justify-center border-t p-4 bg-muted/30">
            <p className="text-xs text-muted-foreground">
              Bezpieczny Portal Zgodny z RODO/HIPAA
            </p>
          </CardFooter>
        </Card>

        <div className="mt-12 text-center">
          <button 
            onClick={() => setShowAdminLogin(!showAdminLogin)}
            className="text-xs text-muted-foreground/30 hover:text-muted-foreground/50 transition-colors px-4 py-2"
            data-testid="link-admin-login"
          >
            {showAdminLogin ? '← Powrót do logowania' : 'Panel administracyjny'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
