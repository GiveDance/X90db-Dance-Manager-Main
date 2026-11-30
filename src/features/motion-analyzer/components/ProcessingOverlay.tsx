"use client";

import { motion } from "framer-motion";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ProcessingOverlayProps {
  progress: number;
  stage: string;
}

export function ProcessingOverlay({ progress, stage }: ProcessingOverlayProps) {
  const { t, translateText } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center gap-6 py-16"
    >
      <div
        className="relative h-16 w-16"
        role="progressbar"
        aria-label={translateText(stage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      >
        <svg className="h-16 w-16 animate-spin motion-reduce:animate-none" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="28" fill="none" stroke="var(--color-dm-track)" strokeWidth="4" />
          <circle
            cx="32" cy="32" r="28" fill="none" stroke="var(--color-dm-accent)" strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${Math.PI * 56}`}
            strokeDashoffset={`${Math.PI * 56 * (1 - progress / 100)}`}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-dm-body font-medium tabular-nums text-dm-primary">
          {Math.round(progress)}%
        </span>
      </div>
      <div className="text-center" role="status" aria-live="polite">
        <p className="text-dm-body font-medium text-dm-primary">{translateText(stage)}</p>
        <p className="text-dm-body text-dm-secondary mt-1">{t("请稍候，正在处理中...")}</p>
      </div>
      <div className="w-64 max-w-full h-1 rounded-full bg-dm-track overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-dm-accent"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
    </motion.div>
  );
}
