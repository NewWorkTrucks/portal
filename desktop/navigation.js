// Decides where a link may go. No Electron imports, so `node --test` can load it.

const OPENABLE_PROTOCOLS = ["https:", "http:", "mailto:"];
const STORAGE_HOST_SUFFIX = ".supabase.co";
const SIGNED_FILE_PATH_PREFIX = "/storage/v1/object/sign/";

/**
 * @param {string} targetUrl
 * @param {string} portalOrigin
 * @returns {"portal" | "download" | "external" | "blocked"}
 */
function classifyUrl(targetUrl, portalOrigin) {
  let parsedUrl;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return "blocked";
  }
  // Checked before the origin: a blob: URL reports the origin of the page that made it.
  if (!OPENABLE_PROTOCOLS.includes(parsedUrl.protocol)) return "blocked";
  if (parsedUrl.origin === portalOrigin) return "portal";
  const isSignedFileDownload =
    parsedUrl.protocol === "https:" &&
    parsedUrl.hostname.endsWith(STORAGE_HOST_SUFFIX) &&
    parsedUrl.pathname.startsWith(SIGNED_FILE_PATH_PREFIX) &&
    parsedUrl.searchParams.has("download");
  return isSignedFileDownload ? "download" : "external";
}

module.exports = { classifyUrl };
