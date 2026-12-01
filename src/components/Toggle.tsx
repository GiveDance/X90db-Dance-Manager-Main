"use client";

export function Toggle({
  checked,
  onChange,
  label,
  id,
  descriptionId,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  accent?: "blue" | "violet";
  id?: string;
  descriptionId?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-describedby={descriptionId}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="dm-toggle"
    >
      <span className="dm-toggle-track" aria-hidden="true" />
      <span className="dm-toggle-thumb" aria-hidden="true" />
    </button>
  );
}
