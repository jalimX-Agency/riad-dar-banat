import { ImportPanel } from "@/components/admin/ImportPanel";
import { requireUser } from "@/lib/admin/guard";

export default async function AdminImportPage() {
  await requireUser();
  return (
    <>
      <h1 className="text-display-m">Import des données réelles</h1>
      <div className="mt-8">
        <ImportPanel />
      </div>
    </>
  );
}
