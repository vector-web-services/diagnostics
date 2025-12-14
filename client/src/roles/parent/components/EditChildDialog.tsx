import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Camera } from 'lucide-react';

interface EditChildDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firstName: string;
  setFirstName: (value: string) => void;
  lastName: string;
  setLastName: (value: string) => void;
  dateOfBirth: string;
  setDateOfBirth: (value: string) => void;
  avatarPreview: string | null;
  onAvatarChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
  onClose: () => void;
  isPending: boolean;
}

export default function EditChildDialog({
  open,
  onOpenChange,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  dateOfBirth,
  setDateOfBirth,
  avatarPreview,
  onAvatarChange,
  onSubmit,
  onClose,
  isPending,
}: EditChildDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-[425px]" data-testid="dialog-edit-child">
        <DialogHeader>
          <DialogTitle>Edytuj dane dziecka</DialogTitle>
          <DialogDescription>
            Zaktualizuj dane dziecka lub dodaj zdjęcie profilowe.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="flex justify-center">
            <div className="relative">
              <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                <AvatarImage src={avatarPreview || undefined} />
                <AvatarFallback className="text-2xl">
                  {firstName ? firstName[0] : '?'}
                </AvatarFallback>
              </Avatar>
              <label 
                htmlFor="avatar-upload" 
                className="absolute bottom-0 right-0 p-1.5 bg-primary text-primary-foreground rounded-full cursor-pointer hover:bg-primary/90 transition-colors"
                data-testid="btn-avatar-upload"
              >
                <Camera className="h-4 w-4" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onAvatarChange}
                  data-testid="input-avatar-file"
                />
              </label>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="editChildFirstName">Imię *</Label>
            <Input
              id="editChildFirstName"
              data-testid="input-edit-child-firstname"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="np. Jan"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="editChildLastName">Nazwisko *</Label>
            <Input
              id="editChildLastName"
              data-testid="input-edit-child-lastname"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="np. Kowalski"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="editChildDateOfBirth">Data urodzenia</Label>
            <Input
              id="editChildDateOfBirth"
              type="date"
              data-testid="input-edit-child-dob"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            data-testid="btn-cancel-edit-child"
          >
            Anuluj
          </Button>
          <Button
            onClick={onSubmit}
            disabled={isPending || !firstName.trim() || !lastName.trim()}
            data-testid="btn-save-edit-child"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Zapisywanie...
              </>
            ) : (
              'Zapisz'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
