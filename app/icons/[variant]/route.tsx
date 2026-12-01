import { notFound } from "next/navigation";
import { renderAppIcon, type IconShape } from "@/lib/app-icon";

/** Manifest icons: /icons/192, /icons/512, /icons/maskable (see app/manifest.ts). */
const VARIANTS: Record<string, { size: number; shape: IconShape }> = {
  "192": { size: 192, shape: "disc" },
  "512": { size: 512, shape: "disc" },
  maskable: { size: 512, shape: "maskable" },
};

export function generateStaticParams() {
  return Object.keys(VARIANTS).map((variant) => ({ variant }));
}

export async function GET(_request: Request, { params }: RouteContext<"/icons/[variant]">) {
  const icon = VARIANTS[(await params).variant];
  if (!icon) notFound();
  return renderAppIcon(icon.size, icon.shape);
}
