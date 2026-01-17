const puppeteer = require("puppeteer");

/* =====================================================
   Utility Functions (Reusable Helpers)
===================================================== */
class Utils {
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async clickButtonByText(page, text) {
    console.log("Clicking button:", text);

    await page.waitForFunction(
      t => [...document.querySelectorAll("button")]
        .some(b => b.innerText.includes(t)),
      { timeout: 5000 },
      text
    );

    await page.evaluate(t => {
      const btn = [...document.querySelectorAll("button")]
        .find(b => b.innerText.includes(t));
      if (!btn) {
        throw new Error("Button not found: " + t);
      }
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

  static async selectRandomOption(page) {
    await page.waitForSelector("[role='option']", { visible: true });
    const options = await page.$$("[role='option']");

    if (options.length > 2) {
      const index = Math.floor(Math.random() * 2) + 1;
      console.log("Selecting random option index:", index);
      await options[index].click();
    } else if (options.length > 0) {
      console.log("Selecting first available option");
      await options[0].click();
    } else {
      throw new Error("No dropdown options found");
    }
  }

  static async selectFirstOption(page) {
    await page.waitForSelector("[role='option']", { visible: true });
    const options = await page.$$("[role='option']");

    if (!options.length) {
      throw new Error("No dropdown options found");
    }

    console.log("Selecting first option");
    await options[0].click();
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
      console.log("Validation message found");
    } else {
      console.log("No validation message");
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
   Login Page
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
   Image Generator Page
===================================================== */
class ImageGeneratorPage {
  constructor(page) {
    this.page = page;
  }

  async navigate() {
    console.log("Navigating to Image Generator");

    await Utils.clickButtonByText(this.page, "Create New");
    await Utils.sleep(1000);

    await Utils.clickButtonByText(this.page, "Image Generator");
    await Utils.sleep(3000);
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
    await Utils.selectFirstOption(this.page);

    await Utils.sleep(1000);
  }

  async generatePrompt() {
    console.log("Generating prompt");

    await Utils.clickButtonByText(this.page, "Generate AI Prompt");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async generateImage() {
    console.log("Generating image");

    await Utils.clickButtonByText(this.page, "Generate Image");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);
  }

  async run() {
    console.log("Starting image generation flow");

    await this.navigate();
    await this.selectCategory();
    await this.selectProduct();
    await this.generatePrompt();
    await this.generateImage();

    console.log("Image generation completed");
  }
}

/* =====================================================
   Test Runner
===================================================== */
class TestRunner {
  async run() {
    console.log("Starting Image Generator test");

    const browserManager = new BrowserManager();
    const page = await browserManager.start();

    try {
      const loginPage = new LoginPage(page);
      const imagePage = new ImageGeneratorPage(page);

      await loginPage.login("trend@1.com", "123456");
      await imagePage.run();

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
