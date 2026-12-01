"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

interface CheckboxProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  descriptionId?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({ id, checked, onChange, label, descriptionId, disabled, className }: CheckboxProps) {
  return (
    <span className={cn("dm-checkbox", className)}>
      <input id={id} type="checkbox" checked={checked} disabled={disabled} aria-label={label} aria-describedby={descriptionId} onChange={(event) => onChange(event.target.checked)} />
      <span className="dm-checkbox-indicator" aria-hidden="true">{checked && <Check />}</span>
    </span>
  );
}
