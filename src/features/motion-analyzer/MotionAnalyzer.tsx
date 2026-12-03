"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw } from "lucide-react";
import type { VideoFile, PoseData, AnalysisResult, AppStage } from "@/features/motion-analyzer/types";
import { VideoUploadCard } from "@/features/motion-analyzer/components/VideoUploadCard";
import { ScoreCard } from "@/features/motion-analyzer/components/ScoreCard";
import { SkeletonCanvas } from "@/features/motion-analyzer/components/SkeletonCanvas";
import { FeedbackPanel } from "@/features/motion-analyzer/components/FeedbackPanel";
import { Timeline } from "@/features/motion-analyzer/components/Timeline";
import { ProcessingOverlay } from "@/features/motion-analyzer/components/ProcessingOverlay";
import { extractPoseFromVideo } from "@/features/motion-analyzer/lib/pose-extractor";
import { analyzeMotion } from "@/features/motion-analyzer/lib/analysis";
import { syncViaAudio } from "@/features/motion-analyzer/lib/audio-sync";
import type { AudioSyncResult } from "@/features/motion-analyzer/lib/audio-sync";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { TranslationKey } from "@/i18n/messages";
import { LanguageButton } from "@/components/LanguageButton";
import { AmbientBackground } from "@/components/visual/AmbientBackground";

interface MotionAnalyzerProps {
  onBack: () => void;
  backLabel?: TranslationKey;
}

