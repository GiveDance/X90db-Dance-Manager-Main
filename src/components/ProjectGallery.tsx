"use client";

import { useCallback, useId, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Disc3, Download, Eye, FolderOpen, GalleryVerticalEnd, Loader2, Pause, Play, Plus, Sparkles, Trash2 } from "lucide-react";
import type { ProjectLibraryProps, ProjectPair } from "./ProjectLibrary";
import { BrandButton } from "./visual/Brand";
import { useHomeCopy } from "./visual/useHomeCopy";
import { useLanguage } from "@/i18n/LanguageProvider";
import { formatTime } from "@/lib/format";
import { useProjectPreview } from "./visual/useProjectPreview";
import { useGallerySwipe } from "./visual/useGallerySwipe";
import { projectArcPosition } from "./visual/libraryNavigation";
import { EditorialProjectCover } from "./visual/EditorialProjectCover";
import { useCDViewSettings } from "./visual/useCDViewSettings";
import { CARD_STACK_SPACING, cardStackOffset, cardStackScale, cardStackTilt } from "./visual/cardStackLayout";
import { useCardStackWidth } from "./visual/useCardStackWidth";
import { isExampleProject } from "@/lib/exampleProject";

type ProjectGalleryProps = Omit<ProjectLibraryProps, "dances" | "performingProjects" | "mode" | "view"> & { projects: ProjectPair[] };

function projectName(project: ProjectPair, fallback: string) {
  return project.learning?.name ?? project.performing?.sourceName ?? project.performing?.name ?? fallback;
}

