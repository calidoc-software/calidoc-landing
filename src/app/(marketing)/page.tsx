import { DoctorSearch } from "@/features/doctors";
import { getDepartments } from "@/features/doctors/server";
import {
  FeaturedSpecialties,
  ForProfessionals,
  Hero,
  HowItWorks,
  staticFeaturedSpecialties,
} from "@/features/home";
import { getPublicSpecialties } from "@/features/specialties/server";

export const revalidate = 3600;

export default async function Home() {
  const [specialties, departments] = await Promise.all([
    getPublicSpecialties().catch((error: unknown) => {
      console.error("No se pudieron cargar las especialidades", error);
      return [];
    }),
    getDepartments().catch((error: unknown) => {
      console.error("No se pudieron cargar los departamentos", error);
      return [];
    }),
  ]);

  return (
    <>
      <Hero
        search={
          <DoctorSearch
            specialties={specialties.map(({ slug, name }) => ({ value: slug, label: name }))}
            cities={departments.map(({ code, name }) => ({ value: code, label: name }))}
          />
        }
      />
      <HowItWorks />
      <FeaturedSpecialties specialties={staticFeaturedSpecialties} />
      <ForProfessionals />
    </>
  );
}
