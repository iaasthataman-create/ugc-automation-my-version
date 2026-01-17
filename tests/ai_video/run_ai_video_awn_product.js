const puppeteer = require("puppeteer");

/* =====================================================
   Utility helpers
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

  static async selectDropdownByText(page, index, text) {
    const dropdowns = await page.$$("[role='combobox']");
    if (!dropdowns[index]) throw new Error("Dropdown not found");

    await dropdowns[index].click();
    await page.waitForSelector("[role='option']", { visible: true });

    const ok = await page.evaluate(t => {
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

    if (!ok) throw new Error("Option not found: " + text);
  }

  static async selectFirstDropdown(page, index) {
    const dropdowns = await page.$$("[role='combobox']");
    if (!dropdowns[index]) throw new Error("Dropdown not found");

    await dropdowns[index].click();
    await page.waitForSelector("[role='option']", { visible: true });
    await page.click("[role='option']");
  }

  /* =====================================================
     ✅ FINAL CORRECT FIX
     Fill PREVIOUS input field → inputs[1]
  ===================================================== */
  static async fillTargetAudience(page) {
    console.log("Fill Target Audience");

    const text =
      "Influencers creating product videos " +
      Math.floor(Math.random() * 1000);

    const selector =
      "input:not([type='email']):not([type='password']):not([type='hidden']):not([type='submit']):not([type='button'])";

    await page.waitForSelector(selector, { visible: true });

    const inputs = await page.$$(selector);
    console.log("Visible inputs:", inputs.length);

    if (inputs.length < 2) {
      throw new Error("Target Audience input not found");
    }

    const audienceInput = inputs[1]; // ✅ PREVIOUS FIELD

    await audienceInput.click({ clickCount: 3 });
    await audienceInput.type(text, { delay: 30 });

    console.log("Target Audience filled");
  }

  static async checkForErrors(page) {
    const hasError = await page.evaluate(() => {
      const t = document.body.innerText.toLowerCase();
      return t.includes("required") || t.includes("missing");
    });

    console.log(hasError ? "Validation error shown" : "No validation issues");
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
   Login Flow
===================================================== */
class LoginFlow {
  constructor(page) {
    this.page = page;
  }

  async login(email, password) {
    console.log("Login start");

    await this.page.goto(
      "https://members.ugcprofitgenerator.com/",
      { waitUntil: "networkidle2" }
    );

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
   AI Video Generator Flow
===================================================== */
class AIVideoGeneratorFlow {
  constructor(page) {
    this.page = page;
  }

  async open() {
    console.log("Open AI Video Generator");

    await Utils.clickButtonByText(this.page, "Create New");
    await Utils.sleep(1000);
    await Utils.clickButtonByText(this.page, "AI Video Generator");
    await Utils.sleep(3000);
  }

  async selectOptions() {
    console.log("Select options");

    await Utils.selectDropdownByText(this.page, 0, "English");
    await Utils.sleep(500);

    await Utils.selectDropdownByText(this.page, 1, "Female");
    await Utils.sleep(500);

    await Utils.selectDropdownByText(this.page, 2, "My Product");
    await Utils.sleep(2000);

    await Utils.selectFirstDropdown(this.page, 3);
  }

  async run() {
    console.log("AI Video Generator flow start");

    await this.open();
    await this.selectOptions();
    await Utils.fillTargetAudience(this.page);
    await Utils.sleep(1000);

    await Utils.clickButtonByText(this.page, "Generate AI Script");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);

    await Utils.clickButtonByText(this.page, "Generate Video");
    await Utils.sleep(1000);
    await Utils.checkForErrors(this.page);

    console.log("AI Video Generator flow complete");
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
      await new LoginFlow(page).login("trend@1.com", "123456");
      await new AIVideoGeneratorFlow(page).run();
      console.log("Test passed");
    } catch (e) {
      console.log("Test failed:", e.message);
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
  await new TestRunner().run();
})();
