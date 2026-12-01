import { PageShell } from "@/components/layout/PageShell";
import { DishScanner } from "@/components/scan/DishScanner";
import { scanDish } from "./actions";

export default function ScanADishPage() {
  return (
    <PageShell>
      <DishScanner title="Scan a dish" scan={scanDish} />
    </PageShell>
  );
}
