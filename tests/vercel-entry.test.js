const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

// Vercel's runtime refuses require() of ES modules, though plain Node 24 allows
// it. This flag makes Node refuse too, so a package that would crash every API
// route in production fails here instead.
test("the Vercel entry point loads where require() of ES modules is refused", () => {
  const { status, stderr } = spawnSync(
    process.execPath,
    ["--no-experimental-require-module", "-e", 'require("./api/index.js")'],
    { cwd: path.join(__dirname, ".."), encoding: "utf8" }
  );

  assert.strictEqual(status, 0, stderr);
});
