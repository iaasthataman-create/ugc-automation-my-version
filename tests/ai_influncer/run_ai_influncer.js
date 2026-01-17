const puppeteer = require("puppeteer");

/**
 * Utility helpers
 */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async clickByText(page, text) {
    console.log("Clicking button:", text);

    await page.waitForFunction(
      t => [...document.querySelectorAll("button")].some(b => b.innerText.includes(t)),
      { timeout: 5000 },
      text
    );

    await page.evaluate(t => {
      const btn = [...document.querySelectorAll("button")].find(b =>
        b.innerText.includes(t)
      );
      if (btn) btn.click();
    }, text);
  }

  static async waitForComboboxes(page, count) {
    await page.waitForFunction(
      n => document.querySelectorAll("[role='combobox']").length >= n,
      { timeout: 10000 },
      count
    );
    return await page.$$("[role='combobox']");
  }

  static async checkForErrors(page) {
    const hasError = await page.evaluate(() => {
      const text = document.body.innerText.toLowerCase();
      return (
        text.includes("required") ||
        text.includes("missing") ||
        text.includes("please fill")
      );
    });

    if (hasError) {
      console.log("Validation error detected on page");
    } else {
      console.log("No validation errors found");
    }
  }
}

/**
 * Browser manager
 */
class BrowserManager {
  async start() {
    console.log("Launching browser");

    this.browser = await puppeteer.launch({
      headless: false,
      slowMo: 50,
      defaultViewport: { width: 1400, height: 900 }
    });

    this.page = await this.browser.newPage();
    return this.page;
  }

  async stop() {
    console.log("Closing browser");
    await this.browser.close();
  }
}

/**
 * Login actions (kept inside this file as requested)
 */
class LoginPage {
  constructor(page) {
    this.page = page;
  }

  async login(email, password) {
    console.log("Opening login page");

    await this.page.goto("https://members.ugcprofitgenerator.com/", {
      waitUntil: "networkidle2"
    });

    await this.page.waitForSelector("input[type='email']", { visible: true });

    console.log("Entering login details");
    await this.page.type("input[type='email']", email);
    await this.page.type("input[type='password']", password);

    console.log("Submitting login");
    await Promise.all([
      this.page.click("button[type='submit']"),
      this.page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("Login completed");
  }
}

/**
 * AI Influencer page actions
 */
class AIInfluencerPage {
  constructor(page) {
    this.page = page;
  }

  async navigate() {
    console.log("Navigating to AI Influencer");

    await Utils.clickByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickByText(this.page, "AI Influencer");
    await Utils.sleep(3000);
  }

  async selectInfluencer() {
    console.log("Selecting influencer");

    const combos = await Utils.waitForComboboxes(this.page, 1);
    await combos[0].click();

    await this.page.waitForSelector("[role='option']", { visible: true });
    await this.page.click("[role='option']");
  }

  async selectCategory() {
    console.log("Selecting category");

    const combos = await Utils.waitForComboboxes(this.page, 2);
    await combos[1].click();

    await this.page.waitForSelector("[role='option']", { visible: true });
    await this.page.click("[role='option']");

    await Utils.sleep(2500);
  }

  async selectProduct() {
    console.log("Selecting product");

    const combos = await Utils.waitForComboboxes(this.page, 3);
    await combos[2].click();

    await this.page.waitForSelector("[role='option']", { visible: true });
    await this.page.click("[role='option']");
  }

  async generateScript() {
    console.log("Generating AI script");

    await Utils.clickByText(this.page, "Generate AI Script");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async generateVideo() {
    console.log("Generating video");

    await Utils.clickByText(this.page, "Generate Video");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }
}

/**
 * Test runner
 */
class AIInfluencerTest {
  async run() {
    console.log("Starting AI Influencer test");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const loginPage = new LoginPage(page);
      const aiPage = new AIInfluencerPage(page);

      await loginPage.login("trend@1.com", "123456");

      await aiPage.navigate();
      await aiPage.selectInfluencer();
      await aiPage.selectCategory();
      await aiPage.selectProduct();
      await aiPage.generateScript();
      await aiPage.generateVideo();

      console.log("Test completed successfully");

    } catch (error) {
      console.log("Test failed");
      console.log(error.message);
      await page.screenshot({ path: "error.png" });

    } finally {
      await browserManager.stop();
      console.log("Test execution finished");
    }
  }
}

/**
 * Run test
 */
(async () => {
  const test = new AIInfluencerTest();
  await test.run();
})();