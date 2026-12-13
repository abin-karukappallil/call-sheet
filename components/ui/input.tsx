import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        "block min-h-11 w-full min-w-0 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-base font-normal text-ink placeholder:text-neutral-500 disabled:opacity-65 sm:text-sm",
        "hover:border-neutral-500 focus:border-black focus:bg-white aria-invalid:ring-2 aria-invalid:ring-black",
        (type === "date" || type === "time") && "appearance-none text-left tabular-nums",
        className,
      )}
      {...props}
    />
  );
}
