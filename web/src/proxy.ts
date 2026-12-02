import { NextResponse, type NextRequest } from "next/server";

// Cek cepat berdasarkan keberadaan cookie sesi; validasi sebenarnya tetap di Express (401 menghapus
// cookie yang tidak valid, lalu SessionGuard di client mengarahkan ke /login).
export function proxy(request: NextRequest) {
  const isLoggedIn = request.cookies.has("vmeet_session");
  const isLoginPage = request.nextUrl.pathname === "/login";

  if (isLoginPage && isLoggedIn) {
    const returnTo = request.nextUrl.searchParams.get("returnTo");
    const target = returnTo?.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
    return NextResponse.redirect(new URL(target, request.url));
  }
  if (!isLoginPage && !isLoggedIn) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("returnTo", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // no-store: halaman tidak disimpan di cache Back/Forward browser, sehingga setelah logout
  // tombol Back tidak bisa menampilkan halaman yang butuh login (dan sebaliknya).
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "no-store, must-revalidate");
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|fiticon|.*\\.(?:png|ico|svg|webp)$).*)"],
};
