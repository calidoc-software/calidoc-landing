"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { routes } from "@/shared/config/routes";
import { useLoginDialog } from "@/shared/lib/auth/login-dialog";
import { revokeSession } from "@/shared/lib/auth/logout";
import { cn } from "@/shared/lib/utils/cn";
import { Avatar } from "@/shared/ui/Avatar";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { Container } from "./Container";
import { Logo } from "./Logo";
import { AccountLinks, UserMenu } from "./UserMenu";

const navLinks = [
  { href: routes.howItWorks, label: "¿Cómo funciona?" },
  { href: routes.specialties, label: "Especialidades" },
  { href: routes.forDoctors, label: "Para profesionales" },
];

const navLinkStyles =
  "rounded-md px-1 py-1.5 text-[0.9375rem] font-semibold text-neutral-700 transition-colors duration-200 hover:text-primary-600";

// Página actual (solo enlaces a páginas, no a secciones del inicio): texto turquesa de marca.
const isCurrent = (href: string, pathname: string) =>
  !href.includes("#") && pathname.startsWith(href);

type HeaderProps = {
  /**
   * Variante de búsqueda (página de resultados): el header es siempre sólido, este contenido ocupa
   * el lugar de la navegación (en móvil, una segunda fila) y la cuenta queda en un solo enlace.
   */
  search?: ReactNode;
};

export function Header({ search }: HeaderProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [loggingOut, startLogout] = useTransition();
  const user = session?.user;
  // Con modal de acceso en la página, entrar no saca al paciente de ella (ver LoginDialogProvider).
  const loginDialog = useLoginDialog();

  function openLogin() {
    setOpen(false);
    loginDialog?.open();
  }

  // Si el refresh token murió, la sesión es "zombie": se cierra en vez de seguir fallando.
  useEffect(() => {
    if (session?.error === "RefreshTokenError") signOut({ redirect: false });
  }, [session?.error]);

  function handleLogout() {
    startLogout(async () => {
      await revokeSession();
      await signOut({ redirect: false });
      setOpen(false);
      // La reserva no se puede mostrar sin sesión: desde ahí se va al inicio. En las páginas
      // públicas (inicio, búsqueda, perfiles) el paciente se queda donde estaba.
      if (pathname.startsWith(routes.booking)) router.push(routes.home);
      router.refresh();
    });
  }

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const solid = Boolean(search) || scrolled || open;

  return (
    <>
      <div ref={sentinelRef} aria-hidden className="absolute inset-x-0 top-0 h-2" />
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-colors duration-200",
          solid ? "border-neutral-200 bg-white" : "border-transparent bg-transparent",
        )}
      >
        <Container
          className={cn(
            "flex h-[4.5rem] items-center justify-between gap-8 py-3",
            !search && "lg:h-[5.5rem]",
          )}
        >
          <Logo />

          {search ? (
            <div className="hidden min-w-0 flex-1 justify-center md:flex">{search}</div>
          ) : (
            <nav aria-label="Principal" className="hidden items-center gap-7 md:flex">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isCurrent(link.href, pathname) ? "page" : undefined}
                  className={cn(navLinkStyles, "aria-[current=page]:text-tertiary-700")}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}

          {user ? (
            <div className="hidden md:block">
              <UserMenu user={user} onLogout={handleLogout} loggingOut={loggingOut} />
            </div>
          ) : (
            // Mientras se lee la sesión se reserva el mismo espacio (invisible) para evitar saltos.
            <div
              className={cn(
                "hidden items-center gap-3 md:flex",
                status === "loading" && "invisible",
              )}
              aria-hidden={status === "loading"}
            >
              {search ? (
                loginDialog ? (
                  <button type="button" onClick={openLogin} className={navLinkStyles}>
                    Iniciar sesión
                  </button>
                ) : (
                  <Link href={routes.login} className={navLinkStyles}>
                    Iniciar sesión
                  </Link>
                )
              ) : (
                <>
                  <Link href={routes.register} className={navLinkStyles}>
                    Crear cuenta
                  </Link>
                  <ButtonLink href={routes.login} variant="soft" size="lg">
                    Iniciar sesión
                  </ButtonLink>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex size-11 items-center justify-center rounded-full text-neutral-900 transition-colors duration-200 hover:bg-neutral-100 md:hidden"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </Container>

        {search && <Container className="flex pb-3 md:hidden">{search}</Container>}

        {open && (
          <div id="menu-movil" className="border-t border-neutral-200 md:hidden">
            <Container className="flex flex-col gap-1 py-4">
              <nav aria-label="Principal móvil" className="flex flex-col">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={isCurrent(link.href, pathname) ? "page" : undefined}
                    className="rounded-md py-3 text-lg font-semibold text-neutral-900 aria-[current=page]:text-tertiary-700"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
              {user ? (
                <div className="mt-3 flex flex-col border-t border-neutral-200 pt-3">
                  <div className="mb-2 flex items-center gap-3 px-3">
                    <Avatar user={user} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="truncate text-xs text-neutral-500">{user.email}</p>
                    </div>
                  </div>
                  <AccountLinks
                    onNavigate={() => setOpen(false)}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                  />
                </div>
              ) : loginDialog ? (
                // El mismo modal sirve para entrar o crear cuenta (con el código al correo).
                <div className="mt-3 flex flex-col gap-2">
                  <Button variant="secondary" size="lg" onClick={openLogin}>
                    Iniciar sesión
                  </Button>
                  <button
                    type="button"
                    onClick={openLogin}
                    className="rounded-md py-3 text-center text-base font-semibold text-neutral-900"
                  >
                    Crear cuenta
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-2">
                  <ButtonLink
                    href={routes.login}
                    variant="secondary"
                    size="lg"
                    onClick={() => setOpen(false)}
                  >
                    Iniciar sesión
                  </ButtonLink>
                  <Link
                    href={routes.register}
                    onClick={() => setOpen(false)}
                    className="rounded-md py-3 text-center text-base font-semibold text-neutral-900"
                  >
                    Crear cuenta
                  </Link>
                </div>
              )}
            </Container>
          </div>
        )}
      </header>
    </>
  );
}
