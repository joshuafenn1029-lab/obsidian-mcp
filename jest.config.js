// Neither UTC nor the same all year, so a test notices when "today" is not today on the player's wall.
process.env.TZ = 'America/New_York';

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.{ts,tsx}'],
  // Runs Reanimated's own JavaScript driver, so animations take their real time on Jest's fake clock.
  resolver: 'react-native-reanimated/jest/resolver',
  setupFiles: ['react-native-gesture-handler/jestSetup', '<rootDir>/src/__tests__/support/device.ts'],
  moduleNameMapper: {
    // The package offers Jest its ES modules; these are the same icons, ready to load.
    '^lucide-react-native/icons/(.*)$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|react-native-svg|react-native-reanimated|react-native-worklets|react-native-gesture-handler|chess.js|zustand)/?)',
  ],
};
