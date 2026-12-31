/**
 * Tags de la caché de datos de Next: única lista de los que existen. Cada fetcher público etiqueta su
 * respuesta con uno (`publicCache([cacheTags.specialties])`) y calidoc-api los envía al webhook
 * `POST /api/revalidate` para regenerar las páginas que usan esos datos. Un tag nuevo se agrega aquí
 * y se avisa a calidoc-api cuándo debe enviarlo.
 */
export const cacheTags = {
  /** `GET /Specialties/public`. Enviar al crear, editar o desactivar una especialidad. */
  specialties: "specialties",
  /** `GET /ubigeo/departments`. Enviar si cambia el catálogo de departamentos. */
  departments: "ubigeo-departments",
  /**
   * Primera página del listado (`GET /Doctors/public`), que va en el HTML de cada búsqueda. Enviar al
   * aprobar, editar o desactivar un doctor, o al cambiar su especialidad o sus sedes.
   */
  doctors: "doctors",
} as const;

export type CacheTag = (typeof cacheTags)[keyof typeof cacheTags];

export const cacheTagValues = Object.values(cacheTags) as [CacheTag, ...CacheTag[]];
