"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DangerButton, SecondaryButton } from "@/components/shared/form";

/**
 * Controlled confirmation dialog. `onConfirm` should return an action
 * result ({ ok } | { error }); errors are shown as a toast.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  successMessage,
  onConfirm,
  children,
}) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    const result = await onConfirm();
    setLoading(false);
    if (result?.error) {
      toast.error(result.error);
      return;
    }
    if (successMessage) toast.success(successMessage);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
          {description && <DialogDescription className="text-sm">{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <SecondaryButton onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </SecondaryButton>
          <DangerButton type="button" loading={loading} onClick={handleConfirm}>
            {confirmLabel}
          </DangerButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}
