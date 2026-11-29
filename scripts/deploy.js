// Project-level deploy entry point (see ARCHITECTURE.md folder layout).
//
// The actual Hardhat deploy script lives in ../contracts/scripts/deploy.js;
// this wrapper just runs it from the contracts/ folder so it can be invoked
// from the project root:
//
//   node scripts/deploy.js [--network aevum]
//
// Configuration (RPC URL, chain ID, private key, tUSD8 address) is read from
// contracts/.env — copy contracts/.env.example to contracts/.env first.
// Never commit .env or any private key.
const { spawnSync } = require("child_process");
const path = require("path");

const contractsDir = path.join(__dirname, "..", "contracts");
const args = process.argv.slice(2);
const networkArgs = args.length ? args : ["--network", "aevum"];

const result = spawnSync(
  "npx",
  ["hardhat", "run", "scripts/deploy.js", ...networkArgs],
  { cwd: contractsDir, stdio: "inherit" }
);

process.exit(result.status ?? 1);
