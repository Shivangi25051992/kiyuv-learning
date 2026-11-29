const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const ownOrigin = path.join(__dirname, 'index.ts');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // React Native needs the exact React version listed in this app. The website's newer copy
  // sits at the top of the monorepo, so React is always resolved from here.
  if (moduleName === 'react' || moduleName.startsWith('react/')) {
    return context.resolveRequest({ ...context, originModulePath: ownOrigin }, moduleName, platform);
  }
  // The shared packages import "./file.js" for files that are really "./file.ts".
  if (
    moduleName.startsWith('.') &&
    moduleName.endsWith('.js') &&
    (context.originModulePath.includes(`${path.sep}packages${path.sep}`) ||
      context.originModulePath.includes(`${path.sep}client${path.sep}src${path.sep}`))
  ) {
    return context.resolveRequest(context, moduleName.slice(0, -3), platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
