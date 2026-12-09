
import { Button } from "@/components/ui/button";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";

export function ConfirmDialog({ request, onClose, dark }) {
  return (
    <AlertDialog
      open={!!request}
      onOpenChange={(open) => {
        if (!open) onClose(false);
      }}
    >
      <AlertDialogContent className={dark ? "dark" : ""}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Confirm action
          </AlertDialogTitle>

          <AlertDialogDescription>
            {request?.message}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <Button
            variant="outline"
            onClick={() => onClose(false)}
          >
            Cancel
          </Button>

          <Button onClick={() => onClose(true)}>
            Confirm
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
