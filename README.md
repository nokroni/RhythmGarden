# RhythmGarden

RhythmGarden is a small desktop companion for work and breaks, with a pixel garden and optional local camera tracking. This is an experimental prototype for testing; its head-position indicator is not a health or comfort assessment. Friend status and invitations are simulated.

## Try the Windows app

Download `RhythmGarden-Setup.exe` from this repository's **Releases** page and open it. The current installer is unsigned and Windows may display a warning. Close an existing RhythmGarden instance before installing an update. No terminal or development tools are needed for the installer.

## Build on macOS

A Mac is needed to build and test the Mac installer. Install Node.js 24 LTS, npm and Xcode command-line tools. In a terminal in this folder:

```sh
npm ci
npm ci --prefix posture-engine
npm run package:mac -- --arch=arm64
```

Use `--arch=x64` for Intel Macs. The DMG and ZIP are created under `out/make/`. The app is unsigned by default; macOS may block it. `README-MAC-BUILD.md` has signing, notarization, and testing details. The Mac package has not yet been verified on a Mac.

## Run or build from source

Install the dependencies, build the local tracking worker and app, and start it:

```sh
npm ci
npm ci --prefix posture-engine
npm run release:prepare
npm start
```

For a Windows installer, run `npm run package:windows` on Windows. The project includes the pinned MediaPipe Full model; the build verifies its hash. For focused source checks run:

```sh
npm test --prefix posture-engine
node tests/source-history-recovery.cjs
node tests/source-controls-placement.cjs
node tests/source-tracking-quality.cjs
```

These checks use synthetic inputs and mocks; they do not validate tracking accuracy in real-world use. A live camera check requires the user's consent.

## Privacy and prototype status

Camera use is optional. The app processes frames locally and does not intentionally save video. Session history is stored on the user's device. The SDK and every runtime network path have not received a complete privacy audit. The current model can misread head or shoulder movement. This prototype has no real friend-sharing service and no automatic update service.

See `README-MAC-BUILD.md` for the known build-tool advisory and Mac build notes. The font's license is included under `public/fonts/`.
