import { useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ShieldCheck, User, Users, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import generatedImage from '@assets/generated_images/soft_abstract_calming_blue_and_teal_gradient_background.png';

export default function Login() {
  const [_, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (role: string) => {
    setIsLoading(true);
    setTimeout(() => {
      if (role === 'parent') setLocation('/dashboard');
      else if (role === 'specialist') setLocation('/specialist');
      else if (role === 'admin') setLocation('/admin');
    }, 800);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-background">
      {/* Background Image */}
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
          <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">CareCompass</h1>
          <p className="text-muted-foreground mt-2">Unified diagnostics portal for autism care</p>
        </div>

        <Card className="border-muted shadow-xl backdrop-blur-md bg-card/90">
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>Sign in to access your dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="parent" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="parent">Parent</TabsTrigger>
                <TabsTrigger value="specialist">Specialist</TabsTrigger>
                <TabsTrigger value="admin">Admin</TabsTrigger>
              </TabsList>
              
              <TabsContent value="parent">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-parent">Email</Label>
                    <Input id="email-parent" placeholder="parent@example.com" defaultValue="sarah.miller@example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password-parent">Password</Label>
                    <Input id="password-parent" type="password" />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => handleLogin('parent')}
                    disabled={isLoading}
                    data-testid="btn-login-parent"
                  >
                    {isLoading ? "Signing in..." : "Sign In as Parent"}
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="specialist">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-spec">Email</Label>
                    <Input id="email-spec" placeholder="dr.name@clinic.com" defaultValue="dr.chen@clinic.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password-spec">Password</Label>
                    <Input id="password-spec" type="password" />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => handleLogin('specialist')}
                    disabled={isLoading}
                    data-testid="btn-login-specialist"
                  >
                     {isLoading ? "Signing in..." : "Sign In as Specialist"}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="admin">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-admin">Email</Label>
                    <Input id="email-admin" placeholder="admin@portal.com" defaultValue="admin@portal.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password-admin">Password</Label>
                    <Input id="password-admin" type="password" />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => handleLogin('admin')}
                    disabled={isLoading}
                    data-testid="btn-login-admin"
                  >
                     {isLoading ? "Signing in..." : "Sign In as Admin"}
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter className="flex justify-center border-t p-4 bg-muted/30">
            <p className="text-xs text-muted-foreground">
              Secure HIPAA-Compliant Portal
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}
