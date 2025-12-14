import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, AlertTriangle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Child } from '@/lib/api';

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

interface ChildCardProps {
  child: Child;
  onEdit: (child: Child) => void;
  onDelete: (child: Child) => void;
}

export default function ChildCard({ child, onEdit, onDelete }: ChildCardProps) {
  const hasPendingDeletion = child.deletionStatus === 'scheduled';

  return (
    <Card className={`bg-gradient-to-br from-primary/5 to-transparent border-primary/20 ${hasPendingDeletion ? 'border-amber-500/50' : ''}`}>
      <CardContent className="p-6">
        {hasPendingDeletion && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-amber-800">
            <Clock className="h-4 w-4" />
            <span className="text-sm">
              Usunięcie zaplanowane na {child.deletionScheduledFor 
                ? format(new Date(child.deletionScheduledFor), 'd MMMM yyyy', { locale: pl })
                : 'wkrótce'}
            </span>
          </div>
        )}
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <Avatar className="h-20 w-20 border-4 border-background shadow-lg">
            <AvatarImage src={child.avatar || undefined} />
            <AvatarFallback className="text-xl">{child.firstName[0]}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold font-heading">{child.firstName} {child.lastName}</h2>
              {child.stage && (
                <Badge variant="outline" className="bg-background/50 backdrop-blur-sm">
                  Etap: {translateCategory(child.stage)}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(child)}
                data-testid="btn-edit-child"
                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(child)}
                data-testid="btn-delete-child"
                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-sm">
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider">Data Urodzenia</span>
                <span className="font-medium">
                  {child.dateOfBirth 
                    ? format(new Date(child.dateOfBirth), 'd MMMM yyyy', { locale: pl })
                    : 'Nie podano'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider">Diagnoza</span>
                <span className="font-medium">{child.diagnosis || 'Brak diagnozy'}</span>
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
  );
}
