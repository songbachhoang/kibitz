// The share extension that expo-sharing adds is called "expo-sharing-extension" in the share sheet, and
// keeps the version and build number of the day it was added. This gives it the app's own.
// List it before expo-sharing: mods added first run last, so its files are there by then.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

module.exports = function withShareExtension(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'expo-sharing-extension', 'Info.plist');
      let plist = fs.readFileSync(file, 'utf8');
      const values = {
        CFBundleDisplayName: cfg.name,
        CFBundleShortVersionString: cfg.version,
        CFBundleVersion: cfg.ios?.buildNumber,
      };
      for (const [key, value] of Object.entries(values)) {
        const next = plist.replace(new RegExp(`(<key>${key}</key>\\s*<string>)[^<]*`), `$1${value}`);
        if (!value || !next.includes(`<string>${value}</string>`)) throw new Error(`with-share-extension: couldn't set ${key}`);
        plist = next;
      }
      fs.writeFileSync(file, plist);
      return cfg;
    },
  ]);
};
