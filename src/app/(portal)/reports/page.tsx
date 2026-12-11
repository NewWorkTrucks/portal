import { Suspense } from "react";
import ReportsView from "@/components/reports/reports-view";
import SettingsPermissionGate from "@/components/settings/settings-permission-gate";

/** Reports: recipients, email templates, test sends and the send log. Needs the Portal settings permission. */
export default function ReportsPage() {
  // The open tab comes from the address, so the page can't be prerendered.
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <SettingsPermissionGate permission="portal_settings">
        <Suspense fallback={null}>
          <ReportsView />
        </Suspense>
      </SettingsPermissionGate>
    </section>
  );
}
