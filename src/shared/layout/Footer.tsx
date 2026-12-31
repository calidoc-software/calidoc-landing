import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { routes } from "@/shared/config/routes";
import { Container } from "./Container";

type FooterLink = { label: string; href: string };

/** "#" marca los destinos que aún no existen. */
const PENDING = "#";

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Para pacientes",
    links: [
      { label: "Buscar especialistas", href: routes.specialists },
      { label: "Especialidades", href: routes.specialtiesSection },
      { label: "¿Cómo funciona?", href: routes.howItWorks },
      { label: "Mis citas", href: routes.myAppointments },
    ],
  },
  {
    title: "Para profesionales",
    links: [
      { label: "Únete a Calidoc", href: PENDING },
      { label: "Planes y beneficios", href: PENDING },
      { label: "Acceso a profesionales", href: PENDING },
    ],
  },
  {
    title: "Ayuda y soporte",
    links: [
      { label: "Preguntas frecuentes", href: PENDING },
      { label: "Contáctanos", href: PENDING },
      { label: "Libro de reclamaciones", href: PENDING },
    ],
  },
];

const legalLinks: FooterLink[] = [
  { label: "Términos y condiciones", href: PENDING },
  { label: "Política de privacidad", href: PENDING },
  { label: "Política de cookies", href: PENDING },
];

function SocialIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const socials: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: "Instagram",
    href: PENDING,
    icon: (
      <SocialIcon>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
      </SocialIcon>
    ),
  },
  {
    label: "Facebook",
    href: PENDING,
    icon: (
      <SocialIcon>
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </SocialIcon>
    ),
  },
  {
    label: "TikTok",
    href: PENDING,
    icon: (
      <SocialIcon>
        <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
        <path d="M14 3c.4 2.6 2 4.2 5 4.5" />
      </SocialIcon>
    ),
  },
];

const linkClass = "text-neutral-500 transition-colors hover:text-primary-600";

export function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-neutral-50">
      <Container className="py-12 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-12">
          <div>
            <Link
              href={routes.home}
              aria-label="Calidoc, ir al inicio"
              className="inline-flex rounded-md"
            >
              <Image
                src="/logos/logotype.svg"
                alt=""
                width={500}
                height={158}
                className="h-10 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-xs text-neutral-500">
              Acercamos la salud a las personas, estés donde estés.
            </p>
            <ul className="mt-5 flex items-center gap-4">
              {socials.map(({ label, href, icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    aria-label={label}
                    className="flex size-9 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-primary-50 hover:text-primary-600"
                  >
                    {icon}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {columns.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
              <ul className="mt-4 space-y-3">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    {/* /mis-citas pide un código de traspaso al portal en cada visita: sin prefetch. */}
                    <Link
                      href={href}
                      prefetch={href === routes.myAppointments ? false : undefined}
                      className={linkClass}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 border-t border-neutral-200 pt-6 text-sm text-neutral-500">
          <p>
            <strong className="font-semibold text-neutral-900">
              Calidoc no atiende emergencias.
            </strong>{" "}
            Si tienes una urgencia, acude al centro de salud más cercano o llama al servicio de
            emergencias de tu localidad.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Calidoc. Todos los derechos reservados.</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {legalLinks.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className={linkClass}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </footer>
  );
}
