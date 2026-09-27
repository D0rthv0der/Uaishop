export const ADMIN_HOME = "/admin/marcas";

const ADMIN_PAGES = ["/admin/marcas", "/admin/modelos"];

export function isAdminPage(pathname: string) {
  return ADMIN_PAGES.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`)
  );
}
