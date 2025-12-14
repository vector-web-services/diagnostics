import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Link } from 'wouter';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PrivacyPolicy() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['publicSettings'],
    queryFn: api.getPublicSettings,
  });

  const privacyContent = data?.privacy_policy || '';

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="gap-2" data-testid="button-back-home">
              <ArrowLeft className="h-4 w-4" />
              Powrót
            </Button>
          </Link>
        </div>

        <div className="bg-card rounded-lg border p-6 md:p-10">
          <h1 className="text-3xl font-bold mb-6" data-testid="heading-privacy">
            Polityka prywatności
          </h1>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="text-privacy-error">
              Nie udało się załadować polityki prywatności.
            </div>
          ) : !privacyContent ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="text-privacy-empty">
              Polityka prywatności nie została jeszcze skonfigurowana.
            </div>
          ) : (
            <div 
              className="prose prose-sm max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: privacyContent }}
              data-testid="content-privacy"
            />
          )}
        </div>
      </div>
    </div>
  );
}
