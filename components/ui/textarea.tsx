import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block min-h-16 w-full min-w-0 resize-y rounded-lg border border-line bg-[#fafbf9] px-3 py-2 text-base font-normal text-ink placeholder:text-[#697870] disabled:opacity-65 sm:text-sm",
        "hover:border-[#a1b3a4] focus:border-[#578168] focus:bg-white aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
