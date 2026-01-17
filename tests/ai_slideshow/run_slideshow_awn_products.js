const puppeteer = require("puppeteer");

/* =====================================================
   Utility Layer
   Reusable helpers for all tests
===================================================== */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async clickButtonByText(page, text) {
    console.log("Click button:", text);

    await page.waitForFunction(
      t => [...document.querySelectorAll("button")].some(b => b.innerText.includes(t)),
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

  static async selectFirstOption(page) {
    await page.waitForSelector("[role='option']", { visible: true });
    const options = await page.$$("[role='option']");
    if (options.length === 0) {
      throw new Error("No dropdown options found");
    }
    await options[0].click();
  }

  static async selectOptionByText(page, text) {
    await page.waitForSelector("[role='option']", { visible: true });

    const selected = await page.evaluate(t => {
      const options = [...document.querySelectorAll("[role='option']")];
      const match = options.find(o =>
        o.innerText.toLowerCase().includes(t.toLowerCase())
      );
      if (match) {
        match.click();
        return true;
      }
      return false;
    }, text);

    if (!selected) {
      throw new Error("Option not found: " + text);
    }
  }

  /* =====================================================
     Audience Input
     Fixed to use inputs[2]
  ===================================================== */
  static async fillAudience(page) {
    console.log("Fill field: Audience");

    const text =
      "AI users interested in slideshow marketing " +
      Math.floor(Math.random() * 1000);

    const selector =
      "input:not([type='email']):not([type='password']):not([type='hidden']):not([type='submit']):not([type='button'])";

    await page.waitForSelector(selector, { visible: true });
    const inputs = await page.$$(selector);

    console.log("Visible inputs found:", inputs.length);

    if (inputs.length < 3) {
      throw new Error("Audience input not found at index 2");
    }

    // Audience = inputs[2]
    const audienceInput = inputs[2];

    await audienceInput.click({ clickCount: 3 });
    await audienceInput.type(text, { delay: 20 });

    console.log("Audience field filled");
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

    console.log(hasError ? "Validation error shown" : "No validation error");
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
   Login Page Object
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
   Slideshow Generator Page Object
===================================================== */
class SlideshowGeneratorPage {
  constructor(page) {
    this.page = page;
  }

  async open() {
    console.log("Open slideshow generator");

    await Utils.clickButtonByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickButtonByText(this.page, "Slideshow Generator");
    await Utils.sleep(3000);
  }

  async enterMainText() {
    console.log("Enter main text");

    const input = await this.page.waitForSelector(
      "textarea, input:not([type='checkbox']):not([type='radio']):not([type='hidden'])",
      { visible: true }
    );

    await input.click({ clickCount: 3 });
    await input.type("Test slideshow automation");

    await Utils.sleep(1000);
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
    await Utils.fillAudience(this.page);
    await Utils.sleep(1000);
  }

  async selectVideoFormat() {
    console.log("Select video format");

    const dropdowns = await Utils.waitForDropdowns(this.page, 3);
    await dropdowns[2].click();
    await Utils.selectFirstOption(this.page);
  }

  async generateVideo() {
    console.log("Generate video");

    await Utils.clickButtonByText(this.page, "Generate Video");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async run() {
    console.log("Slideshow flow start");

    await this.open();
    await this.enterMainText();
    await this.selectCategoryMyProduct();
    await this.selectProduct();
    await this.fillAudience();
    await this.selectVideoFormat();
    await this.generateVideo();

    console.log("Slideshow flow complete");
  }
}

/* =====================================================
   Test Runner
===================================================== */
class TestRunner {
  async run() {
    console.log("Test start");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const loginPage = new LoginPage(page);
      const slideshowPage = new SlideshowGeneratorPage(page);

      await loginPage.login("trend@1.com", "123456");
      await slideshowPage.run();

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
   Execute Test
===================================================== */
(async () => {
  const runner = new TestRunner();
  await runner.run();
})();
