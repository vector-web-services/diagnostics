import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Send, CheckCircle, Mail } from 'lucide-react';

interface ContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ContactDialog({ open, onOpenChange }: ContactDialogProps) {
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const { data: settingsData } = useQuery({
    queryKey: ['publicSettings'],
    queryFn: api.getPublicSettings,
    enabled: open,
  });

  const supportEmail = settingsData?.support_email;
  const privacyPolicyUrl = settingsData?.privacy_policy;

  const submitMutation = useMutation({
    mutationFn: (data: { email: string; subject: string; message: string }) => 
      api.submitContactForm(data),
    onSuccess: () => {
      setSubmitted(true);
      setTimeout(() => {
        onOpenChange(false);
        setSubmitted(false);
        setEmail('');
        setSubject('');
        setMessage('');
      }, 2000);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !message) return;
    submitMutation.mutate({ email, subject, message });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-contact">
        <DialogHeader>
          <DialogTitle>Kontakt z Pomocą</DialogTitle>
          <DialogDescription>
            {supportEmail ? (
              <span className="flex items-center gap-1">
                <Mail className="h-3 w-3" />
                <span>Kontakt: {supportEmail}</span>
              </span>
            ) : (
              "Wyślij nam wiadomość, a odpowiemy najszybciej jak to możliwe."
            )}
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
            <p className="text-lg font-medium">Wiadomość wysłana!</p>
            <p className="text-muted-foreground">Dziękujemy za kontakt.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contact-email">Twój email</Label>
              <Input
                id="contact-email"
                type="email"
                placeholder="twoj@email.pl"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-contact-email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact-subject">Temat</Label>
              <Input
                id="contact-subject"
                placeholder="W czym możemy pomóc?"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                data-testid="input-contact-subject"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact-message">Wiadomość</Label>
              <Textarea
                id="contact-message"
                placeholder="Opisz swoje pytanie lub problem..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                required
                data-testid="textarea-contact-message"
              />
            </div>

            <div className="text-sm text-muted-foreground">
              Wysyłając wiadomość, akceptujesz naszą{' '}
              {privacyPolicyUrl ? (
                <a 
                  href={privacyPolicyUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-primary hover:underline" 
                  data-testid="link-privacy"
                >
                  Politykę prywatności
                </a>
              ) : (
                <span className="text-muted-foreground/70" data-testid="link-privacy">
                  Politykę prywatności
                </span>
              )}
              .
            </div>

            <Button
              type="submit"
              className="w-full gap-2"
              disabled={submitMutation.isPending || !email || !message}
              data-testid="button-submit-contact"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Wysyłanie...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Wyślij
                </>
              )}
            </Button>

            {submitMutation.isError && (
              <p className="text-sm text-destructive text-center" data-testid="text-contact-error">
                Wystąpił błąd podczas wysyłania wiadomości. Spróbuj ponownie.
              </p>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
