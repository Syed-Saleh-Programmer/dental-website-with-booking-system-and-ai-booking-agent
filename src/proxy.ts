import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const STALE_AUTH_ERROR_CODES = new Set([
  "refresh_token_not_found",
  "refresh_token_already_used",
  "session_expired",
]);

/**
 * Refreshes active Supabase staff sessions and clears stale auth cookies
 * before Server Components render, avoiding repeated refresh_token_not_found errors.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const sbCookieNames = request.cookies
    .getAll()
    .filter((cookie) => cookie.name.startsWith("sb-"))
    .map((cookie) => cookie.name);

  if (sbCookieNames.length === 0) {
    return response;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          if (!value) {
            request.cookies.delete(name);
          } else {
            request.cookies.set(name, value);
          }
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { error } = await supabase.auth.getUser();
  if (error?.code && STALE_AUTH_ERROR_CODES.has(error.code)) {
    for (const name of sbCookieNames) {
      request.cookies.delete(name);
    }
    response = NextResponse.next({ request });
    for (const name of sbCookieNames) {
      response.cookies.delete(name);
    }
  }

  return response;
}

export const config = {
  matcher: ["/staff/:path*", "/api/staff/:path*"],
};
