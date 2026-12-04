import { toast } from "svelte-sonner";

export type ToastVariant = "success" | "error" | "info";

export function showToast(
  message: string,
  variant: ToastVariant = "info"
): void {
  if (variant === "success") toast.success(message);
  else if (variant === "error") {
    toast.error(message, { duration: Number.POSITIVE_INFINITY });
  } else toast(message);
}
