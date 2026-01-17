const puppeteer = require("puppeteer");

/* =====================================================
   Common Utilities
===================================================== */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Click any button by visible text
  static async clickButtonByText(page, text) {
    console.log("Clicking:", text);

    await page.waitForFunction(
      t =>
        [...document.querySelectorAll("button")]
          .some(b => b.innerText.includes(t)),
      { timeout: 5000 },
      text
    );

    await page.evaluate(t => {
      const btn = [...document.querySelectorAll("button")]
        .find(b => b.innerText.includes(t));
      if (!btn) throw new Error("Button not found: " + t);
      btn.click();
    }, text);
  }

  // Wait until required number of dropdowns are visible
  static async waitForDropdowns(page, count) {
    await page.waitForFunction(
      n => document.querySelectorAll("[role='combobox']").length >= n,
      { timeout: 10000 },
      count
    );
    return await page.$$("[role='combobox']");
  }

  // Select a random option from open dropdown
  static async selectRandomOption(page) {
    await page.waitForSelector("[role='option']", { visible: true });
    const options = await page.$$("[role='option']");

    if (options.length === 0) {
      throw new Error("No dropdown options found");
    }

    // Skip first option if possible
    const index = options.length > 2
      ? Math.floor(Math.random() * 2) + 1
      : 0;

    console.log("Selecting option index:", index);
    await options[index].click();
  }

  // Check if any validation error text is shown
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
      console.log("Validation message found on page");
    } else {
      console.log("No validation messages");
    }
  }
}

/* =====================================================
   Browser Manager
===================================================== */
class BrowserManager {
  async start() {
    console.log("Opening browser");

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
class LoginPage {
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

    console.log("Entering login details");
    await this.page.type("input[type='email']", email);
    await this.page.type("input[type='password']", password);

    console.log("Submitting login");
    await Promise.all([
      this.page.click("button[type='submit']"),
      this.page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("Login successful");
  }
}

/* =====================================================
   Slideshow Generator Page
===================================================== */
class SlideshowGeneratorPage {
  constructor(page) {
    this.page = page;
  }

  async navigate() {
    console.log("Navigating to Slideshow Generator");

    await Utils.clickButtonByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickButtonByText(this.page, "Slideshow Generator");
    await Utils.sleep(3000);
  }

  async enterText() {
    console.log("Entering slideshow text");

    const input = await this.page.waitForSelector(
      "textarea, input:not([type='checkbox']):not([type='radio']):not([type='hidden'])",
      { visible: true }
    );

    await input.click({ clickCount: 3 });
    await input.type("Test Case for Slideshow");

    await Utils.sleep(1000);
  }

  async selectCategory() {
    console.log("Selecting category");

    const dropdowns = await Utils.waitForDropdowns(this.page, 1);
    await dropdowns[0].click();
    await Utils.selectRandomOption(this.page);

    await Utils.sleep(2500);
  }

  async selectProduct() {
    console.log("Selecting product");

    const dropdowns = await Utils.waitForDropdowns(this.page, 2);
    await dropdowns[1].click();
    await Utils.selectRandomOption(this.page);

    await Utils.sleep(1000);
  }

  async selectVideoFormat() {
    console.log("Selecting video format");

    const dropdowns = await Utils.waitForDropdowns(this.page, 3);
    await dropdowns[2].click();
    await Utils.selectRandomOption(this.page);
  }

  async generateVideo() {
    console.log("Generating slideshow video");

    await Utils.clickButtonByText(this.page, "Generate Video");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async run() {
    console.log("Starting slideshow generation flow");

    await this.navigate();
    await this.enterText();
    await this.selectCategory();
    await this.selectProduct();
    await this.selectVideoFormat();
    await this.generateVideo();

    console.log("Slideshow generation completed");
  }
}

/* =====================================================
   Test Runner
===================================================== */
class TestRunner {
  async run() {
    console.log("Starting Slideshow Generator test");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const loginPage = new LoginPage(page);
      const slideshowPage = new SlideshowGeneratorPage(page);

      await loginPage.login("trend@1.com", "123456");
      await slideshowPage.run();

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
