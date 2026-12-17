import Image from "next/image";
import Link from "next/link";
import { routes } from "@/shared/config/routes";

export function Logo() {
  return (
    <Link href={routes.home} aria-label="Calidoc, ir al inicio" className="inline-flex rounded-md">
      <Image
        src="/logos/isologo-mark.png"
        alt=""
        width={160}
        height={157}
        className="h-11 w-auto md:hidden"
      />
      <Image
        src="/logos/logotype.svg"
        alt=""
        width={500}
        height={158}
        className="hidden h-10 w-auto md:block lg:h-12"
      />
    </Link>
  );
}
