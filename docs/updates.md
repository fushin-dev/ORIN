# How a new version reaches people

ORIN looks at the releases of its GitHub repository: 20 seconds after it starts and every 6 hours. A new version is downloaded quietly, its SHA-512 is compared with the release, and it is installed when the person quits ORIN or presses **Restart and install**. A file that does not match is thrown away. **Update automatically** in Settings turns the looking off; **Check now** works either way.

## Once, before the first release

1. Releases made by GitHub (`.github/workflows/release.yml`) fill in `owner` and `repo` by themselves. Only for `npm run release` on your own computer put the real names in `package.json` → `build.publish`. A build with `OWNER`/`REPO` never looks for updates.
2. People must install ORIN with the installer. A copy started with `npm start` does not update itself.

## Every release

1. Raise `version` in `package.json`.
2. Run `npm test` and `npm run test:desk`.
3. Push a tag with the same version, such as `v0.2.0`. GitHub runs the tests, makes the installer and puts it, with `latest.yml`, into a **draft** release. (Without GitHub: set `GH_TOKEN` and run `npm run release`.)
4. Read the draft on GitHub and publish it. Only then do people get it.

## Signing

The installer is not signed. Windows SmartScreen therefore warns on the first install, until a code signing certificate is used (`win.signtoolOptions` in electron-builder). The check of the download does not depend on it, but it protects only as well as the GitHub account does: use two-factor sign-in.

## Trying it without publishing

Build two versions with `publish` set to `{ "provider": "generic", "url": "http://127.0.0.1:PORT/" }`, serve the folder of the newer one on that port, and install the older one.
