"use client";

import { Loader2, Check } from "lucide-react";
import type { AnalyzeStage } from "@/lib/beatDetection";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageProvider";
import { LanguageButton } from "./LanguageButton";

const STAGES: { key: AnalyzeStage; label: string }[] = [
  { key: "decode", label: "解码音频" },
  { key: "detect", label: "AI 检测节拍（本地）" },
  { key: "segment", label: "切分八拍" },
];

const ORDER: AnalyzeStage[] = ["decode", "detect", "segment"];

interface AnalyzingScreenProps {
  stage: AnalyzeStage;
  fileName: string;
}

export function AnalyzingScreen({ stage, fileName }: AnalyzingScreenProps) {
  const current = ORDER.indexOf(stage);
  const { t, translateText } = useLanguage();

  return (
    <div className="dm-workspace relative flex h-full w-full flex-col items-center overflow-y-auto bg-dm-app px-4 pb-8 pt-24 sm:px-6">
      <div className="absolute right-4 top-4">
        <LanguageButton />
      </div>
      <div className="my-auto w-full max-w-md shrink-0" role="status" aria-live="polite">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-dm-toggle text-dm-accent" aria-hidden="true">
            <Loader2 className="h-6 w-6 animate-spin motion-reduce:animate-none" />
          </div>
          <h2 className="text-dm-title text-dm-primary">{t("正在分析音频…")}</h2>
          <p className="mt-2 break-words text-dm-body text-dm-secondary" title={fileName}>
            {fileName}
          </p>
        </div>

        <ol className="space-y-3">
          {STAGES.map((s, i) => {
            const done = i < current;
            const active = i === current;
            return (
              <li
                key={s.key}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-dm-card border p-4 transition-colors motion-reduce:transition-none",
                  active
                    ? "border-dm-accent bg-dm-selected"
                    : done
                      ? "border-dm-border bg-dm-card"
                      : "border-dm-border bg-dm-panel",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-dm-micro tabular-nums",
                    done
                      ? "bg-emerald-500/20 text-emerald-400"
                      : active
                        ? "bg-dm-accent text-dm-on-accent"
                        : "bg-dm-control text-dm-secondary",
                  )}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : active ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={cn(
                    "text-dm-body",
                    active ? "font-medium text-dm-primary" : "text-dm-secondary",
                  )}
                >
                  {translateText(s.label)}
                </span>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 text-center text-dm-body text-dm-secondary">
          {t("节拍检测完全在本地完成，音频不会上传到任何服务器。")}
        </p>
      </div>
    </div>
  );
}
