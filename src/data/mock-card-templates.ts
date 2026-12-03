import type { CardTemplate } from "@/types/card-template";

const MOCK_STARTER_CARD_TEMPLATES: CardTemplate[] = [
  {
    id: "card-template-vendor-onboarding",
    name: "Vendor onboarding",
    fields: {
      title: "Onboard new vendor",
      description: "Collect the paperwork and set the vendor up in the portal.",
      priority: "high",
      estimatedTurnaround: { amount: 3, unit: "days" },
      subtaskTitles: ["Collect insurance certificate", "Collect W-9", "Set up portal access"],
    },
  },
  {
    id: "card-template-weekly-report",
    name: "Weekly report",
    fields: {
      title: "Weekly report",
      description: "",
      priority: "medium",
      estimatedTurnaround: { amount: 2, unit: "hours" },
      subtaskTitles: [],
    },
  },
];

// Sample data keeps each person's templates for as long as the tab is open, like the database would.
const mockCardTemplatesByUserId = new Map<string, CardTemplate[]>();

export function getMockCardTemplates(userId: string): CardTemplate[] {
  return mockCardTemplatesByUserId.get(userId) ?? MOCK_STARTER_CARD_TEMPLATES;
}

export function setMockCardTemplates(userId: string, cardTemplates: CardTemplate[]) {
  mockCardTemplatesByUserId.set(userId, cardTemplates);
}
