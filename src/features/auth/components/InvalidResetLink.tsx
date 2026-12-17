import { Clock } from "lucide-react";
import { routes } from "@/shared/config/routes";
import { ButtonLink } from "@/shared/ui/Button";
import { AuthCard } from "./AuthCard";
import { AuthIcon } from "./AuthIcon";
import { BackToLoginLink } from "./BackToLoginLink";

/** Enlace de recuperación sin token, inválido, expirado o ya usado. */
export function InvalidResetLink() {
  return (
    <AuthCard
      icon={<AuthIcon icon={Clock} tone="warning" />}
      title="Este enlace ya no es válido"
      description="El enlace ha expirado o ya fue utilizado. Solicita uno nuevo para recuperar tu contraseña."
      footer={<BackToLoginLink />}
    >
      <ButtonLink href={routes.forgotPassword} size="lg" className="w-full">
        Solicitar nuevo enlace
      </ButtonLink>
    </AuthCard>
  );
}
