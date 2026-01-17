const puppeteer = require("puppeteer");

/* =====================================================
   Utilities (reusable helpers)
===================================================== */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async clickByText(page, text) {
    console.log("Action: Click ->", text);

    await page.waitForFunction(
      t =>
        [...document.querySelectorAll("button")]
          .some(b => b.innerText.includes(t)),
      { timeout: 5000 },
      text
    );

    await page.evaluate(t => {
      const button = [...document.querySelectorAll("button")]
        .find(b => b.innerText.includes(t));
      if (button) button.click();
    }, text);
  }

  static async selectFromDropdown(page, dropdownIndex, optionText = null) {
    const dropdowns = await page.$$("[role='combobox']");

    if (!dropdowns[dropdownIndex]) {
      throw new Error("Dropdown not found at index " + dropdownIndex);
    }

    await dropdowns[dropdownIndex].click();
    await page.waitForSelector("[role='option']", { visible: true });

    if (optionText) {
      const selected = await page.evaluate(text => {
        const options = [...document.querySelectorAll("[role='option']")];
        const target = options.find(o =>
          o.innerText.toLowerCase().includes(text.toLowerCase())
        );
        if (target) {
          target.click();
          return true;
        }
        return false;
      }, optionText);

      if (!selected) {
        throw new Error("Option not found: " + optionText);
      }
    } else {
      const options = await page.$$("[role='option']");
      if (options.length === 0) {
        throw new Error("No options available in dropdown");
      }
      await options[0].click();
    }
  }

  // ✅ FIXED PROPERLY: fill SECOND visible input (Target Audience)
  static async fillTargetAudience(page) {
    console.log("Filling target audience input");

    const text =
      "AI users who want to create marketing videos for their products";

    const inputSelector =
      "input:not([type='email']):not([type='password']):not([type='hidden']):not([type='submit']):not([type='button'])";

    await page.waitForSelector(inputSelector, { visible: true });

    const inputs = await page.$$(inputSelector);

    console.log("Visible text inputs found:", inputs.length);

    if (inputs.length < 2) {
      throw new Error("Target Audience input not found (less than 2 inputs)");
    }

    // Index 1 = Target Audience (second input)
    const targetAudienceInput = inputs[1];

    await targetAudienceInput.click({ clickCount: 3 });
    await targetAudienceInput.type(text, { delay: 20 });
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

    console.log(
      hasError
        ? "Status: Validation error shown"
        : "Status: No validation errors"
    );
  }
}

/* =====================================================
   Browser Manager
===================================================== */
class BrowserManager {
  async start() {
    console.log("System: Launching browser");

    this.browser = await puppeteer.launch({
      headless: false,
      slowMo: 50,
      defaultViewport: { width: 1400, height: 900 }
    });

    this.page = await this.browser.newPage();
    return this.page;
  }

  async stop() {
    console.log("System: Closing browser");
    await this.browser.close();
  }
}

/* =====================================================
   Login Page
===================================================== */
class LoginPage {
  constructor(page) {
    this.page = page;
  }

  async login(email, password) {
    console.log("Login: Opening login page");

    await this.page.goto(
      "https://members.ugcprofitgenerator.com/",
      { waitUntil: "networkidle2" }
    );

    await this.page.waitForSelector("input[type='email']", { visible: true });

    console.log("Login: Entering credentials");
    await this.page.type("input[type='email']", email);
    await this.page.type("input[type='password']", password);

    console.log("Login: Submitting");
    await Promise.all([
      this.page.click("button[type='submit']"),
      this.page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("Login: Success");
  }
}

/* =====================================================
   AI Influencer Page
===================================================== */
class AIInfluencerPage {
  constructor(page) {
    this.page = page;
  }

  async open() {
    console.log("AI Influencer: Opening module");

    await Utils.clickByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickByText(this.page, "AI Influencer");
    await Utils.sleep(3000);
  }

  async selectInfluencer() {
    console.log("AI Influencer: Selecting influencer");
    await Utils.selectFromDropdown(this.page, 0);
  }

  async selectMyProductCategory() {
    console.log("AI Influencer: Selecting category -> My Product");
    await Utils.selectFromDropdown(this.page, 1, "My Product");
    await Utils.sleep(2000);
  }

  async selectProduct() {
    console.log("AI Influencer: Selecting product");
    await Utils.selectFromDropdown(this.page, 2);
  }

  async fillTargetAudience() {
    console.log("AI Influencer: Filling target audience");
    await Utils.fillTargetAudience(this.page);
    await Utils.sleep(1000);
  }

  async generateScript() {
    console.log("AI Influencer: Generating script");
    await Utils.clickByText(this.page, "Generate AI Script");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async generateVideo() {
    console.log("AI Influencer: Generating video");
    await Utils.clickByText(this.page, "Generate Video");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }
}

/* =====================================================
   Test Runner
===================================================== */
class AIInfluencerTest {
  async run() {
    console.log("Test: AI Influencer started");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const loginPage = new LoginPage(page);
      const influencerPage = new AIInfluencerPage(page);

      await loginPage.login("trend@1.com", "123456");

      await influencerPage.open();
      await influencerPage.selectInfluencer();
      await influencerPage.selectMyProductCategory();
      await influencerPage.selectProduct();
      await influencerPage.fillTargetAudience(); // ✅ CORRECT INPUT
      await influencerPage.generateScript();
      await influencerPage.generateVideo();

      console.log("Test: Completed successfully");

    } catch (error) {
      console.log("Test: Failed");
      console.log("Reason:", error.message);
      await page.screenshot({ path: "error.png" });

    } finally {
      await browserManager.stop();
      console.log("Test: Finished");
    }
  }
}

/* =====================================================
   Execute Test
===================================================== */
(async () => {
  const test = new AIInfluencerTest();
  await test.run();
})();
