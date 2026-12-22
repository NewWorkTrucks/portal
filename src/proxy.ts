import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { DEFAULT_DATA_MODE } from "@/constants/data-mode";
import { getRequestIpAddress, writeAccessLogEntry } from "@/lib/access-log-writer";
import { isPhoneUserAgent } from "@/lib/phone-user-agent";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getTwoFactorStep } from "@/lib/two-factor";

// Where phone visitors are shown the notice instead of the portal (US-9.1).
const WEB_BROWSER_ONLY_PATH = "/web-browser-only";

// Pages a signed-out visitor may open in live mode.
// /t/ is a shared ticket link: only the number is public, and the page checks sign-in itself.
const PUBLIC_PATH_PREFIXES = ["/login", "/auth/", "/robots.txt", "/t/", WEB_BROWSER_ONLY_PATH];

/**
 * Runs before every page. Phones get the web-browser notice (US-9.1) before anything else. In live
 * mode it logs each full page load with the visitor's IP, user and time (US-9.3; in-app page changes
 * are recorded by AccessLogVisitRecorder), then keeps the Supabase session cookie fresh and sends
 * signed-out visitors to /login. Mock mode and setups without Supabase settings skip the sign-in and logging. Data access itself is enforced by RLS.
 */
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const userAgent = request.headers.get("user-agent") ?? "";
  // Full page loads only. Next.js strips its navigation headers before the proxy runs, so in-app page
  // changes can't be told apart from prefetches here; AccessLogVisitRecorder records those instead.
  const isPageLoad = request.headers.get("sec-fetch-dest") === "document";
  const supabaseConfig = getSupabaseConfig();
  const isLiveMode = DEFAULT_DATA_MODE === "live" && supabaseConfig !== null;
  let response = NextResponse.next({ request });

  if (isPhoneUserAgent(userAgent) && pathname !== WEB_BROWSER_ONLY_PATH && pathname !== "/robots.txt") {
    if (isLiveMode && isPageLoad) {
      await writeAccessLogEntry({
        userId: null,
        ipAddress: getRequestIpAddress(request.headers),
        path: pathname,
        method: request.method,
        userAgent,
        outcome: "blocked-phone",
      });
    }
    return NextResponse.rewrite(new URL(WEB_BROWSER_ONLY_PATH, request.url));
  }

  if (!isLiveMode) {
    return response;
  }

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes the session if it expired. Must run before the response is returned.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isPageLoad) {
    await writeAccessLogEntry({
      userId: user?.id ?? null,
      ipAddress: getRequestIpAddress(request.headers),
      path: pathname,
      method: request.method,
      userAgent,
      outcome: "allowed",
    });
  }

  const isPublicPath = PUBLIC_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  // Someone who has set up two-factor sign-in but not entered a code on this session goes to the
  // code step. The session is kept.
  let needsCode = false;
  if (user && !isPublicPath) {
    const { data: claimsData } = await supabase.auth.getClaims();
    needsCode = getTwoFactorStep(claimsData?.claims.aal, user.factors, true) === "code";
  }
  if ((!user || needsCode) && !isPublicPath) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = needsCode ? `?next=${encodeURIComponent(pathname + request.nextUrl.search)}` : "";
    const redirectResponse = NextResponse.redirect(loginUrl);
    // Keep any refreshed or cleared session cookies.
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  return response;
}

export const config = {
  // Skip static files and images. A browser won't register a service worker that redirects to sign-in.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|wav)$).*)"],
};
