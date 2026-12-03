"use client";

import { ArrowLeft, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { UploadDialog } from "./UploadDialog";
import { ProjectLibrary } from "./ProjectLibrary";
import { LandingExperience } from "./LandingExperience";
import { useHomeCopy } from "./visual/useHomeCopy";
import type { PerformingProject, SavedDanceMeta } from "@/lib/types";
import { useLanguage } from "@/i18n/LanguageProvider";
import { deleteProjectVersions, type LibraryView } from "./visual/libraryNavigation";
import { pairProjects } from "@/lib/projectLibrary";
import type { WorkspaceOrigin } from "@/lib/workspaceNavigation";

export type WorkspaceMode = "learning" | "performing";
type HomeTarget = "landing" | "projects";

interface HomeProps {
  dances: SavedDanceMeta[];
  loading: boolean;
  onFile: (file: File, origin: WorkspaceOrigin) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void | Promise<void>;
  onExport: (id: string) => void;
  onCreatePerformance: (id: string) => void;
  onCreateLearning: (id: string) => void;
  openingId: string | null;
  creatingPerformanceId: string | null;
  creatingLearningId: string | null;
  libraryError: string | null;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  performingProjects: PerformingProject[];
  performingLoading: boolean;
  performingOpeningId: string | null;
  onOpenPerformingProject: (id: string) => void;
  onDeletePerformingProject: (id: string) => void | Promise<void>;
  onOpenMotionAnalyzer: () => void;
  initialTarget?: "landing" | "workspace";
}

function subscribeToHomeLocation(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function getHomeLocation() {
  return window.location.hash;
}

export function Home(props: HomeProps) {
  const { mode, onModeChange, initialTarget = "landing" } = props;
  const { t, translateText } = useLanguage();
  const copy = useHomeCopy();
  const hash = useSyncExternalStore(subscribeToHomeLocation, getHomeLocation, () => "");
  const target: HomeTarget = hash === "#projects" || hash === "#workspace" ? "projects" : hash === "#home" ? "landing" : initialTarget === "workspace" ? "projects" : "landing";
  const [uploadMode, setUploadMode] = useState<WorkspaceMode | null>(null);
  const [libraryView, setLibraryView] = useState<LibraryView>("cards");
  const mainRef = useRef<HTMLDivElement>(null);
  const previousTarget = useRef(target);
  const projectCount = useMemo(() => pairProjects(props.dances, props.performingProjects).length, [props.dances, props.performingProjects]);
  const navigate = useCallback((next: HomeTarget) => {
    window.location.hash = next === "landing" ? "home" : next;
  }, []);
  const openUpload = (nextMode: WorkspaceMode) => {
    onModeChange(nextMode);
    setUploadMode(nextMode);
  };

  useEffect(() => {
    if (previousTarget.current !== target) {
      mainRef.current?.scrollTo(0, 0);
      mainRef.current?.focus({ preventScroll: true });
      previousTarget.current = target;
    }
  }, [target]);

  const library = (view: "grid" | "gallery") => (
    <ProjectLibrary
      view={view}
      libraryView={libraryView}
      onLibraryViewChange={setLibraryView}
      previewEnabled={uploadMode === null}
      onNewProject={() => openUpload(mode)}
      mode={mode}
      dances={props.dances}
      performingProjects={props.performingProjects}
      loading={props.loading || props.performingLoading}
      openingLearningId={props.openingId}
      openingPerformingId={props.performingOpeningId}
      creatingLearningId={props.creatingLearningId}
      creatingPerformanceId={props.creatingPerformanceId}
      onOpenLearning={props.onOpen}
      onOpenPerforming={props.onOpenPerformingProject}
      onCreateLearning={props.onCreateLearning}
      onCreatePerformance={props.onCreatePerformance}
      onExportLearning={props.onExport}
      onDeleteLearning={props.onDelete}
      onDeletePerforming={props.onDeletePerformingProject}
      onDeleteProject={(target) => deleteProjectVersions(target, props.onDelete, props.onDeletePerformingProject)}
    />
  );

  return (
    <div ref={mainRef} tabIndex={-1} className="dm-home" data-view={target}>
      {target === "landing" ? (
        <LandingExperience onMotion={props.onOpenMotionAnalyzer} active={uploadMode === null} projectCount={projectCount} projectsLoading={props.loading || props.performingLoading} onPractice={() => openUpload("learning")} onPerformance={() => openUpload("performing")} onProjects={() => navigate("projects")} />
      ) : (
        <main className="dm-project-page dm-editor-shell" data-library-view={libraryView}>
          <header className="dm-toolbar dm-library-toolbar flex min-h-12 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-white/5 bg-neutral-950 px-4 py-1.5">
            <button type="button" onClick={() => navigate("landing")} aria-label={copy.back} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-white/10 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />{t("返回")}
            </button>
            <h1 className="min-w-24 flex-1 truncate text-xs font-medium text-neutral-300">{copy.projects}</h1>
            <button type="button" onClick={() => openUpload(mode)} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-white/10 hover:text-white">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />{copy.newProject}
            </button>
          </header>
          {props.libraryError && <div role="alert" className="dm-library-error">{translateText(props.libraryError)}</div>}
          {library("gallery")}
        </main>
      )}
      {uploadMode !== null && (
        <UploadDialog
          mode={uploadMode}
          onClose={() => setUploadMode(null)}
          onFile={(file) => {
            setUploadMode(null);
            props.onFile(file, target === "landing" ? "home" : "projects");
          }}
        />
      )}
    </div>
  );
}
