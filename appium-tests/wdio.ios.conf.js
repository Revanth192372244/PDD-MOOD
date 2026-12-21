/**
 * Appium 2 + WebdriverIO iOS configuration (XCUITest).
 * Usage (on macOS with Xcode Simulator + Appium server running):
 *   npm install -D @wdio/cli @wdio/local-runner @wdio/mocha-framework @wdio/spec-reporter webdriverio
 *   npx wdio run wdio.ios.conf.js
 */
exports.config = {
  runner: 'local',
  port: 4723,
  specs: ['./specs/**/*.appium.spec.js'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': process.env.IOS_DEVICE_NAME || 'iPhone 15',
      'appium:platformVersion': process.env.IOS_PLATFORM_VERSION || '17.5',
      'appium:bundleId': 'com.serenepulse.moodtracker',
      'appium:app': process.env.IOS_APP_PATH || undefined,
      'appium:noReset': false,
      'appium:newCommandTimeout': 180,
    },
  ],
  logLevel: 'info',
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 90000,
  },
};
