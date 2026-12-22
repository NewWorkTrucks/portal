"use client";

import TwoFactorSetup from "@/components/auth/two-factor-setup";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type TwoFactorSetupDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onDone: () => void;
};

export default function TwoFactorSetupDialog({ isOpen, onOpenChange, onDone }: TwoFactorSetupDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set up two-factor sign-in</DialogTitle>
          <DialogDescription>
            From then on you sign in with your password and a code from your phone. Other computers you&rsquo;re signed
            in on will be signed out.
          </DialogDescription>
        </DialogHeader>
        {isOpen && <TwoFactorSetup cancelLabel="Cancel" onDone={onDone} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
