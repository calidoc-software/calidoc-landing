export const routes = {
  home: "/",
  /** Búsqueda: `/especialistas/{especialidad}/{departamento}?modalidad=…` (ver `doctorSearchHref`). */
  specialists: "/especialistas",
  about: "/nosotros",
  howItWorks: "/#como-funciona",
  /** Todas las especialidades, con buscador por nombre. */
  specialties: "/especialidades",
  forDoctors: "/#profesionales",
  login: "/login",
  register: "/registro",
  registerVerify: "/registro/verificar",
  forgotPassword: "/recuperar-contrasena",
  resetPassword: "/restablecer-contrasena",
  /** Abren el portal con la sesión (código de traspaso): `/paciente/citas` y `/paciente/perfil`. */
  myAppointments: "/mis-citas",
  myProfile: "/mi-perfil",
  /** Reserva de una cita: `/agendar/{doctorId}?sede=…&horario=…`. */
  booking: "/agendar",
  terms: "/terminos",
  privacy: "/privacidad",
} as const;
