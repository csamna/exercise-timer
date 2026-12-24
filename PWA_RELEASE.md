# PWA manual version management

The active release is selected in Cache Storage, separately from the newest published version. The settings UI checks for updates and only switches the active release after explicit approval and complete download. No server beyond GitHub Pages is required.

## Publishing the next version

1. Update app functionality, the visible version in index.html, and the root html element's data-pwa-version attribute. Keep the localStorage data key and app origin/scope stable.
2. Copy the release's complete file set listed in version.json into a NEW immutable directory releases/v<version>/, including index.html and pwa.js. Never overwrite an older release directory. The root files can mirror the latest release for first visits.
3. Only after the release files are present, publish the matching version.json containing the numeric dotted version and flat filenames. Prefer a single Git commit. Keep the URL of the manifest, app ID, and sw.js unchanged.
4. Do not modify sw.js for routine app releases. It reads version.json from the network and will not automatically switch an existing user's active release.
5. Run node tests/pwa-version.test.js and test installation, offline use, update failure, data preservation, and explicit update on a real device.

The current and immediately previous downloaded releases remain cached. The app blocks updates while a workout is running or paused and asks the user to close other open windows of the same app. Browser storage eviction, clearing site data, and Android-managed WebAPK icon/manifest refresh remain outside the app's full control. First-time installation obtains the current latest release; existing installations need one normal migration to version 1.92 before this manual workflow takes effect.

The app-specific PWAUpdateHooks integration is optional for other apps: canUpdate can prevent interruption, beforeUpdate can save state before the release switch.
