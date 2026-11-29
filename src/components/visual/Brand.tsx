"use client";

import { useLanguage } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function BrandWordmark({ onClick }: { onClick?: () => void }) {
  const { language } = useLanguage();
  const content = <><span>Dance</span><span>Manager.</span></>;
  return onClick ? (
    <button type="button" className="dm-wordmark" onClick={onClick} aria-label={language === "en" ? "Dance Manager home" : "Dance Manager 首页"}>{content}</button>
  ) : <div className="dm-wordmark" aria-label="Dance Manager">{content}</div>;
}

export function BrandButton({
  children,
  variant = "secondary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "quiet";
}) {
  return <button type="button" {...props} className={cn("dm-button", `dm-button--${variant}`, className)}>{children}</button>;
}
