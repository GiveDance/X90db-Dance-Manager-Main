export type WorkspaceOrigin = "home" | "projects";

export function workspaceReturnHash(origin: WorkspaceOrigin) {
  return origin === "projects" ? "#projects" : "#home";
}
