"use client";

import { motion } from "framer-motion";
import type { CoachingTip } from "@/features/motion-analyzer/types";
import { useLanguage } from "@/i18n/LanguageProvider";

interface FeedbackPanelProps {
  coachingTips?: CoachingTip[];
  onJumpToFrame?: (frame: number) => void;
}

function TipIcon({ category }: { category: CoachingTip["category"] }) {
  const styles: Record<string, string> = {
    praise: "bg-emerald-500/15 text-emerald-400",
    timing: "bg-dm-toggle text-dm-accent",
    pose: "bg-dm-control text-dm-repeat",
    range: "bg-amber-500/15 text-amber-400",
    general: "bg-dm-control text-dm-primary",
  };
  const icons: Record<string, string> = {
    praise: "★",
    timing: "♪",
    pose: "◎",
    range: "↗",
    general: "💡",
  };
  return (
    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-dm-body ${styles[category]}`}>
      {icons[category]}
    </span>
  );
}

export function FeedbackPanel({ coachingTips, onJumpToFrame }: FeedbackPanelProps) {
  const { t, translateText } = useLanguage();
  return (
    <div className="space-y-6">
      {/* AI Coach Tips */}
      {coachingTips && coachingTips.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-dm-card border border-dm-border bg-dm-card p-4 sm:p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="text-base">🤖</span>
            <h3 className="text-dm-title text-dm-primary">
              {t("AI 教练")}
            </h3>
          </div>
          <div className="space-y-3">
            {coachingTips.map((tip, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="flex items-start gap-3"
              >
                <TipIcon category={tip.category} />
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-dm-body text-dm-primary">
                    {translateText(tip.message)}
                  </p>
                  {tip.relatedFrame !== undefined && onJumpToFrame && (
                    <button
                      onClick={() => onJumpToFrame(tip.relatedFrame!)}
                      className="mt-1 rounded-md px-1 py-0.5 text-dm-body text-dm-accent hover:bg-dm-hover hover:text-dm-primary transition-colors"
                    >
                      {t("跳转到该时刻 →")}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
