"use client";

import { motion } from "framer-motion";
import type { AnalysisResult } from "@/features/motion-analyzer/types";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ScoreCardProps {
  analysis: AnalysisResult;
}

function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  return "text-dm-error";
}

function getScoreStroke(score: number): string {
  if (score >= 80) return "#34d399";
  if (score >= 60) return "#fbbf24";
  return "#ff9eab";
}

function getScoreLabel(score: number): string {
  if (score >= 90) return "非常出色";
  if (score >= 80) return "表现优秀";
  if (score >= 70) return "还不错";
  if (score >= 60) return "有待提高";
  return "需要加练";
}

function getBarColor(score: number): string {
  if (score >= 80) return "bg-emerald-400";
  if (score >= 60) return "bg-amber-400";
  return "bg-dm-error";
}

function getDimIcon(label: string): string {
  if (label.includes("节奏")) return "♪";
  if (label.includes("体态")) return "◎";
  if (label.includes("完成")) return "↗";
  return "≡";
}

export function ScoreCard({ analysis }: ScoreCardProps) {
  const { t, translateText } = useLanguage();
  const { overallScore, dimensions } = analysis;
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (overallScore / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="rounded-dm-card border border-dm-border bg-dm-card p-4 sm:p-6"
    >
      <div className="flex flex-col md:flex-row items-center gap-8">
        {/* Overall score ring */}
        <div className="flex flex-col items-center gap-3 shrink-0">
          <h3 className="text-dm-title text-dm-primary">
            {t("综合得分")}
          </h3>
          <div className="relative flex items-center justify-center">
            <svg width="140" height="140" className="-rotate-90">
              <circle cx="70" cy="70" r="54" fill="none" stroke="var(--color-dm-track)" strokeWidth="8" />
              <motion.circle
                cx="70" cy="70" r="54" fill="none"
                stroke={getScoreStroke(overallScore)}
                strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <motion.span
                className={`text-4xl font-medium tabular-nums ${getScoreColor(overallScore)}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                {overallScore}
              </motion.span>
              <span className="text-dm-body text-dm-secondary mt-0.5">
                / 100
              </span>
            </div>
          </div>
          <p className="text-dm-body font-medium text-dm-secondary">
            {translateText(getScoreLabel(overallScore))}
          </p>
        </div>

        {/* Dimension breakdown */}
        <div className="flex-1 w-full space-y-4">
          <h3 className="text-dm-title text-dm-primary">
            {t("分项评分")}
          </h3>
          {dimensions.map((dim, i) => (
            <motion.div
              key={dim.label}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.1 }}
              className="space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-dm-body text-dm-accent">{getDimIcon(dim.label)}</span>
                  <span className="text-dm-item text-dm-primary">{translateText(dim.label)}</span>
                </div>
                <span className={`text-dm-body font-medium tabular-nums ${getScoreColor(dim.score)}`}>
                  {dim.score}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-dm-track overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${getBarColor(dim.score)}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${dim.score}%` }}
                  transition={{ duration: 0.8, delay: 0.6 + i * 0.1, ease: "easeOut" }}
                />
              </div>
              <p className="text-dm-body text-dm-secondary">{translateText(dim.description)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
