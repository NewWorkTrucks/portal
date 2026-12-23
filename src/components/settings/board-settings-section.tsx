"use client";

import { Building2, Route } from "lucide-react";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { useDevicePreferences } from "@/components/device-preferences-provider";
import { useOnboardingTour } from "@/components/onboarding-tour-provider";
import GoogleChatTestSettingsSection from "@/components/settings/google-chat-test-settings-section";
import GoogleChatUpdatesSettingsSection from "@/components/settings/google-chat-updates-settings-section";
import ReviewFlowSettingsSection from "@/components/settings/review-flow-settings-section";
import SettingsRow from "@/components/settings/settings-row";
import SettingsSection from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BOARD_CARD_DETAIL_OPTIONS } from "@/constants/board-card-detail";
import { BOARD_BUSINESS_SCOPE_OPTIONS, BOARD_CARD_SCOPE_OPTIONS } from "@/constants/board-scope";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import { TICKET_VIEW_OPTIONS } from "@/constants/ticket-view";
import type { BoardBusinessScope, BoardCardDetail, BoardCardScope, TicketView } from "@/types/device-preferences";

const FIRST_BUSINESS_VALUE = "first";

export default function BoardSettingsSection() {
  const { signedInUser, currentUser, availableBusinesses, currentBusiness } = useCurrentUser();
  const {
    isDoneColumnHidden,
    defaultBusinessId,
    boardCardScope,
    boardBusinessScope,
    boardCardDetail,
    ticketView,
    areSingleKeyShortcutsOn,
    setDoneColumnHidden,
    setDefaultBusinessId,
    setBoardCardScope,
    setBoardBusinessScope,
    setBoardCardDetail,
    setTicketView,
    setSingleKeyShortcutsOn,
  } = useDevicePreferences();
  const { dataMode } = useDataMode();
  const { requestTour } = useOnboardingTour();

  const signedInUserBusinesses = availableBusinesses.filter((business) =>
    signedInUser.businessIds.includes(business.id),
  );
  const defaultBusinessOptions = [
    { value: FIRST_BUSINESS_VALUE, label: "First in the list" },
    ...signedInUserBusinesses.map((business) => ({ value: business.id, label: business.name })),
  ];
  const selectedDefaultBusinessValue = signedInUserBusinesses.some((business) => business.id === defaultBusinessId)
    ? (defaultBusinessId as string)
    : FIRST_BUSINESS_VALUE;

  // G13: only heads and admins can widen the board; members always see their own cards.
  const canViewAllCards = KANBAN_ROLE_DEFINITIONS[currentUser.role].capabilities.canViewAllCards;
  const canViewAllBusinesses = KANBAN_ROLE_DEFINITIONS[currentUser.role].capabilities.canViewAllBusinesses;

  function handleChangeDefaultBusiness(selectedValue: string | null) {
    setDefaultBusinessId(!selectedValue || selectedValue === FIRST_BUSINESS_VALUE ? null : selectedValue);
  }

  function handleChangeCardScope(selectedValue: BoardCardScope | null) {
    if (selectedValue) {
      setBoardCardScope(selectedValue);
    }
  }

  function handleChangeBusinessScope(selectedValue: BoardBusinessScope | null) {
    if (selectedValue) {
      setBoardBusinessScope(selectedValue);
    }
  }

  function handleChangeCardDetail(selectedValue: BoardCardDetail | null) {
    if (selectedValue) {
      setBoardCardDetail(selectedValue);
    }
  }

  function handleChangeTicketView(selectedValue: TicketView | null) {
    if (selectedValue) {
      setTicketView(selectedValue);
    }
  }

  return (
    <>
      <SettingsSection title="Board" description="How the Kanban board opens on this device.">
        {signedInUserBusinesses.length > 1 && (
          <SettingsRow
            controlId="settings-default-business"
            label="Default business"
            description="The business the portal opens on. You can still switch from the header."
          >
            <Select
              items={defaultBusinessOptions}
              value={selectedDefaultBusinessValue}
              onValueChange={handleChangeDefaultBusiness}
            >
              <SelectTrigger id="settings-default-business" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {defaultBusinessOptions.map((businessOption) => (
                  <SelectItem key={businessOption.value} value={businessOption.value}>
                    <Building2 aria-hidden />
                    {businessOption.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsRow>
        )}

        {canViewAllCards && (
          <>
            <SettingsRow
              controlId="settings-board-card-scope"
              label="Cards"
              description="Show only the cards you own, gave out or review, or everyone's cards."
            >
              <Select items={BOARD_CARD_SCOPE_OPTIONS} value={boardCardScope} onValueChange={handleChangeCardScope}>
                <SelectTrigger id="settings-board-card-scope" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BOARD_CARD_SCOPE_OPTIONS.map((cardScopeOption) => (
                    <SelectItem key={cardScopeOption.value} value={cardScopeOption.value}>
                      <cardScopeOption.Icon aria-hidden />
                      {cardScopeOption.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsRow>

            {canViewAllBusinesses && (
            <SettingsRow
              controlId="settings-board-business-scope"
              label="Businesses"
              description="Show the business picked in the header, or all of yours with each card tagged by business."
            >
              <Select
                items={BOARD_BUSINESS_SCOPE_OPTIONS}
                value={boardBusinessScope}
                onValueChange={handleChangeBusinessScope}
              >
                <SelectTrigger id="settings-board-business-scope" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BOARD_BUSINESS_SCOPE_OPTIONS.map((businessScopeOption) => (
                    <SelectItem key={businessScopeOption.value} value={businessScopeOption.value}>
                      <businessScopeOption.Icon aria-hidden />
                      {businessScopeOption.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsRow>
            )}
          </>
        )}

        <SettingsRow
          controlId="settings-board-card-detail"
          label="Card detail"
          description="Calm shows the essentials. Pause on a card to preview the rest."
        >
          <Select items={BOARD_CARD_DETAIL_OPTIONS} value={boardCardDetail} onValueChange={handleChangeCardDetail}>
            <SelectTrigger id="settings-board-card-detail" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BOARD_CARD_DETAIL_OPTIONS.map((cardDetailOption) => (
                <SelectItem key={cardDetailOption.value} value={cardDetailOption.value}>
                  <cardDetailOption.Icon aria-hidden />
                  {cardDetailOption.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>

        <SettingsRow
          controlId="settings-ticket-view"
          label="How tickets open"
          description="Beside the board or in a large pop-up over it. Phones always use a bottom drawer."
        >
          <Select items={TICKET_VIEW_OPTIONS} value={ticketView} onValueChange={handleChangeTicketView}>
            <SelectTrigger id="settings-ticket-view" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_VIEW_OPTIONS.map((ticketViewOption) => (
                <SelectItem key={ticketViewOption.value} value={ticketViewOption.value}>
                  <ticketViewOption.Icon aria-hidden />
                  {ticketViewOption.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>

        <SettingsRow
          controlId="settings-hide-done-column"
          label="Hide the Done column"
          description="Keeps finished work out of the way. Filtering by Done still shows it."
        >
          <Switch
            id="settings-hide-done-column"
            aria-labelledby="settings-hide-done-column-label"
            aria-describedby="settings-hide-done-column-description"
            checked={isDoneColumnHidden}
            onCheckedChange={setDoneColumnHidden}
          />
        </SettingsRow>

        <SettingsRow
          controlId="settings-single-key-shortcuts"
          label="Single-key shortcuts"
          description="Use /, N and ? on the board. Turn this off if they get in the way, for example with voice control. Shortcuts with ⌘ or Ctrl still work."
        >
          <Switch
            id="settings-single-key-shortcuts"
            aria-labelledby="settings-single-key-shortcuts-label"
            aria-describedby="settings-single-key-shortcuts-description"
            checked={areSingleKeyShortcutsOn}
            onCheckedChange={setSingleKeyShortcutsOn}
          />
        </SettingsRow>

        <SettingsRow controlId="settings-take-tour" label="Onboarding tour" description="A short walk through the board's main features.">
          <Button id="settings-take-tour" variant="outline" onClick={() => requestTour("kanban")}>
            <Route aria-hidden />
            Take the tour
          </Button>
        </SettingsRow>
      </SettingsSection>
      <ReviewFlowSettingsSection />

      {/* Keyed so one business's or data mode's flags never show for another. */}
      <GoogleChatUpdatesSettingsSection key={`${currentBusiness.id}-${dataMode}`} />
      {/* Keyed so a test result never carries over to another business. */}
      <GoogleChatTestSettingsSection key={currentBusiness.id} />
    </>
  );
}
