/** Which cards the board shows (G13, US-3.6). Members always see only their own work. */
export type BoardCardScope = "mine" | "all";

/** Whether the board shows the business picked in the header, or every business you belong to. */
export type BoardBusinessScope = "current" | "all";

/** How much each card shows. Calm moves the less urgent details to a preview. */
export type BoardCardDetail = "calm" | "full";

/** Whether a ticket opens in the side panel or in a large pop-up over the board. Phones always use the bottom drawer. */
export type TicketView = "panel" | "popup";

/** Preferences saved in this browser only, because they depend on the device (or are personal habits per device). */
export type DevicePreferences = {
  /** Turns off animations, transitions and blur for slower devices. */
  isLowSpecModeOn: boolean;
  /** Hides the Done column on the board. */
  isDoneColumnHidden: boolean;
  /** Business to open by default; null opens the first one. */
  defaultBusinessId: string | null;
  /** Heads and admins only; members are always on "mine". */
  boardCardScope: BoardCardScope;
  /** Heads and admins only; members always see the current business. */
  boardBusinessScope: BoardBusinessScope;
  boardCardDetail: BoardCardDetail;
  ticketView: TicketView;
  /** Shortcuts without ⌘ or Ctrl. These can misfire with voice control, so people can turn them off. */
  areSingleKeyShortcutsOn: boolean;
};

export type DevicePreferencesContextValue = DevicePreferences & {
  setLowSpecMode: (isLowSpecModeOn: boolean) => void;
  setDoneColumnHidden: (isDoneColumnHidden: boolean) => void;
  setDefaultBusinessId: (defaultBusinessId: string | null) => void;
  setBoardCardScope: (boardCardScope: BoardCardScope) => void;
  setBoardBusinessScope: (boardBusinessScope: BoardBusinessScope) => void;
  setBoardCardDetail: (boardCardDetail: BoardCardDetail) => void;
  setTicketView: (ticketView: TicketView) => void;
  setSingleKeyShortcutsOn: (areSingleKeyShortcutsOn: boolean) => void;
};
