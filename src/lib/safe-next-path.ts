/** A path on this site to go to after signing in. Anything else (other sites, protocol-relative) becomes the board. */
export function getSafeNextPath(requestedPath: string | null): string {
  if (requestedPath && requestedPath.startsWith("/") && !requestedPath.startsWith("//") && !requestedPath.startsWith("/\\")) {
    return requestedPath;
  }
  return "/kanban";
}
