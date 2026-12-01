"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function PrimaryButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={cn("dm-primary-button inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-dm-body font-medium transition-colors", className)} />;
}
