"use client";

import Image from "next/image";
import { useState } from "react";
import type { DoctorListItem } from "../types";

/** Foto del doctor o, si no tiene (o falla la carga), sus iniciales sobre fondo turquesa. */
export function DoctorAvatar({ doctor }: { doctor: DoctorListItem }) {
  const [failed, setFailed] = useState(false);
  if (doctor.photoUrl && !failed) {
    return (
      <Image
        src={doctor.photoUrl}
        alt=""
        width={52}
        height={52}
        onError={() => setFailed(true)}
        className="size-13 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-13 shrink-0 place-items-center rounded-full bg-tertiary-50 text-lg font-semibold text-tertiary-700"
    >
      {doctor.initials}
    </span>
  );
}
