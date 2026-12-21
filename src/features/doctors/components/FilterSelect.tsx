"use client";

import { Command } from "cmdk";
import { Check, ChevronDown, type LucideIcon, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";

export type FilterOption = { value: string; label: string };

type FilterSelectProps = {
  /** Título del panel y nombre accesible del control. */
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  /** `chip`: barra de filtros (Penpot 01). `field`: campo del modal (Penpot 17). */
  variant: "chip" | "field";
  /** Texto del botón; por defecto, la etiqueta de la opción elegida. */
  display?: string;
  icon?: LucideIcon;
  searchPlaceholder?: string;
  disabled?: boolean;
  /** Para asociar un `<label>` externo (campos del modal). */
  id?: string;
};

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

const triggerStyles = {
  chip: "h-10 gap-2 rounded-control border-neutral-200 px-3 text-sm",
  field: "h-11 w-full gap-3 rounded-field border-neutral-300 px-3.5 text-[0.9375rem]",
} as const;

/**
 * Selector con panel desplegable (Penpot 18–20): título, buscador opcional y opciones con check.
 * Navegable con teclado (flechas, Enter, Escape) gracias a cmdk.
 */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
  variant,
  display,
  icon: Icon,
  searchPlaceholder,
  disabled = false,
  id,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const commandRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const searchable = Boolean(searchPlaceholder);
  const selected = options.find((option) => option.value === value);

  const needle = normalize(query);
  const results = needle
    ? options.filter((option) => normalize(option.label).includes(needle))
    : options;

  useEffect(() => {
    if (!open) return;
    // Sin buscador, el foco va a la lista para que las flechas funcionen de inmediato.
    if (!searchable) commandRef.current?.focus();
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [open, searchable]);

  function close({ restoreFocus }: { restoreFocus: boolean }) {
    setOpen(false);
    setQuery("");
    if (restoreFocus) triggerRef.current?.focus();
  }

  function select(next: string) {
    close({ restoreFocus: true });
    if (next !== value) onChange(next);
  }

  return (
    <div ref={rootRef} className={cn("relative", variant === "field" && "w-full")}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={
          variant === "chip" ? `${label}: ${display ?? selected?.label ?? ""}` : undefined
        }
        onClick={() => (open ? close({ restoreFocus: false }) : setOpen(true))}
        className={cn(
          "flex items-center border bg-white font-medium text-neutral-900 transition-colors duration-200 hover:border-neutral-400 focus-visible:border-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400",
          triggerStyles[variant],
          open && "border-primary-500 ring-3 ring-primary-500/15",
        )}
      >
        {Icon && <Icon aria-hidden="true" className="size-4.5 shrink-0 text-neutral-500" />}
        <span className="min-w-0 flex-1 truncate text-left">
          {display ?? selected?.label ?? ""}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-neutral-500 transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className={cn(
            "absolute top-full left-0 z-40 mt-2 rounded-xl border border-neutral-200 bg-white p-2 shadow-raised",
            variant === "field" ? "w-full" : "w-72 max-w-[calc(100vw-2rem)]",
          )}
        >
          <p className="px-2 pt-1 pb-2 text-sm font-semibold text-neutral-900">{label}</p>
          <Command
            ref={commandRef}
            label={label}
            shouldFilter={false}
            // El resaltado de teclado arranca en la opción elegida.
            defaultValue={value || "todas"}
            tabIndex={-1}
            className="outline-none"
            onKeyDown={(event) => {
              if (event.key === "Escape" || event.key === "Tab") {
                // Escape no debe cerrar también el modal que contiene al selector.
                if (event.key === "Escape") event.preventDefault();
                event.stopPropagation();
                close({ restoreFocus: event.key === "Escape" });
              }
            }}
          >
            {searchable && (
              <div className="relative mb-1.5">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
                />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder={searchPlaceholder}
                  className="h-10 w-full rounded-field border border-neutral-300 bg-white pr-3 pl-9 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-primary-500 focus:ring-3 focus:ring-primary-500/15 focus:outline-none"
                />
              </div>
            )}
            <Command.List className="max-h-60 overflow-y-auto">
              {results.length === 0 ? (
                <p className="px-2 py-2.5 text-sm text-neutral-500">Sin resultados.</p>
              ) : (
                results.map((option) => {
                  const checked = option.value === value;
                  return (
                    <Command.Item
                      key={option.value || "todas"}
                      value={option.value || "todas"}
                      onSelect={() => select(option.value)}
                      aria-checked={checked}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-[0.9375rem] data-[selected=true]:bg-neutral-100",
                        checked
                          ? "bg-primary-50 font-semibold text-primary-600 data-[selected=true]:bg-primary-100"
                          : "text-neutral-900",
                      )}
                    >
                      {option.label}
                      {checked && <Check aria-hidden="true" className="size-4 shrink-0" />}
                    </Command.Item>
                  );
                })
              )}
            </Command.List>
          </Command>
        </div>
      )}
    </div>
  );
}
