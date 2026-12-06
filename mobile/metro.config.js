const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// The analysis code is shared with the web app and lives in ../src/lib (imported as @lib/...).
const sharedLib = path.resolve(__dirname, '../src/lib');
config.watchFolders = [...(config.watchFolders ?? []), sharedLib];
// Packages imported by shared files (chess.js) must come from this app, not the web app's
// node_modules: resolve those imports as if they were made from this folder.
const appOrigin = path.join(__dirname, 'package.json');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromShared = context.originModulePath.startsWith(sharedLib + path.sep);
  const isPackage = !moduleName.startsWith('.') && !path.isAbsolute(moduleName);
  if (fromShared && isPackage) {
    return context.resolveRequest({ ...context, originModulePath: appOrigin }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};
// Stockfish ships as a .wasm asset that the engine WebView loads.
config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];

module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
