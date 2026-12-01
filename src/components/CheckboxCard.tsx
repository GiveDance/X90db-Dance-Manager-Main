"use client";

import { useId, type ReactNode } from "react";
import { Checkbox } from "./Checkbox";
import { cn } from "@/lib/cn";

interface CheckboxCardProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description: string;
  icon: ReactNode;
  children?: ReactNode;
}

export function CheckboxCard({ checked, onChange, label, description, icon, children }: CheckboxCardProps) {
  const controlId = useId();
  const descriptionId = useId();
  return (
    <section className={cn("overflow-hidden rounded-dm-input border bg-dm-panel", checked ? "border-dm-accent/40" : "border-dm-border")}>
      <label htmlFor={controlId} className={cn("flex cursor-pointer items-center gap-3 p-3", checked ? "bg-dm-toggle" : "hover:bg-dm-hover")}>
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-dm-control text-dm-primary">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-dm-body font-medium", checked ? "text-dm-accent" : "text-dm-primary")}>{label}</span>
          <span id={descriptionId} className="block text-dm-body text-dm-secondary">{description}</span>
        </span>
        <Checkbox id={controlId} checked={checked} onChange={onChange} label={label} descriptionId={descriptionId} />
      </label>
      {checked && children && <div className="border-t border-dm-border p-3">{children}</div>}
    </section>
  );
}
