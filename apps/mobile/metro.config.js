// Expo's default config already understands pnpm/Turborepo monorepos (watchFolders + nodeModulesPaths).
const { getDefaultConfig } = require("expo/metro-config");
module.exports = getDefaultConfig(__dirname);
