import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Trash2, Clock, XCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Child, ChildDeletionInfo, api } from '@/lib/api';

interface DeleteChildDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  child: Child | null;
  onDeleted: () => void;
  onUpdated: () => void;
}

export default function DeleteChildDialog({ open, onOpenChange, child, onDeleted, onUpdated }: DeleteChildDialogProps) {
  const [deletionInfo, setDeletionInfo] = useState<ChildDeletionInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && child) {
      setLoading(true);
      setError(null);
      api.checkChildCanDelete(child.id)
        .then(info => setDeletionInfo(info))
        .catch(err => setError('Nie udało się sprawdzić statusu'))
        .finally(() => setLoading(false));
    } else {
      setDeletionInfo(null);
    }
  }, [open, child]);

  const handleImmediateDelete = async () => {
    if (!child) return;
    setActionLoading(true);
    try {
      await api.deleteChild(child.id);
      onDeleted();
      onOpenChange(false);
    } catch (err) {
      setError('Nie udało się usunąć dziecka');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestDeletion = async () => {
    if (!child) return;
    setActionLoading(true);
    try {
      await api.requestChildDeletion(child.id);
      onUpdated();
      onOpenChange(false);
    } catch (err) {
      setError('Nie udało się zaplanować usunięcia');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelDeletion = async () => {
    if (!child) return;
    setActionLoading(true);
    try {
      await api.cancelChildDeletion(child.id);
      onUpdated();
      onOpenChange(false);
    } catch (err) {
      setError('Nie udało się anulować usunięcia');
    } finally {
      setActionLoading(false);
    }
  };

  if (!child) return null;

  const hasPendingDeletion = child.deletionStatus === 'scheduled';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {hasPendingDeletion ? (
              <><Clock className="h-5 w-5 text-amber-500" /> Zaplanowane usunięcie</>
            ) : (
              <><AlertTriangle className="h-5 w-5 text-destructive" /> Usuń dziecko</>
            )}
          </DialogTitle>
          <DialogDescription>
            {child.firstName} {child.lastName}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : hasPendingDeletion ? (
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                Usunięcie tego dziecka wraz z całą historią zostało zaplanowane na{' '}
                <strong>
                  {child.deletionScheduledFor 
                    ? format(new Date(child.deletionScheduledFor), 'd MMMM yyyy', { locale: pl })
                    : 'wkrótce'}
                </strong>.
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Możesz anulować to żądanie, jeśli zmienisz zdanie.
            </p>
          </div>
        ) : deletionInfo?.canDeleteImmediately ? (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                To dziecko nie ma żadnej historii (dokumentów, badań, wiadomości, konsultacji).
                Możesz je usunąć natychmiast.
              </p>
            </div>
            <p className="text-sm text-destructive font-medium">
              Ta operacja jest nieodwracalna!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 mb-2">
                To dziecko ma historię w systemie:
              </p>
              <ul className="text-xs text-blue-700 space-y-1">
                {deletionInfo && deletionInfo.details.documents > 0 && (
                  <li>• Dokumenty: {deletionInfo.details.documents}</li>
                )}
                {deletionInfo && deletionInfo.details.labTests > 0 && (
                  <li>• Badania: {deletionInfo.details.labTests}</li>
                )}
                {deletionInfo && deletionInfo.details.messages > 0 && (
                  <li>• Wiadomości: {deletionInfo.details.messages}</li>
                )}
                {deletionInfo && deletionInfo.details.consultations > 0 && (
                  <li>• Konsultacje: {deletionInfo.details.consultations}</li>
                )}
                {deletionInfo && deletionInfo.details.timeline > 0 && (
                  <li>• Wpisy na osi czasu: {deletionInfo.details.timeline}</li>
                )}
                {deletionInfo && deletionInfo.details.assignments > 0 && (
                  <li>• Przypisania specjalistów: {deletionInfo.details.assignments}</li>
                )}
              </ul>
            </div>
            <p className="text-sm text-muted-foreground">
              Zgodnie z RODO, usunięcie zostanie zaplanowane na <strong>30 dni</strong> od teraz.
              W tym czasie możesz anulować żądanie.
            </p>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={actionLoading}>
            Anuluj
          </Button>
          {hasPendingDeletion ? (
            <Button 
              variant="outline" 
              onClick={handleCancelDeletion} 
              disabled={actionLoading}
              data-testid="btn-cancel-deletion"
            >
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
              Anuluj usunięcie
            </Button>
          ) : deletionInfo?.canDeleteImmediately ? (
            <Button 
              variant="destructive" 
              onClick={handleImmediateDelete} 
              disabled={actionLoading}
              data-testid="btn-confirm-delete"
            >
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Usuń teraz
            </Button>
          ) : (
            <Button 
              variant="destructive" 
              onClick={handleRequestDeletion} 
              disabled={actionLoading || loading}
              data-testid="btn-request-deletion"
            >
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Clock className="h-4 w-4 mr-2" />}
              Zaplanuj usunięcie
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
