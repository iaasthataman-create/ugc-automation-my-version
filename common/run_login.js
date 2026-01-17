const puppeteer = require("puppeteer");

/**
 * Utility class
 * Contains common helper functions
 */
class Utils {
  static async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Browser setup and page handling
 */
class BrowserManager {
  async launchBrowser() {
    console.log("Launching browser");

    this.browser = await puppeteer.launch({
      headless: false,
      slowMo: 150
    });

    console.log("Browser launched");
    return this.browser;
  }

  async openNewPage() {
    console.log("Opening new page");

    this.page = await this.browser.newPage();
    console.log("New page opened");

    return this.page;
  }
}

/**
 * Login page actions
 */
class LoginPage {
  constructor(page) {
    this.page = page;
  }

  async openLoginPage() {
    console.log("Navigating to login page");

    await this.page.goto("https://members.ugcprofitgenerator.com/", {
      waitUntil: "networkidle2"
    });

    console.log("Login page loaded");
  }

  async enterEmail(email) {
    console.log("Waiting for email input");

    await this.page.waitForSelector("input[type='email']", { visible: true });
    await this.page.type("input[type='email']", email, { delay: 50 });

    console.log("Email entered");
  }

  async enterPassword(password) {
    console.log("Waiting for password input");

    await this.page.waitForSelector("input[type='password']", { visible: true });
    await this.page.type("input[type='password']", password, { delay: 50 });

    console.log("Password entered");
  }

  async submitLogin() {
    console.log("Waiting for login button");

    await this.page.waitForSelector("button[type='submit']", { visible: true });

    console.log("Clicking login button");

    await Promise.all([
      this.page.click("button[type='submit']"),
      this.page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("Login submitted and navigation completed");
  }
}

/**
 * Login test case
 */
class LoginTest {
  async run() {
    console.log("Starting login test");

    const browserManager = new BrowserManager();
    const browser = await browserManager.launchBrowser();
    const page = await browserManager.openNewPage();

    try {
      const loginPage = new LoginPage(page);

      await loginPage.openLoginPage();
      await loginPage.enterEmail("trend@1.com");
      await loginPage.enterPassword("123456");
      await loginPage.submitLogin();

      console.log("Waiting on dashboard page");
      await Utils.sleep(3000);

      console.log("Login test completed successfully");

    } catch (error) {
      console.log("Login test failed");
      console.log(error);
    } finally {
      // Keep browser open during debugging
      // await browser.close();
      console.log("Test execution finished");
    }
  }
}

/**
 * Run the test
 */
(async () => {
  const test = new LoginTest();
  await test.run();
})();
