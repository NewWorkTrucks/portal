import { redirect } from "next/navigation";

/** Reports moved to its own page under Admin. Old links land there. */
export default function WeeklyReportsSettingsPage() {
  redirect("/reports");
}
