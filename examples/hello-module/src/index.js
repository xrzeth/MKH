const fs = require("fs");
const path = require("path");

const outputDir = path.join(__dirname, "..", "outputs");
const statusFile = path.join(outputDir, "status.json");
const logsFile = path.join(outputDir, "logs.txt");

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  process.stdout.write(line);
  fs.appendFileSync(logsFile, line);
}

function writeStatus(status, exitCode, error) {
  const data = {
    module: "hello-module",
    status,
    started_at: startedAt,
    finished_at: new Date().toISOString(),
    exit_code: exitCode,
    error,
  };
  fs.writeFileSync(statusFile, JSON.stringify(data, null, 2) + "\n");
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(logsFile, "");

const startedAt = new Date().toISOString();
writeStatus("running", null, null);

try {
  const name = process.env.GREETING_NAME || "World";
  log(`Hello, ${name}!`);
  log("Module system V1 is working.");
  log("Done.");
  writeStatus("success", 0, null);
} catch (err) {
  log(`ERROR: ${err.message}`);
  writeStatus("failed", 1, err.message);
  process.exit(1);
}
