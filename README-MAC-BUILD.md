# RhythmGarden — Mac build handoff

This folder contains the source and pinned MediaPipe Full model needed to build RhythmGarden for macOS. It does not contain a signed Mac release. The current application is an experimental desktop companion; its head-position output is not a health or comfort assessment, and its friend-sharing features are simulated.

## For Codex on the Mac

1. Use a Mac with macOS, Xcode command-line tools, Node.js 24 LTS and npm. Extract the folder and work inside it. Build for the Mac's architecture first (Apple Silicon: arm64; Intel: x64). The toolchain downloads dependencies and Electron, so it needs internet access during setup. The model is bundled and verified against its pinned manifest.
2. Install dependencies and run the source checks:

```sh
npm ci
npm ci --prefix posture-engine
npm test --prefix posture-engine
node tests/source-history-recovery.cjs
node tests/source-controls-placement.cjs
node tests/source-tracking-quality.cjs
```

3. Build a DMG and ZIP on the Mac:

```sh
npm run package:mac -- --arch=arm64
# For an Intel Mac instead:
# npm run package:mac -- --arch=x64
```

The output is under `out/make/`. The build verifies the model hash, bundles the worker, and includes the font, WASM and model in the app. Inspect the DMG contents and check that the app opens, the companion controls are accessible and do not cover the garden, language choices work, and history and deletion work. Use an isolated test profile where feasible. Test camera permission, calibration, break, and camera release only with the Mac user's explicit consent. Don't claim tracker accuracy based on this smoke check. Check Intel and Apple Silicon separately if distributing both builds.

4. For a normal public-facing Mac release, sign with an installed **Developer ID Application** certificate and notarize with Apple. Set `RG_MAC_SIGN=1`, `APPLE_ID`, `APPLE_TEAM_ID`, and `APPLE_APP_SPECIFIC_PASSWORD` securely in the build environment (never commit, print, or include credentials in the package). Then rerun the build. Verify the app and DMG signatures, notarization/stapling and Gatekeeper behavior on a clean Mac. The supplied `build-resources/entitlements.mac.plist` includes camera and JIT permissions; review these against the actual signed build.

An unsigned build is for controlled developer testing and may be blocked by macOS. Do not present it as signed, notarized, or verified. The app currently has no automatic update service. Windows signing is separate.

## Privacy and release scope

Camera frames are processed locally and the app does not intentionally save video. Existing SDK/network behavior has not had a complete distribution privacy audit; do not make a stronger offline or privacy claim without checking. Local session history is stored on the tester's machine. The model and font licenses and the Apple distribution requirements should be reviewed before wider release. No personal session data, credentials, `node_modules`, or existing app data is included in this handoff.

The development-only DMG dependency tree currently reports a high-severity `image-size` ICNS parser denial-of-service advisory with no upstream fix reported by npm audit. Only use the provided trusted icon, do not process untrusted ICNS files during a build, and recheck dependencies before distributing. `npm audit --omit=dev` reported no vulnerabilities on the Windows preparation machine; that is not a complete security review.

## Notes on the Windows preparation

The Windows-built Mac ZIPs, if received separately, are unsigned and were not run on a Mac. Build and validate the DMG on macOS rather than treating those ZIPs as a completed release. The source regression checks use mocks and synthetic data; they do not replace testing the packaged Mac app. No Computer Use or webcam access is needed to run them.
