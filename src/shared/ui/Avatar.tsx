"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/shared/lib/utils/cn";

export type AvatarPerson = {
  firstName: string;
  lastName: string;
  profilePhotoUrl: string | null;
};

const initialsOf = ({ firstName, lastName }: AvatarPerson) =>
  `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();

/**
 * Foto de la persona o, si no tiene (o no carga), sus iniciales sobre turquesa. Con `online`, un
 * punto verde abajo a la derecha indica la sesión iniciada (decorativo: el estado ya lo dice el
 * aria-label de quien lo usa).
 */
export function Avatar({
  user,
  online = false,
  className,
}: {
  user: AvatarPerson;
  online?: boolean;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const photo = user.profilePhotoUrl;
  const showPhoto = photo && failedUrl !== photo;

  return (
    <span className={cn("relative inline-flex size-11 shrink-0", className)}>
      <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-tertiary-50 font-semibold text-tertiary-700">
        {showPhoto ? (
          <Image
            src={photo}
            alt=""
            width={56}
            height={56}
            onError={() => setFailedUrl(photo)}
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{initialsOf(user)}</span>
        )}
      </span>
      {online && (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 size-3 rounded-full bg-secondary-500 ring-2 ring-white"
        />
      )}
    </span>
  );
}
