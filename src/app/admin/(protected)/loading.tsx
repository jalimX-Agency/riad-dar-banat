/** Shown at once on every admin navigation while the server loads the page: the click always answers. */
export default function AdminLoading() {
  return (
    <div className="adm-loading" role="status" aria-live="polite">
      <span className="sr-only">Chargement…</span>
      <div className="adm-sk adm-sk--eyebrow" />
      <div className="adm-sk adm-sk--title" />
      <div className="adm-sk adm-sk--band" />
      <div className="adm-sk adm-sk--block" />
    </div>
  );
}
