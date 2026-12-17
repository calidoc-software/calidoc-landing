import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { routes } from "@/shared/config/routes";

export function BackToLoginLink() {
  return (
    <Link
      href={routes.login}
      className="inline-flex items-center gap-2 text-sm font-semibold text-primary-500 hover:text-primary-400 hover:underline active:text-primary-600"
    >
      <ArrowLeft aria-hidden size={16} />
      Volver a iniciar sesión
    </Link>
  );
}