export function ProjectGallery({ projects, loading, onNewProject, previewEnabled = true, libraryView = "cards", onLibraryViewChange, onDeleteProject, ...actions }: ProjectGalleryProps) {
  const copy = useHomeCopy();
  const { language, t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const listId = useId();
  const { settings: cdSettings } = useCDViewSettings();
  const horizontal = libraryView === "cd";
  const selectedIndex = Math.max(0, projects.findIndex((project) => project.id === selectedId));
  const selected = projects[selectedIndex];
  const busy = deleting || Boolean(actions.openingLearningId || actions.openingPerformingId || actions.creatingLearningId || actions.creatingPerformanceId);
  const preview = useProjectPreview(selected?.learning?.id, selected?.performing?.id, previewEnabled && !loading && !busy, libraryView);
  const select = useCallback((index: number) => {
    if (!busy && projects[index]) setSelectedId(projects[index].id);
  }, [busy, projects]);
  const step = useCallback((direction: number) => {
    if (busy) return;
    setSelectedId((currentId) => {
      const currentIndex = Math.max(0, projects.findIndex((project) => project.id === currentId));
      return projects[currentIndex + direction]?.id ?? currentId;
    });
  }, [busy, projects]);
  const swipeRef = useGallerySwipe(step, previewEnabled && !loading && !busy, horizontal);
  const cardStackWidth = useCardStackWidth(swipeRef, libraryView === "cards" && !loading && Boolean(selected));

  if (loading || !selected) {
    return (
      <section className="dm-gallery-empty" aria-busy={loading}>
        <div className="dm-empty-art" aria-hidden="true"><span /><span /><span><FolderOpen /></span></div>
        <h2>{loading ? copy.loading : copy.empty}</h2>
        {loading ? <Loader2 className="dm-spinner" aria-hidden="true" /> : <><p>{copy.emptyNote}</p><BrandButton variant="primary" onClick={onNewProject}><Plus aria-hidden="true" />{copy.newProject}</BrandButton></>}
      </section>
    );
  }

  const { learning, performing, updatedAt } = selected;
  const example = isExampleProject(learning?.id);
  const name = projectName(selected, copy.untitled);
  const duration = learning?.duration ?? performing?.duration ?? 0;
  const bpm = learning?.bpm ?? performing?.bpm;
  const number = String(selectedIndex + 1).padStart(2, "0");
  const deleteProject = async () => {
    if (example || busy || !window.confirm(language === "en" ? `Delete “${name}” and its saved practice and performance data? This cannot be undone.` : `删除「${name}」及其已保存的练习和演出数据？此操作无法撤销。`)) return;
    const nextId = projects[selectedIndex + 1]?.id ?? projects[selectedIndex - 1]?.id ?? null;
    setDeleting(true);
    setDeleteFailed(false);
    try {
      const deleted = await onDeleteProject({ learningId: learning?.id, performingId: performing?.id });
      if (deleted) setSelectedId(nextId);
      else setDeleteFailed(true);
    } catch {
      setDeleteFailed(true);
    } finally {
      setDeleting(false);
    }
  };
  const utilities = (
    <div className="dm-project-utilities">
      {learning && <button type="button" className="dm-icon-button" disabled={busy} aria-label={copy.export} data-tooltip={copy.export} onClick={() => actions.onExportLearning(learning.id)}><Download aria-hidden="true" /></button>}
      {!example && <button type="button" className="dm-icon-button" disabled={busy} aria-label={deleting ? copy.deleting : copy.deleteProject} data-tooltip={copy.deleteProject} onClick={() => void deleteProject()}>{deleting ? <Loader2 className="dm-spinner" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}</button>}
    </div>
  );

  return (
    <section className="dm-gallery" data-layout={libraryView} aria-label={copy.projects} aria-busy={busy} style={{ "--cd-perspective": `${cdSettings.perspective}px`, "--cd-scale": cdSettings.scale, "--cd-center-x": `${cdSettings.centerX}%`, "--cd-center-y": `${cdSettings.centerY}%` } as CSSProperties}>
      {deleteFailed && <p className="dm-gallery-delete-error" role="alert">{copy.deleteFailed}</p>}
      <div className="dm-gallery-layout">
        <div className="dm-project-caption" aria-live="polite" aria-atomic="true">
          <span className="dm-project-number">{number}<small>/ {String(projects.length).padStart(2, "0")}</small></span>
          <span className="dm-caption-rule" />
          <h2 title={name}>{name.replace(/\.(mp4|mov|m4v|webm|avi|mkv)$/i, "")}</h2>
          {example && <p className="text-dm-body text-dm-secondary">{t("内置示例。打开时创建可编辑副本，原版始终保留。")}</p>}
          <p className="dm-project-metadata">{bpm != null && <span>{Math.round(bpm)} BPM</span>}{duration > 0 && <span>{formatTime(duration)}</span>}</p>
          <p className="dm-project-date">{copy.updated} {new Date(updatedAt).toLocaleDateString(language, { year: "numeric", month: "short", day: "numeric" })}</p>
        </div>
        <div ref={swipeRef} className="dm-stack-region">
          <div
            className="dm-project-stack"
            style={{ "--card-stack-width": cardStackWidth === undefined ? undefined : `${cardStackWidth}px`, "--card-stack-spacing": `${CARD_STACK_SPACING * 100}%` } as CSSProperties}
            role="listbox"
            aria-label={copy.allProjects}
            aria-orientation={horizontal ? "horizontal" : "vertical"}
            aria-activedescendant={`${listId}-${selectedIndex}`}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowRight") { event.preventDefault(); select(Math.min(projects.length - 1, selectedIndex + 1)); }
              if (event.key === "ArrowUp" || event.key === "ArrowLeft") { event.preventDefault(); select(Math.max(0, selectedIndex - 1)); }
              if (event.key === "Home") { event.preventDefault(); select(0); }
              if (event.key === "End") { event.preventDefault(); select(projects.length - 1); }
            }}
          >
            {projects.map((project, index) => {
              const offset = index - selectedIndex;
              if (Math.abs(offset) > 2) return null;
              const title = projectName(project, copy.untitled);
              const arc = projectArcPosition(offset, cdSettings);
              const depth = Math.abs(offset);
              const projectBpm = project.learning?.bpm ?? project.performing?.bpm;
              const projectDuration = project.learning?.duration ?? project.performing?.duration;
              const playing = offset === 0 && Boolean(preview.url) && preview.playing && previewEnabled && !busy;
              return (
                <div
                  key={project.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-label={`${index + 1}. ${title}`}
                  aria-selected={offset === 0}
                  aria-posinset={index + 1}
                  aria-setsize={projects.length}
                  aria-disabled={busy}
                  className="dm-stack-card"
                  data-offset={offset}
                  onClick={() => select(index)}
                  style={{ "--offset": offset, "--card-stack-offset": cardStackOffset(offset), "--depth": depth, "--tilt": `${cardStackTilt(offset)}deg`, "--card-stack-scale": cardStackWidth === undefined ? undefined : cardStackScale(cardStackWidth, offset), "--arc-x": `${arc.x}%`, "--arc-y": `${arc.y}%`, "--arc-z": `${arc.depth}px`, "--arc-tilt-x": `${arc.tiltX}deg`, "--arc-tilt-y": `${arc.tiltY}deg`, "--arc-rotation": `${arc.rotation}deg`, zIndex: 5 - depth } as CSSProperties}
                >
                  <div className="dm-project-artwork">
                  <EditorialProjectCover id={project.id} title={title} learningId={project.learning?.id} performingId={project.performing?.id} size={project.learning?.size ?? project.performing?.size} duration={projectDuration} fallbackUrl={project.learning?.cover ?? project.performing?.cover} clearEdges={libraryView === "cards"} />
                  {offset === 0 && preview.url && (
                    <video
                      key={preview.url}
                      ref={preview.videoRef}
                      src={preview.url}
                      muted
                      loop
                      playsInline
                      preload="auto"
                      onPlaying={preview.onPlay}
                      onPause={preview.onPause}
                      onWaiting={preview.onPause}
                      onError={preview.onPause}
                      aria-hidden="true"
                      className="dm-project-video"
                      data-playing={playing}
                    />
                  )}
                  {libraryView === "cd" && !playing && (
                    <div className="dm-disc-footer" aria-hidden="true">
                      <div className="dm-disc-metadata">
                        {projectBpm != null && Number.isFinite(projectBpm) && projectBpm > 0 && <span>{Math.round(projectBpm)} BPM</span>}
                        {projectDuration != null && Number.isFinite(projectDuration) && projectDuration > 0 && <span>{formatTime(projectDuration)}</span>}
                      </div>
                    </div>
                  )}
                  </div>
                  <span className="dm-disc-hub" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>
        <div className="dm-project-actions">
          {libraryView === "cd" && utilities}
          <BrandButton variant="primary" disabled={busy} onClick={() => learning ? actions.onOpenLearning(learning.id) : performing && actions.onCreateLearning(performing.id)}>
            {actions.openingLearningId || actions.creatingLearningId ? <Loader2 className="dm-spinner" aria-hidden="true" /> : <Eye aria-hidden="true" />}
            {actions.creatingLearningId ? copy.creating : actions.openingLearningId ? copy.opening : example ? t("复制并练习") : copy.practice}
          </BrandButton>
          <BrandButton disabled={busy} onClick={() => performing ? actions.onOpenPerforming(performing.id) : learning && actions.onCreatePerformance(learning.id)}>
            {actions.openingPerformingId || actions.creatingPerformanceId ? <Loader2 className="dm-spinner" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
            {actions.creatingPerformanceId ? copy.creating : actions.openingPerformingId ? copy.opening : example ? t("复制演出") : copy.editPerformance}
          </BrandButton>
          {libraryView === "cards" && utilities}
        </div>
      </div>
      <div className="dm-stack-pagination">
        <button type="button" disabled={selectedIndex === 0 || busy} aria-label={copy.previous} onClick={() => step(-1)}>{horizontal ? <ArrowLeft aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}</button>
        <span>{number}<span> {copy.of} {String(projects.length).padStart(2, "0")}</span></span>
        <button type="button" disabled={selectedIndex === projects.length - 1 || busy} aria-label={copy.next} onClick={() => step(1)}>{horizontal ? <ArrowRight aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}</button>
        <button type="button" className="dm-preview-toggle" disabled={!preview.url || !previewEnabled || busy} data-loading={preview.loading && previewEnabled && !busy} aria-busy={preview.loading} aria-label={preview.playing ? copy.pausePreview : copy.playPreview} data-tooltip={preview.playing ? copy.pausePreview : copy.playPreview} onClick={preview.toggle}>{preview.playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>
        <span className="dm-pagination-divider" aria-hidden="true" />
        <div className="dm-library-view-toggle dm-segmented" role="group" aria-label={copy.view}>
          <button type="button" aria-pressed={libraryView === "cards"} aria-label={copy.cardView} data-tooltip={copy.cardView} onClick={() => onLibraryViewChange("cards")}><GalleryVerticalEnd aria-hidden="true" /></button>
          <button type="button" aria-pressed={libraryView === "cd"} aria-label={copy.cdView} data-tooltip={copy.cdView} onClick={() => onLibraryViewChange("cd")}><Disc3 aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}
