"use client";

import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId, useMemo, useRef, useState } from "react";
import { normalizeText } from "@/shared/lib/utils/normalize-text";
import { Button } from "@/shared/ui/Button";
import { SpecialtyIcon } from "./SpecialtyIcon";

export type DirectorySpecialty = {
  slug: string;
  name: string;
  description: string | null;
  /** A dónde lleva la especialidad (la búsqueda de especialistas). */
  href: string;
};

type SpecialtiesDirectoryProps = {
  /** Ya ordenadas. Todas van en el HTML: sin JS se ve el listado completo. */
  specialties: DirectorySpecialty[];
  /** Título e introducción (Server Component), a la izquierda del buscador. */
  heading: ReactNode;
};

/** Todas las especialidades con un buscador por nombre que filtra en el navegador. */
export function SpecialtiesDirectory({ specialties, heading }: SpecialtiesDirectoryProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const needle = normalizeText(query);
  const visible = useMemo(
    () =>
      needle
        ? specialties.filter((specialty) => normalizeText(specialty.name).includes(needle))
        : specialties,
    [specialties, needle],
  );

  function clear() {
    setQuery("");
    inputRef.current?.focus();
  }

  return (
    <>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="min-w-0">{heading}</div>
        <div className="relative w-full lg:max-w-md">
          <label htmlFor={inputId} className="sr-only">
            Buscar especialidad
          </label>
          <Search
            aria-hidden
            size={22}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-primary-500"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && setQuery("")}
            placeholder="Buscar especialidad"
            autoComplete="off"
            className="h-14 w-full appearance-none rounded-field border border-neutral-300 bg-white pr-12 pl-13 text-base text-neutral-900 transition-colors duration-200 placeholder:text-neutral-400 hover:border-neutral-400 focus:border-primary-500 focus:ring-3 focus:ring-primary-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={clear}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-neutral-500 transition-colors duration-200 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X aria-hidden size={20} />
            </button>
          )}
        </div>
      </div>

      {/* El total solo se anuncia al buscar: sin búsqueda se ve el listado completo. */}
      <p aria-live="polite" className="mt-10 text-sm text-neutral-500 empty:hidden">
        {needle && visible.length > 0
          ? `${visible.length} ${visible.length === 1 ? "especialidad" : "especialidades"}`
          : ""}
      </p>

      {visible.length > 0 ? (
        <ul className="mt-6 gap-x-16 sm:columns-2">
          {visible.map((specialty) => (
            <li key={specialty.slug} className="break-inside-avoid">
              <DirectoryItem specialty={specialty} />
            </li>
          ))}
        </ul>
      ) : (
        needle && (
          <div className="mt-10 flex flex-col items-start gap-4 border-t border-neutral-200 pt-8">
            <p className="text-neutral-700">No encontramos especialidades para «{query.trim()}».</p>
            <Button variant="secondary" shape="control" onClick={clear}>
              Ver todas
            </Button>
          </div>
        )
      )}
    </>
  );
}

function DirectoryItem({ specialty }: { specialty: DirectorySpecialty }) {
  const { slug, name, description, href } = specialty;
  return (
    <Link
      href={href}
      className="group flex items-center gap-5 border-b border-neutral-200 py-6 transition-colors duration-200"
    >
      <SpecialtyIcon slug={slug} />
      <div className="min-w-0 flex-1">
        <h2 className="text-lg text-neutral-900 transition-colors duration-200 group-hover:text-primary-600 sm:text-xl">
          {name}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-md text-[0.9375rem] text-neutral-500">{description}</p>
        )}
      </div>
      <span
        aria-hidden
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition-colors duration-200 group-hover:bg-primary-50 group-hover:text-primary-600"
      >
        <ChevronRight size={18} />
      </span>
    </Link>
  );
}
