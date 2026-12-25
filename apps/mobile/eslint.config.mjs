import base from "@gala/config/eslint";
export default [...base, { ignores: [".expo/**", "ios/**", "android/**", "babel.config.js", "metro.config.js"] }];
