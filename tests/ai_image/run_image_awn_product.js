const puppeteer = require("puppeteer");

/* =====================================================
   Utilities (Reusable Helpers)
===================================================== */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async clickButtonByText(page, text) {
    console.log("Click:", text);

    await page.waitForFunction(
      t => [...document.querySelectorAll("button")]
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

  static async waitForDropdowns(page, count) {
    await page.waitForFunction(
      n => document.querySelectorAll("[role='combobox']").length >= n,
      { timeout: 10000 },
      count
    );
    return await page.$$("[role='combobox']");
  }

  static async selectOptionByText(page, text) {
    await page.waitForSelector("[role='option']", { visible: true });

    const found = await page.evaluate(t => {
      const options = [...document.querySelectorAll("[role='option']")];
      const target = options.find(o =>
        o.innerText.toLowerCase().includes(t.toLowerCase())
      );
      if (target) {
        target.click();
        return true;
      }
      return false;
    }, text);

    if (!found) {
      throw new Error("Option not found: " + text);
    }
  }

  static async selectFirstOption(page) {
    await page.waitForSelector("[role='option']", { visible: true });
    const options = await page.$$("[role='option']");
    if (!options.length) throw new Error("No dropdown options found");

    console.log("Select first option");
    await options[0].click();
  }

  /* =====================================================
     FINAL FIX: Fill Target Audience (LAST input)
  ===================================================== */
  static async fillTargetAudience(page) {
    console.log("Fill Target Audience");

    const text =
      "AI users interested in product image marketing " +
      Math.floor(Math.random() * 1000);

    const selector =
      "input:not([type='email']):not([type='password']):not([type='hidden']):not([type='submit']):not([type='button'])";

    await page.waitForSelector(selector, { visible: true });
    const inputs = await page.$$(selector);

    console.log("Visible text inputs:", inputs.length);

    if (inputs.length === 0) {
      throw new Error("No text inputs found");
    }

    // ✅ ALWAYS pick last input = Target Audience
    const audienceInput = inputs[inputs.length - 1];

    await audienceInput.click({ clickCount: 3 });
    await audienceInput.type(text, { delay: 20 });

    console.log("Target Audience filled");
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

    console.log(hasError ? "Validation message shown" : "No validation message");
  }
}

/* =====================================================
   Browser Manager
===================================================== */
class BrowserManager {
  async start() {
    console.log("Browser start");

    this.browser = await puppeteer.launch({
      headless: false,
      slowMo: 50,
      defaultViewport: { width: 1400, height: 900 }
    });

    this.page = await this.browser.newPage();
    return this.page;
  }

  async stop() {
    console.log("Browser stop");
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
    console.log("Login start");

    await this.page.goto(
      "https://members.ugcprofitgenerator.com/",
      { waitUntil: "networkidle2" }
    );

    await this.page.waitForSelector("input[type='email']", { visible: true });

    await this.page.type("input[type='email']", email);
    await this.page.type("input[type='password']", password);

    await Promise.all([
      this.page.click("button[type='submit']"),
      this.page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("Login success");
  }
}

/* =====================================================
   Image Generator Page
===================================================== */
class ImageGeneratorPage {
  constructor(page) {
    this.page = page;
  }

  async open() {
    console.log("Open Image Generator");

    await Utils.clickButtonByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickButtonByText(this.page, "Image Generator");
    await Utils.sleep(3000);
  }

  async selectCategoryMyProduct() {
    console.log("Select category: My Product");

    const dropdowns = await Utils.waitForDropdowns(this.page, 1);
    await dropdowns[0].click();
    await Utils.selectOptionByText(this.page, "My Product");

    await Utils.sleep(2000);
  }

  async selectProduct() {
    console.log("Select product");

    const dropdowns = await Utils.waitForDropdowns(this.page, 2);
    await dropdowns[1].click();
    await Utils.selectFirstOption(this.page);

    await Utils.sleep(1000);
  }

  async fillAudience() {
    await Utils.fillTargetAudience(this.page);
    await Utils.sleep(1000);
  }

  async generatePrompt() {
    console.log("Generate AI Prompt");

    await Utils.clickButtonByText(this.page, "Generate AI Prompt");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async generateImage() {
    console.log("Generate Image");

    await Utils.clickButtonByText(this.page, "Generate Image");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async run() {
    console.log("Image Generator flow start");

    await this.open();
    await this.selectCategoryMyProduct();
    await this.selectProduct();
    await this.fillAudience();
    await this.generatePrompt();
    await this.generateImage();

    console.log("Image Generator flow complete");
  }
}

/* =====================================================
   Test Runner
===================================================== */
class TestRunner {
  async run() {
    console.log("Test start: Image Generator");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const loginPage = new LoginPage(page);
      const imagePage = new ImageGeneratorPage(page);

      await loginPage.login("trend@1.com", "123456");
      await imagePage.run();

      console.log("Test passed");

    } catch (error) {
      console.log("Test failed");
      console.log("Reason:", error.message);
      await page.screenshot({ path: "error.png" });

    } finally {
      await browserManager.stop();
      console.log("Test end");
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
