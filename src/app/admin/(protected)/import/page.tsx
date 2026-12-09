import { ImportPanel } from "@/components/admin/ImportPanel";
import { requireUser } from "@/lib/admin/guard";

export default async function AdminImportPage() {
  await requireUser();
  return (
    <>
      <div className="db-adm-top">
        <div>
          <p className="db-adm-date">Photos + données du riad en une fois</p>
          <h1 className="db-adm-h1">Import des données réelles</h1>
        </div>
      </div>
      <ImportPanel />
    </>
  );
}
