# Changelog

## [0.11.0](https://github.com/NewWorkTrucks/portal/compare/v0.18.0...v0.11.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* needs the server migration that rewrites daily repeats. The client and server must deploy together.

### Features

* add a What's new page with plain-language release notes ([42c14f7](https://github.com/NewWorkTrucks/portal/commit/42c14f74cf4fcdb34072c012ff30a5e065d983a4))
* admins choose card approvers ([499b1f7](https://github.com/NewWorkTrucks/portal/commit/499b1f79f60e357e15c065f243ab3405eac4e815))
* admins choose who approves a proposal and who owns the card ([4ae32bf](https://github.com/NewWorkTrucks/portal/commit/4ae32bf7147c20f63c71bd3306e63691668b831b))
* admins mark company days off for everyone ([5a52069](https://github.com/NewWorkTrucks/portal/commit/5a52069cbb8e5c94dfa3a094ef4e276b5295995b))
* approval graph on cards ([d214037](https://github.com/NewWorkTrucks/portal/commit/d214037ec30a6c204fbdca855579a9c4e99cd003))
* approval steps, Read AI notes and meeting details ([d33251b](https://github.com/NewWorkTrucks/portal/commit/d33251bbb669e74e3f1ead6bb0b10d197f03af6b))
* approve or return cards from the dashboard ([2f303d0](https://github.com/NewWorkTrucks/portal/commit/2f303d0cae5f5d25ffbfbc59b7721d40a7d9b0a3))
* ask for a two-factor code at sign-in ([00481d5](https://github.com/NewWorkTrucks/portal/commit/00481d577546f2193853b819b5734f9eeebcb10c))
* ask people to set up two-factor sign-in in a dialog ([19252d1](https://github.com/NewWorkTrucks/portal/commit/19252d1a348212255de016daed98a2883587ff75))
* client rules for the approver chain ([72be798](https://github.com/NewWorkTrucks/portal/commit/72be7985f1ca3cff9680e2a5876c9cbf3d1ef635))
* desktop push notifications ([1a585cb](https://github.com/NewWorkTrucks/portal/commit/1a585cbec9ce5ee8da6263369c973163701c5f68))
* details and Read AI notes on past meetings ([c97e964](https://github.com/NewWorkTrucks/portal/commit/c97e96425c86d7117e6ef10be43b152a0ac560f6))
* helper operation checkboxes on a card, applied to every helper ([ac0b133](https://github.com/NewWorkTrucks/portal/commit/ac0b133d7baddec4e68da87ff3d518b04c59195c))
* link Google Calendar events to meetings and show Read AI content ([2086f5e](https://github.com/NewWorkTrucks/portal/commit/2086f5e75048bc4a3b9abe41224b5b5dfff39add))
* link Google Calendar events to meetings and show Read AI content ([9957e29](https://github.com/NewWorkTrucks/portal/commit/9957e2954772f07036570198ed05d1f488c14ca7))
* load and act on approval steps ([c675d3c](https://github.com/NewWorkTrucks/portal/commit/c675d3c71616a1505d092b529498ff636d515790))
* meeting details panel on every meeting ([07f8f04](https://github.com/NewWorkTrucks/portal/commit/07f8f0482cb1c1bda194910771eca014547b8389))
* mentions catch-up table with an unread switch ([53a1b3c](https://github.com/NewWorkTrucks/portal/commit/53a1b3c3fb21e33a4f09a9c111c5316aec660186))
* mentions catch-up table with an unread switch ([4f103bf](https://github.com/NewWorkTrucks/portal/commit/4f103bfdcc2833577a7020277e2e3a63355c299d))
* mentions catch-up table with an unread switch ([a2a1c6b](https://github.com/NewWorkTrucks/portal/commit/a2a1c6bd50fdd68a90ab5887c6679f30e1e51998))
* mentions catch-up table with an unread switch ([d503a39](https://github.com/NewWorkTrucks/portal/commit/d503a39686c42adaced7ac0af95bb7643549d866))
* notification sounds ([d69cfa2](https://github.com/NewWorkTrucks/portal/commit/d69cfa26cf6b56d32c473984fa9ecd050b0ceda1))
* notification sounds with a picker for each kind ([5110edf](https://github.com/NewWorkTrucks/portal/commit/5110edf07aabb818507b1db9bb6c24ca61f0a320))
* repeat every weekday instead of daily ([1dc2e42](https://github.com/NewWorkTrucks/portal/commit/1dc2e4294b6a6dfad7389a01ae63f5d330167abb))
* save stand-in approvers to the live database ([a7991b1](https://github.com/NewWorkTrucks/portal/commit/a7991b10d3a52e196edb301696b274a40e2f7636))
* show and reset two-factor sign-in in Team and access ([7927107](https://github.com/NewWorkTrucks/portal/commit/7927107f39f2dd5fece295be3a10156b195e9a99))
* sign in with a username or email ([1372088](https://github.com/NewWorkTrucks/portal/commit/13720882be48746606628df111d22397bc149310))
* stand-in approver on sample data ([c03d7d7](https://github.com/NewWorkTrucks/portal/commit/c03d7d7e1127209658b9a57cc399145513e2588a))
* team list shows connected Google Calendar first, with its logo ([153af62](https://github.com/NewWorkTrucks/portal/commit/153af625611ed65635ff54cc58efbec251f098b2))


### Bug Fixes

* approval graph states, stale steps and failed approver saves ([f31d89f](https://github.com/NewWorkTrucks/portal/commit/f31d89f814c5ac9522eb807faf30e0652f318dc9))
* lay out card notes in the report preview as sections and lists ([9713878](https://github.com/NewWorkTrucks/portal/commit/97138783a8d9c93f23d2543874e5e1c84efe8b7f))
* only owners and helpers post daily updates ([e85431c](https://github.com/NewWorkTrucks/portal/commit/e85431c7a6e26a48eafad09078efd3e3d7f4458a))
* post daily update replaces add update on cards in Working on It ([84d1c41](https://github.com/NewWorkTrucks/portal/commit/84d1c419e677e93554716adb4259e8a3e9b05b89))
* show card notes in the report preview with their formatting, without quotes ([43e11e9](https://github.com/NewWorkTrucks/portal/commit/43e11e929e551d04517ce66654f8ea60dddb9aaa))
* show two-factor refusals plainly and keep other computers signed in ([ac16318](https://github.com/NewWorkTrucks/portal/commit/ac16318da9312b18cb1661eb3ae06b4a5b495e8c))
* team list still loads when the Google Calendar status is unavailable ([ed9fe35](https://github.com/NewWorkTrucks/portal/commit/ed9fe35755129756db621aaf0322e2d7a9002f21))
* tint the corner glow with the chosen theme color ([064c3e0](https://github.com/NewWorkTrucks/portal/commit/064c3e0634eb29d0d9e73d20a4b452874c58b1c2))
* unread only switch is on by default ([99ed14d](https://github.com/NewWorkTrucks/portal/commit/99ed14d3610ffdba6ba6436ee0280c0ac6f15e21))
* unread only switch is on by default ([888d694](https://github.com/NewWorkTrucks/portal/commit/888d6948654dc4138313870dd391f3ccba31dc78))
* unread only switch is on by default ([e43e250](https://github.com/NewWorkTrucks/portal/commit/e43e25007636f8eb8299b4736e11ef262666cddb))


### Miscellaneous Chores

* release 0.11.0 ([6f4ecae](https://github.com/NewWorkTrucks/portal/commit/6f4ecaef048a989be651a7faa6a80faaf01ec596))

## [0.11.0](https://github.com/NewWorkTrucks/portal/compare/v0.10.0...v0.11.0) (2026-12-16)


### Features

* helper operation checkboxes on a card, applied to every helper ([ac0b133](https://github.com/NewWorkTrucks/portal/commit/ac0b133))
* sign in with a username or email ([1372088](https://github.com/NewWorkTrucks/portal/commit/1372088))
