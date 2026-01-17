const puppeteer = require("puppeteer");

/* =====================================================
   Utility helpers (reusable everywhere)
===================================================== */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async clickButtonByText(page, text) {
    console.log("Clicking button:", text);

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
      if (!button) {
        throw new Error("Button not found: " + t);
      }
      button.click();
    }, text);
  }

  static async selectDropdownOptionByText(page, dropdownIndex, optionText) {
    const dropdowns = await page.$$("[role='combobox']");

    if (!dropdowns[dropdownIndex]) {
      throw new Error("Dropdown not found at index " + dropdownIndex);
    }

    // Open dropdown
    await dropdowns[dropdownIndex].click();

    // Wait for options
    await page.waitForSelector("[role='option']", { visible: true });

    // Scroll and click option by text
    const clicked = await page.evaluate(text => {
      const options = [...document.querySelectorAll("[role='option']")];

      for (const option of options) {
        const value = option.innerText?.trim().toLowerCase();
        if (value && value.includes(text.toLowerCase())) {
          option.scrollIntoView({ block: "center" });
          option.click();
          return true;
        }
      }
      return false;
    }, optionText);

    if (!clicked) {
      throw new Error(`Option "${optionText}" not found in dropdown`);
    }
  }

  static async selectFirstDropdownOption(page, index) {
    const dropdowns = await page.$$("[role='combobox']");

    if (!dropdowns[index]) {
      throw new Error("Dropdown not found at index " + index);
    }

    await dropdowns[index].click();
    await page.waitForSelector("[role='option']", { visible: true });
    await page.click("[role='option']");
  }

  static async checkForValidationErrors(page) {
    const hasError = await page.evaluate(() => {
      const text = document.body.innerText.toLowerCase();
      return (
        text.includes("required") ||
        text.includes("missing") ||
        text.includes("please fill")
      );
    });

    if (hasError) {
      console.log("Validation error found on page");
    } else {
      console.log("No validation errors");
    }
  }
}

/* =====================================================
   Browser Manager
===================================================== */
class BrowserManager {
  async start() {
    console.log("Starting browser");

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

/* =====================================================
   Login Flow
===================================================== */
class LoginFlow {
  constructor(page) {
    this.page = page;
  }

  async login(email, password) {
    console.log("Opening login page");

    await this.page.goto(
      "https://members.ugcprofitgenerator.com/",
      { waitUntil: "networkidle2" }
    );

    await this.page.waitForSelector("input[type='email']", { visible: true });

    console.log("Filling login details");
    await this.page.type("input[type='email']", email, { delay: 40 });
    await this.page.type("input[type='password']", password, { delay: 40 });

    console.log("Submitting login");
    await Promise.all([
      this.page.click("button[type='submit']"),
      this.page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("Login successful");
  }
}

/* =====================================================
   AI Video Generator Flow
===================================================== */
class AIVideoGeneratorFlow {
  constructor(page) {
    this.page = page;
  }

  async navigateToModule() {
    console.log("Navigating to AI Video Generator");

    await Utils.clickButtonByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickButtonByText(this.page, "AI Video Generator");
    await Utils.sleep(3000);
  }

  async selectOptions() {
    console.log("Selecting language, gender, category, and product");

    // 0 → Language / Accent
    await Utils.selectDropdownOptionByText(this.page, 0, "English");
    await Utils.sleep(800);

    // 1 → Gender
    await Utils.selectDropdownOptionByText(this.page, 1, "Female");
    await Utils.sleep(800);

    // 2 → Category (first available)
    await Utils.selectFirstDropdownOption(this.page, 2);
    await Utils.sleep(2500);

    // 3 → Product (first available)
    await Utils.selectFirstDropdownOption(this.page, 3);
  }

  async generateScript() {
    console.log("Generating AI script");

    await Utils.clickButtonByText(this.page, "Generate AI Script");
    await Utils.sleep(1000);
    await Utils.checkForValidationErrors(this.page);
  }

  async generateVideo() {
    console.log("Generating video");

    await Utils.clickButtonByText(this.page, "Generate Video");
    await Utils.sleep(1000);
    await Utils.checkForValidationErrors(this.page);
  }

  async run() {
    console.log("Starting AI Video Generator flow");

    await this.navigateToModule();
    await this.selectOptions();
    await this.generateScript();
    await this.generateVideo();

    console.log("AI Video Generator flow completed");
  }
}

/* =====================================================
   Test Runner
===================================================== */
class TestRunner {
  async run() {
    console.log("Starting AI Video Generator test");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const login = new LoginFlow(page);
      const videoFlow = new AIVideoGeneratorFlow(page);

      await login.login("trend@1.com", "123456");
      await videoFlow.run();

      console.log("Test finished successfully");

    } catch (error) {
      console.log("Test failed");
      console.log(error.message);
      await page.screenshot({ path: "error.png" });

    } finally {
      await browserManager.stop();
      console.log("Test execution completed");
    }
  }
}

/* =====================================================
   Run Test
===================================================== */
(async () => {
  const runner = new TestRunner();
  await runner.run();
})();
