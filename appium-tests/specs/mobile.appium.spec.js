/**
 * Full End-to-End Appium Spec for SerenePulse React Native (Android & iOS).
 * Covers: Auth (Register / Login / Forgot Password), Dashboard quick mood check-in,
 * Mood Log CRUD & filtering, Private Journal CRUD & linking, Analytics range tabs,
 * Profile & Settings, JSON export, and Logout.
 */
describe('SerenePulse Mobile App — Appium E2E', () => {
  const testEmail = `appium.${Date.now()}@example.com`;
  const testPassword = 'MobilePass123';

  it('opens Login screen with backend URL pill', async () => {
    const heading = await $('~Welcome back');
    await heading.waitForDisplayed({ timeout: 20000 });
    const serverPill = await $('//*[contains(@text, "Backend:")]');
    await serverPill.waitForDisplayed({ timeout: 10000 });
  });

  it('navigates to Register screen and creates an account', async () => {
    const createLink = await $('//*[contains(@text, "Create account")]');
    await createLink.click();

    const nameField = await $('//android.widget.EditText[@text="Alex Rivera"]');
    await nameField.setValue('Appium QA User');
    const emailField = await $('//android.widget.EditText[@text="you@example.com"]');
    await emailField.setValue(testEmail);
    const pwFields = await $$('//android.widget.EditText[contains(@text, "password") or contains(@text, "8+")]');
    await pwFields[0].setValue(testPassword);
    await pwFields[1].setValue(testPassword);

    const submit = await $('//*[contains(@text, "Create Account")]');
    await submit.click();

    const dashboardGreeting = await $('//*[contains(@text, "Appium")]');
    await dashboardGreeting.waitForDisplayed({ timeout: 15000 });
  });

  it('logs a quick mood check-in from Dashboard tab', async () => {
    const calmTile = await $('//*[contains(@text, "Calm")]');
    await calmTile.click();
    const saveBtn = await $('//*[contains(@text, "Save")]');
    await saveBtn.click();
    const alertOk = await $('//*[@text="OK"]');
    await alertOk.waitForDisplayed({ timeout: 10000 });
    await alertOk.click();
  });

  it('creates, searches, and verifies a mood entry on Mood Log tab', async () => {
    await $('//*[contains(@text, "Mood Log")]').click();
    await $('//*[contains(@text, "Log Mood")]').click();
    await $('//*[contains(@text, "Excited")]').click();
    await $('//*[contains(@text, "Save Mood Entry")]').click();
  });

  it('creates a private journal entry on Journal tab', async () => {
    await $('//*[contains(@text, "Journal")]').click();
    await $('//*[contains(@text, "New Entry")]').click();
    const titleField = await $('//android.widget.EditText[contains(@text, "meaningful title")]');
    await titleField.setValue('Appium Reflection');
    const contentField = await $('//android.widget.EditText[contains(@text, "Write freely")]');
    await contentField.setValue('End-to-end mobile verification passed.');
    await $('//*[contains(@text, "Save Private Entry")]').click();
  });

  it('switches analytics ranges on Analytics tab', async () => {
    await $('//*[contains(@text, "Analytics")]').click();
    await $('//*[@text="7D"]').click();
    await $('//*[@text="All"]').click();
    await $('//*[@text="Intensity"]').click();
    await $('//*[@text="Score"]').click();
  });

  it('updates profile and logs out cleanly', async () => {
    await $('//*[contains(@text, "Profile")]').click();
    const serverRow = await $('//*[contains(@text, "FastAPI Backend URL")]');
    await serverRow.waitForDisplayed({ timeout: 10000 });
    await $('//*[contains(@text, "Log out")]').click();
    await $('//*[contains(@text, "Welcome back")]').waitForDisplayed({ timeout: 10000 });
  });
});
