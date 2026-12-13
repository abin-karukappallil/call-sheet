import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        "block min-h-11 w-full min-w-0 rounded-lg border border-line bg-[#fafbf9] px-3 py-2 text-base font-normal text-ink placeholder:text-[#697870] disabled:opacity-65 sm:text-sm",
        "hover:border-[#a1b3a4] focus:border-[#578168] focus:bg-white aria-invalid:border-danger",
        (type === "date" || type === "time") && "appearance-none text-left tabular-nums",
        className,
      )}
      {...props}
    />
  );
}
