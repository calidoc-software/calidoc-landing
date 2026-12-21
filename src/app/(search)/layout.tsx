import { Footer } from "@/shared/layout/Footer";

/**
 * Páginas de resultados de búsqueda. El header depende de la búsqueda (query params), que un
 * layout no puede leer, así que lo renderiza cada página.
 */
export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-neutral-50">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-neutral-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido
      </a>
      {children}
      <Footer />
    </div>
  );
}
