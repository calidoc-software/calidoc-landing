"use client";

import { LoaderCircle, MapPin, Search, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { geoapifyErrorMessage, searchAddresses } from "../lib/geoapify";
import type { AddressSuggestion } from "../types";

const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 300;

type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; results: AddressSuggestion[] }
  | { kind: "error"; message: string };

type AddressSearchProps = {
  apiKey: string | undefined;
  onSelect: (suggestion: AddressSuggestion) => void;
};

export function AddressSearch({ apiKey, onSelect }: AddressSearchProps) {
  const id = useId();
  const listboxId = `${id}-sugerencias`;
  const hintId = `${id}-ayuda`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Texto de la sugerencia elegida: al mostrarlo en el campo no debe disparar otra búsqueda.
  const [selected, setSelected] = useState<string | null>(null);

  const text = query.trim();
  const canSearch = Boolean(apiKey) && text.length >= MIN_QUERY_LENGTH && query !== selected;

  useEffect(() => {
    if (!apiKey || !canSearch) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setState({ kind: "loading" });
      searchAddresses(text, apiKey, controller.signal)
        .then((results) => {
          setState({ kind: "done", results });
          setActive(-1);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setState({ kind: "error", message: geoapifyErrorMessage(error) });
        });
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [apiKey, canSearch, text]);

  const results = canSearch && state.kind === "done" ? state.results : [];
  const expanded = open && canSearch && state.kind !== "idle";

  function select(suggestion: AddressSuggestion) {
    setQuery(suggestion.formatted);
    setSelected(suggestion.formatted);
    setOpen(false);
    setActive(-1);
    onSelect(suggestion);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!results.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + results.length) % results.length);
    } else if (event.key === "Enter" && expanded) {
      event.preventDefault();
      select(results[Math.max(active, 0)]);
    }
  }

  function clear() {
    setQuery("");
    setState({ kind: "idle" });
    setOpen(false);
    inputRef.current?.focus();
  }

  const hint = !apiKey
    ? "Falta NEXT_PUBLIC_GEOAPIFY_API_KEY en .env.local (reinicia el servidor tras agregarla)."
    : "Escribe al menos 3 caracteres. Solo direcciones del Perú.";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-input`} className="text-sm font-semibold text-neutral-900">
        Buscar dirección
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-tertiary-600"
        />
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          disabled={!apiKey}
          placeholder="Ej. Av. José Larco 345, Miraflores"
          aria-expanded={expanded}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-describedby={hintId}
          aria-activedescendant={
            expanded && active >= 0 ? `${listboxId}-${results[active]?.id}` : undefined
          }
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          className="h-11 w-full rounded-field border border-neutral-300 bg-white pr-10 pl-10 text-base text-neutral-900 transition-colors duration-200 placeholder:text-neutral-400 hover:border-neutral-400 focus:border-primary-500 focus:ring-3 focus:ring-primary-500/15 focus:outline-none focus-visible:outline-none disabled:bg-neutral-100"
        />
        <div className="absolute inset-y-0 right-1 flex items-center">
          {state.kind === "loading" && canSearch ? (
            <LoaderCircle
              aria-hidden="true"
              className="mr-2.5 size-4.5 animate-spin text-neutral-400 motion-reduce:animate-none"
            />
          ) : query ? (
            <button
              type="button"
              onClick={clear}
              aria-label="Borrar búsqueda"
              className="grid size-9 place-items-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Sugerencias de direcciones"
          className={cn(
            "absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-raised",
            !expanded && "hidden",
          )}
        >
          {state.kind === "error" && (
            <p className="px-4 py-3 text-sm font-medium text-error-600">{state.message}</p>
          )}
          {state.kind === "loading" && (
            <p className="px-4 py-3 text-sm text-neutral-500">Buscando direcciones…</p>
          )}
          {state.kind === "done" && !results.length && (
            <p className="px-4 py-3 text-sm text-neutral-500">
              No encontramos direcciones con ese texto.
            </p>
          )}
          {results.map((suggestion, index) => (
            <div
              key={suggestion.id}
              id={`${listboxId}-${suggestion.id}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              // mousedown en vez de click: se dispara antes del blur que cierra la lista.
              onMouseDown={(event) => {
                event.preventDefault();
                select(suggestion);
              }}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "flex cursor-pointer items-start gap-3 px-4 py-3 text-left",
                index === active && "bg-tertiary-50",
              )}
            >
              <MapPin aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-tertiary-600" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-neutral-900">
                  {suggestion.title}
                </span>
                {suggestion.subtitle && (
                  <span className="block truncate text-sm text-neutral-500">
                    {suggestion.subtitle}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
      <p id={hintId} className={cn("text-sm", apiKey ? "text-neutral-500" : "text-error-600")}>
        {hint}
      </p>
    </div>
  );
}
