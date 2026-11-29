// Deploy AevumPay.
//
// Usage (from the contracts/ folder):
//   npx hardhat run scripts/deploy.js --network aevum
//
// Reads from .env (see .env.example):
//   AEVUM_RPC_URL   RPC endpoint of the target network
//   AEVUM_CHAIN_ID  chain id of the target network
//   PRIVATE_KEY     deployer key (testnet wallet only)
//   TUSD8_ADDRESS   payment-token address; if empty, a MockERC20 stand-in is
//                   deployed instead (local/dev only — do not use on testnet
//                   demos, where the real tUSD8 must be used).
//
// No keys or addresses are hardcoded here.
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error(
      "No deployer account. Set PRIVATE_KEY in .env (see .env.example)."
    );
  }
  console.log("Deployer:", deployer.address);
  console.log("Network :", hre.network.name);

  let tokenAddress = process.env.TUSD8_ADDRESS || "";
  if (!tokenAddress) {
    console.log("TUSD8_ADDRESS not set — deploying MockERC20 stand-in (dev only)...");
    const Mock = await hre.ethers.getContractFactory("MockERC20");
    const mock = await Mock.deploy();
    await mock.waitForDeployment();
    tokenAddress = await mock.getAddress();
    console.log("MockERC20 deployed to:", tokenAddress);
  } else {
    console.log("Using existing token at:", tokenAddress);
  }

  const AevumPay = await hre.ethers.getContractFactory("AevumPay");
  const aevumPay = await AevumPay.deploy(tokenAddress);
  await aevumPay.waitForDeployment();
  const aevumPayAddress = await aevumPay.getAddress();

  console.log("AevumPay deployed to:", aevumPayAddress);
  console.log("Token (tUSD8)        :", tokenAddress);
  console.log("");
  console.log("Next steps:");
  console.log("1. Save the AevumPay address into the frontend config (Phase 3).");
  console.log("2. Verify the source on the Aevum explorer.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
