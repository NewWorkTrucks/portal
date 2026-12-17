import type { TeamMember } from "@/types/team";

// Business memberships are mock data for testing isolation (E4-2).
// Reporting: Morgan reports to Avery; Sam, Quinn and Rowan report to Morgan (G3).
// MOCK ONLY: googleCalendarConnected is mock data for the Team list, removed once the migration is applied.
// Roles follow the personas in the user stories; Leadership are department heads.
export const MOCK_TEAM_MEMBERS: TeamMember[] = [
  { id: "member-avery", googleCalendarConnected: true, name: "Avery", jobTitle: "Development Lead", email: "avery@example.com", role: "admin", businessIds: ["business-nwt", "business-verilot", "business-rwt"] },
  { id: "member-sam", name: "Sam", jobTitle: "Developer", email: "sam@example.com", role: "member", reportsToId: "member-morgan", businessIds: ["business-nwt"] },
  { id: "member-morgan", googleCalendarConnected: true, name: "Morgan", jobTitle: "Operations Manager", email: "morgan@example.com", role: "department_head", reportsToId: "member-avery", businessIds: ["business-nwt", "business-rwt"] },
  { id: "member-quinn", name: "Quinn", jobTitle: "Team Member", email: "quinn@example.com", role: "member", reportsToId: "member-morgan", businessIds: ["business-nwt"] },
  { id: "member-rowan", googleCalendarConnected: true, name: "Rowan", jobTitle: "Team Member", email: "rowan@example.com", role: "member", reportsToId: "member-morgan", businessIds: ["business-nwt", "business-verilot"] },
  { id: "member-jordan", name: "Jordan", jobTitle: "Leadership", email: "jordan@example.com", role: "department_head", businessIds: ["business-nwt", "business-verilot", "business-rwt"] },
  { id: "member-riley", name: "Riley", jobTitle: "Leadership", email: "riley@example.com", role: "department_head", businessIds: ["business-nwt", "business-verilot", "business-rwt"] },
  { id: "member-taylor", name: "Taylor", jobTitle: "Leadership", email: "taylor@example.com", role: "department_head", businessIds: ["business-nwt", "business-verilot", "business-rwt"] },
];
