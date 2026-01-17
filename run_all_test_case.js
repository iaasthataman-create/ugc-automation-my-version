const fs = require("fs");
const path = require("path");

/* =====================================================
   Test Executor
   Runs a single test file
===================================================== */
class TestExecutor {
  async run(testFilePath) {
    const testName = path.basename(testFilePath);

    console.log("\n----------------------------------");
    console.log("Running test:", testName);
    console.log("----------------------------------");

    const testFunction = require(testFilePath);

    if (typeof testFunction !== "function") {
      throw new Error("Test file must export a function");
    }

    await testFunction();

    console.log("Finished test:", testName);
  }
}

/* =====================================================
   Test Discovery
   Finds all run_*.js files inside /tests
===================================================== */
class TestDiscovery {
  constructor(rootDir) {
    this.rootDir = rootDir;
  }

  findTests() {
    const testFiles = [];

    const walkDirectory = (dir) => {
      const items = fs.readdirSync(dir);

      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          walkDirectory(fullPath);
        }

        if (
          stat.isFile() &&
          item.startsWith("run_") &&
          item.endsWith(".js")
        ) {
          testFiles.push(fullPath);
        }
      }
    };

    walkDirectory(this.rootDir);
    return testFiles;
  }
}

/* =====================================================
   Test Suite
   Controls execution order
===================================================== */
class TestSuite {
  constructor(testRootDir) {
    this.testRootDir = testRootDir;
    this.executor = new TestExecutor();
    this.discovery = new TestDiscovery(testRootDir);
  }

  async runAll() {
    console.log("Starting all test cases");

    const tests = this.discovery.findTests();

    if (tests.length === 0) {
      console.log("No test files found");
      return;
    }

    for (const testFile of tests) {
      try {
        await this.executor.run(testFile);
      } catch (error) {
        console.log("Test failed:", path.basename(testFile));
        console.log("Reason:", error.message);
        process.exit(1);
      }
    }

    console.log("\nAll test cases finished successfully");
  }
}

/* =====================================================
   Entry Point
===================================================== */
(async () => {
  const testSuite = new TestSuite(
    path.join(__dirname, "tests")
  );

  await testSuite.runAll();
})();