export function MotionAnalyzer({
  onBack,
  backLabel = "返回 Dance Manager 首页",
}: MotionAnalyzerProps) {
  const { t, translateText } = useLanguage();
  const [stage, setStage] = useState<AppStage>("upload");
  const [referenceVideo, setReferenceVideo] = useState<VideoFile | null>(null);
  const [practiceVideo, setPracticeVideo] = useState<VideoFile | null>(null);
  const [referencePose, setReferencePose] = useState<PoseData | null>(null);
  const [practicePose, setPracticePose] = useState<PoseData | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStage, setProcessingStage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [alignmentOffset, setAlignmentOffset] = useState(0);
  const [audioSync, setAudioSync] = useState<AudioSyncResult | null>(null);

  const animFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const referenceUrlRef = useRef<string | null>(null);
  const practiceUrlRef = useRef<string | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const releaseResources = useCallback(() => {
    analysisAbortRef.current?.abort();
    analysisAbortRef.current = null;
    cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = 0;
    if (referenceUrlRef.current) {
      URL.revokeObjectURL(referenceUrlRef.current);
      referenceUrlRef.current = null;
    }
    if (practiceUrlRef.current) {
      URL.revokeObjectURL(practiceUrlRef.current);
      practiceUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      releaseResources();
    };
  }, [releaseResources]);

  useEffect(() => {
    if (!isPlaying || !referencePose || !practicePose) return;
    const totalFrames = Math.min(referencePose.frames.length, practicePose.frames.length);
    const fps = referencePose.fps * playbackSpeed;

    const animate = (time: number) => {
      if (time - lastTimeRef.current > 1000 / fps) {
        lastTimeRef.current = time;
        setCurrentFrame((prev) => {
          if (prev >= totalFrames - 1) { setIsPlaying(false); return 0; }
          return prev + 1;
        });
      }
      if (mountedRef.current) {
        animFrameRef.current = requestAnimationFrame(animate);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isPlaying, referencePose, practicePose, playbackSpeed]);

  const handleAnalyze = useCallback(async () => {
    if (!referenceVideo || !practiceVideo) return;
    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    const { signal } = controller;
    analysisAbortRef.current = controller;
    setStage("processing");
    setError(null);

    try {
      // Step 1: Audio sync (try first, non-blocking)
      setProcessingStage("正在分析音乐节拍，对齐视频...");
      setProcessingProgress(5);
      let syncResult: AudioSyncResult | null = null;
      try {
        syncResult = await syncViaAudio(
          referenceVideo.url,
          practiceVideo.url,
          (stage) => {
            if (!signal.aborted && mountedRef.current) setProcessingStage(stage);
          },
          signal,
        );
      } catch {
        // Audio sync failed, will fall back to motion-based
      }
      if (signal.aborted) return;
      setAudioSync(syncResult);
      setProcessingProgress(15);

      // Step 2: Extract poses
      setProcessingStage("正在提取标准视频姿态...");
      const refPose = await extractPoseFromVideo(
        referenceVideo.url,
        (p) => {
          if (!signal.aborted && mountedRef.current) {
            setProcessingProgress(15 + p * 0.35);
          }
        },
        signal
      );
      if (signal.aborted || !mountedRef.current) return;
      setReferencePose(refPose);

      setProcessingStage("正在提取练习视频姿态...");
      const pracPose = await extractPoseFromVideo(
        practiceVideo.url,
        (p) => {
          if (!signal.aborted && mountedRef.current) {
            setProcessingProgress(50 + p * 0.35);
          }
        },
        signal
      );
      if (signal.aborted || !mountedRef.current) return;
      setPracticePose(pracPose);

      // Step 3: Analyze with alignment
      setProcessingStage(
        syncResult && syncResult.confidence >= 0.15
          ? "音乐对齐成功，正在分析动作..."
          : "使用动作模式对齐，正在分析..."
      );
      setProcessingProgress(90);
      const result = analyzeMotion(
        refPose.frames,
        pracPose.frames,
        refPose.fps,
        0,
        syncResult?.offsetSeconds,
        syncResult?.confidence
      );
      setAnalysis(result);
      setAlignmentOffset(0);
      setProcessingProgress(100);
      setCurrentFrame(0);

      await new Promise((r) => setTimeout(r, 500));
      if (signal.aborted || !mountedRef.current) return;
      setStage("results");
    } catch (err) {
      if (
        signal.aborted ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        return;
      }
      setError(err instanceof Error ? err.message : "分析失败，请重试。");
      setStage("upload");
    } finally {
      if (analysisAbortRef.current === controller) {
        analysisAbortRef.current = null;
      }
    }
  }, [referenceVideo, practiceVideo]);

  const handleReset = useCallback(() => {
    releaseResources();
    setStage("upload");
    setReferenceVideo(null);
    setPracticeVideo(null);
    setReferencePose(null);
    setPracticePose(null);
    setAnalysis(null);
    setCurrentFrame(0);
    setIsPlaying(false);
    setProcessingProgress(0);
    setError(null);
    setAlignmentOffset(0);
    setAudioSync(null);
  }, [releaseResources]);

  const handleBack = useCallback(() => {
    releaseResources();
    setStage("upload");
    setReferenceVideo(null);
    setPracticeVideo(null);
    setReferencePose(null);
    setPracticePose(null);
    setAnalysis(null);
    setCurrentFrame(0);
    setIsPlaying(false);
    setProcessingProgress(0);
    setProcessingStage("");
    setError(null);
    setPlaybackSpeed(1);
    setAlignmentOffset(0);
    setAudioSync(null);
    onBack();
  }, [onBack, releaseResources]);

  const handleReferenceUpload = useCallback((video: VideoFile) => {
    if (referenceUrlRef.current) {
      URL.revokeObjectURL(referenceUrlRef.current);
    }
    referenceUrlRef.current = video.url;
    setReferenceVideo(video);
  }, []);

  const handlePracticeUpload = useCallback((video: VideoFile) => {
    if (practiceUrlRef.current) {
      URL.revokeObjectURL(practiceUrlRef.current);
    }
    practiceUrlRef.current = video.url;
    setPracticeVideo(video);
  }, []);

  const removeReferenceVideo = useCallback(() => {
    if (referenceUrlRef.current) {
      URL.revokeObjectURL(referenceUrlRef.current);
      referenceUrlRef.current = null;
    }
    setReferenceVideo(null);
  }, []);

  const removePracticeVideo = useCallback(() => {
    if (practiceUrlRef.current) {
      URL.revokeObjectURL(practiceUrlRef.current);
      practiceUrlRef.current = null;
    }
    setPracticeVideo(null);
  }, []);

  const canAnalyze = referenceVideo && practiceVideo;

  const handleAlignmentChange = useCallback((newOffset: number) => {
    if (!referencePose || !practicePose) return;
    setAlignmentOffset(newOffset);
    const result = analyzeMotion(
      referencePose.frames,
      practicePose.frames,
      referencePose.fps,
      newOffset,
      audioSync?.offsetSeconds,
      audioSync?.confidence
    );
    setAnalysis(result);
    setCurrentFrame(0);
  }, [referencePose, practicePose, audioSync]);

  const totalFrames = referencePose && practicePose
    ? Math.min(referencePose.frames.length, practicePose.frames.length) : 0;
  const currentRefLandmarks = referencePose?.frames[currentFrame]?.landmarks ?? null;
  const currentPracLandmarks = practicePose?.frames[currentFrame]?.landmarks ?? null;
  const similarities = analysis?.frameComparisons.map((fc) => fc.similarity);

  return (
    <div className="dm-workspace motion-analyzer relative isolate flex h-full flex-col overflow-y-auto bg-dm-app">
      {stage === "upload" && <AmbientBackground />}
      <header className="sticky top-0 z-50 flex min-h-16 shrink-0 flex-wrap items-center gap-2 border-b border-dm-border bg-dm-toolbar px-4 py-2">
        <button
          type="button"
          onClick={handleBack}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-dm-control px-3 py-1.5 text-dm-body text-dm-primary transition-colors hover:bg-dm-hover"
          aria-label={t(backLabel)}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("返回")}
        </button>
        <h1 className="min-w-0 flex-1 truncate text-dm-body text-dm-secondary">
          {t("舞蹈动作分析")}
        </h1>
        {stage === "results" && (
          <button
            type="button"
            onClick={handleReset}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-dm-control px-3 py-1.5 text-dm-body text-dm-primary transition-colors hover:bg-dm-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t("重新分析")}
          </button>
        )}
        <LanguageButton />
      </header>

      <main className={`relative z-10 mx-auto w-full max-w-6xl shrink-0 px-4 py-8 sm:px-6 sm:py-10 ${
        stage === "results" ? "" : "flex flex-1 flex-col justify-center"
      }`}>
        <AnimatePresence mode="wait">
          {stage === "upload" && (
            <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-8">
              <div className="text-center space-y-3">
                <h2 className="text-[36px] leading-[48px] font-medium text-dm-primary">{t("对比你的舞蹈")}</h2>
                <p className="mx-auto max-w-2xl text-dm-body text-dm-secondary">{t("上传标准视频和你的练习视频，获取即时动作反馈")}</p>
              </div>

              {error && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-dm-input border border-dm-border bg-dm-card px-4 py-3 text-dm-body text-dm-error">
                  {translateText(error)}
                </motion.div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <VideoUploadCard role="reference" video={referenceVideo} onUpload={handleReferenceUpload}
                  onRemove={removeReferenceVideo} />
                <VideoUploadCard role="practice" video={practiceVideo} onUpload={handlePracticeUpload}
                  onRemove={removePracticeVideo} />
              </div>

              <div className="flex justify-center">
                <motion.button onClick={handleAnalyze} disabled={!canAnalyze}
                  whileHover={canAnalyze ? { scale: 1.02 } : undefined}
                  whileTap={canAnalyze ? { scale: 0.98 } : undefined}
                  className={`px-8 py-3 rounded-lg text-dm-body font-medium transition-colors ${
                    canAnalyze
                      ? "bg-dm-accent text-dm-on-accent hover:bg-dm-repeat"
                      : "border border-dm-border bg-dm-control text-dm-secondary cursor-not-allowed"
                  }`}>
                  {t("开始分析")}
                </motion.button>
              </div>
            </motion.div>
          )}

          {stage === "processing" && (
            <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ProcessingOverlay progress={processingProgress} stage={processingStage} />
            </motion.div>
          )}

          {stage === "results" && analysis && (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-8">
              <ScoreCard analysis={analysis} />
              <div className="space-y-4">
                <h3 className="text-dm-title text-dm-primary">{t("骨骼对比")}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SkeletonCanvas
                    landmarks={currentRefLandmarks}
                    label="标准动作"
                    color="#D3B5F1"
                    videoUrl={referenceVideo?.url}
                    currentTime={referencePose ? currentFrame / referencePose.fps : 0}
                  />
                  <SkeletonCanvas
                    landmarks={currentPracLandmarks}
                    label="练习动作"
                    color="#F2EDF8"
                    videoUrl={practiceVideo?.url}
                    currentTime={practicePose ? currentFrame / practicePose.fps : 0}
                  />
                </div>
              </div>
              <Timeline currentFrame={currentFrame} totalFrames={totalFrames} isPlaying={isPlaying}
                onFrameChange={setCurrentFrame} onPlayPause={() => setIsPlaying((p) => !p)} similarities={similarities}
                issues={analysis.timelineIssues}
                playbackSpeed={playbackSpeed} onSpeedChange={setPlaybackSpeed}
                alignmentOffset={alignmentOffset} onAlignmentOffsetChange={handleAlignmentChange}
                fps={referencePose?.fps ?? 10} syncMethod={analysis.syncMethod} />
              <FeedbackPanel
                coachingTips={analysis.coachingTips} onJumpToFrame={(frame) => { setCurrentFrame(frame); setIsPlaying(false); }} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="relative z-10 mt-auto shrink-0">
        <div className="mx-auto max-w-6xl px-6 py-4">
          <p className="text-dm-body text-dm-secondary text-center">{t("舞蹈动作分析 · 基于 MediaPipe")}</p>
        </div>
      </footer>
    </div>
  );
}
