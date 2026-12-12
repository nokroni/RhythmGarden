const path = require('node:path');
const fs = require('node:fs/promises');
// The renderer is bundled by Vite; only the installer startup module is required at runtime.
function excludeFromPackage(name) {
  if (!name) return false;
  if (name === '/node_modules') return false;
  if (name.startsWith('/node_modules/')) return !/^\/node_modules\/electron-squirrel-startup(?:\/|$)/.test(name);
  return !/^\/(dist|electron|package\.json)(\/|$)/.test(name);
}
async function trimWindowsLocales({buildPath,platform}) {
  if (platform !== 'win32') return;
  const dir=path.join(buildPath,'locales');
  const keep=new Set(['en-US.pak','en-GB.pak','ja.pak','zh-CN.pak','zh-TW.pak']);
  for (const entry of await fs.readdir(dir,{withFileTypes:true})) {
    if(entry.isFile() && entry.name.endsWith('.pak') && !keep.has(entry.name)) await fs.unlink(path.join(dir,entry.name));
  }
}
const signing = process.platform === 'darwin' && process.env.RG_MAC_SIGN === '1';
if (signing && (!process.env.APPLE_ID || !process.env.APPLE_APP_SPECIFIC_PASSWORD || !process.env.APPLE_TEAM_ID)) throw new Error('Mac signing requires APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD and APPLE_TEAM_ID.');
module.exports = {
  packagerConfig: {
    asar: true,
    extraResource: [path.resolve(__dirname, 'build-resources/THIRD-PARTY-NOTICES.txt')],
    // An optional local Electron distribution lets an offline machine package the app.
    ...(process.env.RG_ELECTRON_ZIP_DIR ? {electronZipDir: path.resolve(process.env.RG_ELECTRON_ZIP_DIR)} : {}),
    executableName: 'RhythmGarden',
    icon: path.resolve(__dirname, 'build-resources/rhythmgarden'),
    appBundleId: 'org.rhythmgarden.desktop',
    appCategoryType: 'public.app-category.productivity',
    extendInfo: {NSCameraUsageDescription: 'RhythmGarden uses your camera, with your permission, to show your head position during a session.'},
    ignore: excludeFromPackage,
    afterExtract: [trimWindowsLocales],
    ...(signing ? {osxSign: {optionsForFile: () => ({entitlements: path.resolve(__dirname,'build-resources/entitlements.mac.plist'), hardenedRuntime: true})}, osxNotarize: {appleId: process.env.APPLE_ID, appleIdPassword: process.env.APPLE_APP_SPECIFIC_PASSWORD, teamId: process.env.APPLE_TEAM_ID}} : {}),
  },
  makers: [
    {name:'@electron-forge/maker-squirrel', config:{
      name:'RhythmGarden',
      setupExe:'RhythmGarden-Setup.exe',
      setupIcon:path.resolve(__dirname,'build-resources/rhythmgarden.ico'),
      // The default NuGet template skips these two Electron distribution files.
      additionalFiles:['LICENSES.chromium.html','version'].map(src=>({
        src, target:'lib\\net45\\'+src,
      })),
      ...(process.env.RG_WIN_CERTIFICATE_FILE ? {
        certificateFile:process.env.RG_WIN_CERTIFICATE_FILE,
        certificatePassword:process.env.RG_WIN_CERTIFICATE_PASSWORD,
      } : {}),
    }},
    {name:'@electron-forge/maker-zip', platforms:['darwin']},
    {name:'@electron-forge/maker-dmg', config:{name:'RhythmGarden'}},
  ],
};
