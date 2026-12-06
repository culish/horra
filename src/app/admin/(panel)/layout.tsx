import { Suspense } from "react";
import NextLink from "next/link";
import { CreditCard, Inbox, KeyRound, LayoutDashboard, Link2, LogOut, Tag, Users } from "lucide-react";
import { Wordmark } from "@/components/admin/Wordmark";
import { can, getSessionUser, roleLabels } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";
import { connection } from "next/server";
import { logout } from "../actions";

export const instant = false;

/** Shell of the signed-in staff area. Each page checks the session and permission itself. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="border-b border-navy/10 bg-navy text-ivory md:sticky md:top-0 md:h-dvh md:w-64 md:shrink-0 md:border-b-0">
        <div className="flex h-full flex-col gap-6 p-4 md:p-5">
          <Wordmark />
          <Suspense fallback={null}>
            <Nav />
          </Suspense>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}

const link =
  "flex items-center gap-2.5 rounded-[3px] px-3 py-2 text-[0.9rem] text-mist hover:bg-white/10 hover:text-ivory";

async function Nav() {
  await connection();
  if (await dbProblem()) return null;
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <>
      <nav aria-label="Menu admin" className="flex flex-wrap gap-1 md:flex-col">
        <NextLink href="/admin" className={link}>
          <LayoutDashboard className="size-4" /> Ringkasan
        </NextLink>
        <NextLink href="/admin/payments" className={link}>
          <CreditCard className="size-4" /> Pembayaran
        </NextLink>
        {can(user.role, "edit") && (
          <NextLink href="/admin/payment-links" className={link}>
            <Link2 className="size-4" /> Link pembayaran
          </NextLink>
        )}
        {can(user.role, "edit") && (
          <NextLink href="/admin/prices" className={link}>
            <Tag className="size-4" /> Harga
          </NextLink>
        )}
        <NextLink href="/admin/inquiries" className={link}>
          <Inbox className="size-4" /> Inquiry
        </NextLink>
        {can(user.role, "manageUsers") && (
          <NextLink href="/admin/users" className={link}>
            <Users className="size-4" /> Kelola user
          </NextLink>
        )}
        <NextLink href="/admin/account" className={link}>
          <KeyRound className="size-4" /> Akun saya
        </NextLink>
      </nav>
      <div className="mt-auto border-t border-white/15 pt-4 text-sm">
        <p className="font-semibold text-ivory">{user.name}</p>
        <p className="text-mist">{roleLabels[user.role]}</p>
        <form action={logout} className="mt-3">
          <button type="submit" className="flex items-center gap-2 text-mist hover:text-ivory">
            <LogOut className="size-4" /> Keluar
          </button>
        </form>
      </div>
    </>
  );
}
