import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block min-h-16 w-full min-w-0 resize-y rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-base font-normal text-ink placeholder:text-neutral-500 disabled:opacity-65 sm:text-sm",
        "hover:border-neutral-500 focus:border-black focus:bg-white aria-invalid:ring-2 aria-invalid:ring-black",
        className,
      )}
      {...props}
    />
  );
}
