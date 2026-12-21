export const routes = {
  home: "/",
  specialties: "/especialidades",
  doctors: "/doctores",
  about: "/nosotros",
  howItWorks: "/#como-funciona",
  forDoctors: "/#profesionales",
  login: "/login",
  register: "/registro",
  registerVerify: "/registro/verificar",
  forgotPassword: "/recuperar-contrasena",
  resetPassword: "/restablecer-contrasena",
  myAppointments: "/mis-citas",
  /** Reserva de una cita: `/agendar/{doctorId}?sede=…&horario=…`. */
  booking: "/agendar",
  terms: "/terminos",
  privacy: "/privacidad",
} as const;
