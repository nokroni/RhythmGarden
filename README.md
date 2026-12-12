# RhythmGarden 1.1.0

RhythmGarden is a desktop companion for work and breaks. A private flower reflects changes from a personal posture reference. A separate pet can show a work or break status. Camera use is optional. The flower is an experimental visual cue and cannot assess health or comfort.

## Try the revised companion on Windows

[Windows x64 installer](https://github.com/nokroni/RhythmGarden/releases/download/v1.1.0/RhythmGarden-Setup-1.1.0.exe) · [Portable ZIP](https://github.com/nokroni/RhythmGarden/releases/download/v1.1.0/RhythmGarden-1.1.0-win-x64.zip) · [Release notes and checksums](https://github.com/nokroni/RhythmGarden/releases/tag/v1.1.0)

Close any running copy before switching versions. Run the installer or extract the entire portable ZIP and open `RhythmGarden.exe`. Both Windows builds are unsigned, so Windows may display a warning.

Choose **Try a sample session** on the welcome screen to start with a simulated camera and a sample friend named Alex. This option never needs the computer’s camera. A returning user with an unfinished session can open **Session controls** to finish and archive their work before starting another session.

1. Select **Take a break**. The heading changes from **Working** to **On break**, even with the other controls closed.
2. Select **Resume work** and **Resume with camera off**. To try the alternative, take a second break, choose **Recalibrate & resume** and confirm the new reference. The sample session simulates the reference. In an ordinary session that choice requests a real camera preview.
3. Open **Session controls** and select **Hide pet status**. You can keep the panel open or hide it. The main break action stays available either way.
4. Open **Garden & friends**. Alex is working. Select **Back to companion** and check that the camera is still off and pet sharing is hidden.

In a regular session use **Create a garden**, enter `garden-demo` under **Join a garden**, or choose **Continue alone**. Sharing and invitations are local simulations. **End & archive** saves the timeline on this device. **Take a break** keeps the same session open.

## Build and check from source

Use Node.js 24 LTS and npm. Run these commands from the repository root.

```sh
npm ci
npm ci --prefix posture-engine
npm run release:prepare
npm test
npm run test:desktop
npm start
```

The build checks the bundled MediaPipe Full model before preparing the sensing worker. The desktop regression suite runs in an isolated test profile with camera access blocked. It covers the four study tasks, both resume choices, cancellation, permission denial, saved state, the member and solo paths, layout and local history. The sensing tests use synthetic inputs. They cannot establish real-world accuracy. A live camera test requires the user’s consent.

For a Windows installer run `npm run package:windows` on Windows. The installer is in `out/make/squirrel.windows/x64/` and the unpacked application is in `out/RhythmGarden-win32-x64/`. If dependencies are already installed, set `RG_ELECTRON_ZIP_DIR` to a directory containing the matching cached Electron distribution ZIP to package offline. To repeat the desktop test against that build, set `RG_TEST_EXECUTABLE` to the full path of the unpacked executable. Set `RG_TEST_SHOTS` to an optional directory for local test screenshots.

## Build on macOS

A Mac and Xcode command-line tools are required. Install both sets of dependencies as above, then run `npm run package:mac -- --arch=arm64`. Use `--arch=x64` for Intel Macs. The DMG and ZIP go under `out/make/`. The builds are unsigned by default. See `README-MAC-BUILD.md` for signing, notarization and testing details, including the known build-tool advisory. This release has not been tested on a Mac.

## Privacy, limitations and assets

The app processes camera frames on the device and does not intentionally save video. Session history is stored locally. The camera stops on a break and does not restart on a return to the companion unless the user chooses to enable it. The SDK and all network paths have not received a full privacy audit. Head turns and shoulder movement may produce misleading cues. The prototype has no live friend service or automatic update service.

The interface uses Jua by The Jua Project Authors and Enka Dot Gothic 24 by Enthiesia. Their SIL Open Font License files are included under `public/fonts/`. The app uses the bundled MediaPipe model for local observation and Electron for the desktop runtime.
