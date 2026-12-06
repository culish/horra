import { Suspense, type ReactNode } from "react";
import type { VisaProduct } from "@/content/visa-catalog";
import { getVisaCatalog } from "@/lib/prices";

type Render = (catalog: VisaProduct[]) => ReactNode;

async function Load({ children }: { children: Render }) {
  return children(await getVisaCatalog());
}

/** Renders with the current visa prices (from /admin/prices), read per request; the rest of the page stays static. */
export function WithPrices({ children, fallback = null }: { children: Render; fallback?: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <Load>{children}</Load>
    </Suspense>
  );
}
