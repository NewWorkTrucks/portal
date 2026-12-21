// Sample extra approvers for mock data mode, by name. Kept in memory so the settings page and the
// board agree until the tab is reloaded.
let mockReviewFlowNamesByBusinessId: Record<string, string[]> = { "business-nwt": ["Jordan", "Avery"] };

export function getMockReviewFlowNames(businessId: string): string[] {
  return mockReviewFlowNamesByBusinessId[businessId] ?? [];
}

export function setMockReviewFlowNames(businessId: string, approverNames: string[]) {
  mockReviewFlowNamesByBusinessId = { ...mockReviewFlowNamesByBusinessId, [businessId]: approverNames };
}
