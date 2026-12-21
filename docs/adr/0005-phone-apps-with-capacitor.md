# The iPhone and Android apps wrap the React web app with Capacitor

Status: proposed. Waiting for the real-phone test and Clement's sign-off (CE-6).

Renters plan on a laptop and act on a phone, so the phone apps matter as much as the web app. The question was whether the store apps reuse the React web app (ADR 0003) or get their own native interface. One person working a few hours a week can't keep two interfaces in step, so the apps wrap the web app with [Capacitor](https://capacitorjs.com). Capacitor gives the web app native push, camera and file access through plugins. Every screen is built once, from the components in `apps/web/src/ui/`, and works at phone and desktop widths.

## What was checked (2026-12-21)

**Capacitor today.** Version 9 is current. It needs Node 24 or newer (the repo is on Node 22), Xcode 27, iOS 16 or newer, and Android minSdk 26. A test app with the camera and local notification plugins installed and generated its Android project cleanly. Building and running it needs Android Studio and a phone, so that part is Clement's.

**Phase 1 features in a wrapped web app.**

| Feature                     | Works in a wrapper? | Note                                                                                                                                                                                                                                                             |
| --------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reminders (CE-45, CE-46)    | Yes                 | Native push through a plugin. On iPhone this is better than the web, where push only works for sites added to the Home Screen                                                                                                                                    |
| Move-out Photos (CE-49)     | Yes                 | Camera plugin, or a plain file input with the camera as a source                                                                                                                                                                                                 |
| Lease Finder (CE-37)        | Yes                 | pdf.js runs in the WebView, and the file picker opens the phone's files                                                                                                                                                                                          |
| Offline (CE-55)             | Yes, with a change  | The app shell ships inside the app, so it always opens. As far as I can tell, the iPhone WebView doesn't run service workers for a bundled app (to confirm on an iPhone). So the offline queue of check-offs should live in IndexedDB, not in the service worker |
| Sign in with Google (CE-32) | Yes, with a change  | Google blocks its sign-in page inside embedded WebViews. The app has to open the system browser or use a native sign-in plugin. Email links work as they are                                                                                                     |
| App Store review            | Likely yes          | Apple rejects apps that are only a website (guideline 4.2). Reminders, the camera and offline use give it real app features. The listing has to show them                                                                                                        |

Nothing in Phase 1 is out of reach for a wrapped app. Two features need a different approach on the phone: the offline queue and Google sign-in. Their tickets should say so.

**Option B estimate.** For the Today and Plan screens in Kotlin Multiplatform with Compose, I estimate 5 to 8 extra days. That covers the two screens, an API client in Kotlin and their tests, plus every later change made twice. This is an estimate, not a measurement.

## Real-phone test (to do)

The test app is in the project files at `move-out-os/capacitor-test/`, and its README has the steps. Run it on one Android phone and note the results here:

- [ ] Reminder permission prompt appears, and the reminder arrives with the phone locked
- [ ] Camera opens and the photo shows on the page
- [ ] A PDF can be picked from Downloads or Drive
- [ ] The app opens in airplane mode
- [ ] It feels like an app: scrolling, taps, the back button

## Decision

The iPhone and Android apps are the React web app wrapped with Capacitor, in `apps/mobile` when CE-56 starts. Revisit native screens only if renters report a gap the wrapper can't close.

## Consequences

- CE-56 builds the store apps with Capacitor and moves the repo to Node 24 first.
- CE-55 keeps queued check-offs in IndexedDB, so they survive on iPhone where the bundled app has no service worker.
- CE-32 opens Google sign-in in the system browser on the phone apps.
- Every screen stays responsive, as it is now. There's no separate phone design.

## Considered Options

- **B. Kotlin Multiplatform with Compose for the phones, React for the web.** Native feel, and it shows Kotlin. But it means two interfaces for every feature, about 5 to 8 extra days for the first two screens alone, and every later change twice.
- **C. React Native or Expo.** Native components and still TypeScript, but still a second frontend codebase. The shared components in `src/ui` couldn't be reused as they are.
- **PWA only, no store apps.** The cheapest option. But iPhone push only works after the Renter adds the site to the Home Screen, which few people do. Store presence (CE-57) is also in scope.
