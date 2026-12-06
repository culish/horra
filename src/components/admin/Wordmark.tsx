import Image from "next/image";
import NextLink from "next/link";
import shield from "@/assets/logo/horra-prime-group-shield.png";

export function Wordmark() {
  return (
    <NextLink href="/admin" className="flex items-center gap-2.5">
      <Image src={shield} alt="" priority className="h-9 w-auto shrink-0" sizes="30px" />
      <span className="text-[0.8rem] leading-tight tracking-[0.14em] text-ivory">
        <span className="font-bold">HORRA</span> <span className="font-medium text-ivory/75">ADMIN</span>
      </span>
    </NextLink>
  );
}
