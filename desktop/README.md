# FFL Portal for Mac

An Electron app that shows the live portal (https://portal.nwtos.com) and adds Mac notifications, a Dock unread badge, keeps running when the window is closed, and starts at login. It needs macOS 13 or later.

Portal changes need no new build: the app loads the live site. Build and share a new `.dmg` only when something in `desktop/` changes.

## Run in development

Quit any installed FFL Portal first (FFL Portal menu, Quit). Only one copy can run at a time.

```bash
npm install
npm start                                            # shows the live portal
FFL_PORTAL_URL=http://localhost:3000 npm start       # shows `npm run dev` from the client folder
```

`FFL_PORTAL_URL` is for development only. The packaged app ignores it.

```bash
npm test
```

## Build the installer

```bash
npm run dist
```

This makes a universal (Apple Silicon and Intel) `.dmg` in `dist/`, ad-hoc signed. There is no auto-update.

## Install

1. Open the `.dmg` and drag FFL Portal to Applications.
2. Open it from Applications, not from the `.dmg` or the build folder. macOS refuses notifications when the app runs from a build or temporary folder, so test them only from Applications.
3. The app isn't signed with an Apple developer account, so macOS blocks it the first time. Close the warning, open System Settings, Privacy & Security, scroll to Security and click Open Anyway, then confirm.
4. Allow notifications when asked. FFL Portal menu, Send Test Notification checks that they work.

To update, quit FFL Portal and install the new `.dmg` over the old app.
