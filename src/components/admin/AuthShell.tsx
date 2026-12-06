import Image from "next/image";
import shield from "@/assets/logo/horra-prime-group-shield.png";

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[6px] border border-navy/10 bg-white p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <Image src={shield} alt="" priority className="h-10 w-auto" sizes="34px" />
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-stone uppercase">Horra Prime Group</p>
            <h1 className="text-title font-semibold text-navy">{title}</h1>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
