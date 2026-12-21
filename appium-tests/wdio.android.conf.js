/**
 * Appium 2 + WebdriverIO Android configuration (UiAutomator2).
 * Usage (with Android Emulator or USB device + Appium server running):
 *   npm install -D @wdio/cli @wdio/local-runner @wdio/mocha-framework @wdio/spec-reporter webdriverio
 *   npx wdio run wdio.android.conf.js
 */
exports.config = {
  runner: 'local',
  port: 4723,
  specs: ['./specs/**/*.appium.spec.js'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Pixel_8_API_34',
      'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '14',
      'appium:appPackage': 'com.serenepulse.moodtracker',
      'appium:appActivity': '.MainActivity',
      'appium:app': process.env.ANDROID_APK_PATH || undefined,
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
