import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

interface AddChildDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firstName: string;
  setFirstName: (value: string) => void;
  lastName: string;
  setLastName: (value: string) => void;
  dateOfBirth: string;
  setDateOfBirth: (value: string) => void;
  onSubmit: () => void;
  isPending: boolean;
}

export default function AddChildDialog({
  open,
  onOpenChange,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  dateOfBirth,
  setDateOfBirth,
  onSubmit,
  isPending,
}: AddChildDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]" data-testid="dialog-add-child">
        <DialogHeader>
          <DialogTitle>Dodaj dziecko</DialogTitle>
          <DialogDescription>
            Wprowadź dane dziecka, aby dodać je do swojego konta.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="newChildFirstName">Imię *</Label>
            <Input
              id="newChildFirstName"
              data-testid="input-child-firstname"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="np. Jan"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="newChildLastName">Nazwisko *</Label>
            <Input
              id="newChildLastName"
              data-testid="input-child-lastname"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="np. Kowalski"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="newChildDateOfBirth">Data urodzenia</Label>
            <Input
              id="newChildDateOfBirth"
              type="date"
              data-testid="input-child-dob"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="btn-cancel-add-child"
          >
            Anuluj
          </Button>
          <Button
            onClick={onSubmit}
            disabled={isPending || !firstName.trim() || !lastName.trim()}
            data-testid="btn-save-add-child"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Dodawanie...
              </>
            ) : (
              'Dodaj'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
