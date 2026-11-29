// AevumPay — local demo run (Hardhat in-process chain + MockERC20).
//
// Purpose: produce real on-chain evidence for the demo video while the
// Aevum testnet deployment is still pending faucet funds. Everything here
// runs on the local Hardhat network with Hardhat's built-in public test
// accounts — no private keys, no testnet, no real funds.
//
// Flow (mirrors PRD §9 demo criteria):
//   1. Deploy MockERC20 (tUSD8 stand-in) + AevumPay
//   2. Creator creates a 100 tUSD8 payment link, split 70/30, spend cap 250
//   3. Payer pays twice  -> recipients receive 140 / 60 automatically
//   4. Third payment     -> REVERTED by the contract (spend cap exceeded)
//   5. Creator revokes   -> next payment REVERTED (link inactive)
//
// Run:  npx hardhat run scripts/demo-local.js
const hre = require("hardhat");

const fmt = (v) => hre.ethers.formatUnits(v, 18);
const short = (a) => a.slice(0, 8) + "..." + a.slice(-4);
const line = (s = "") => console.log(s);

async function expectRevert(label, promise) {
  try {
    await promise;
    line(`  !! UNEXPECTED: ${label} did NOT revert`);
    process.exitCode = 1;
  } catch (e) {
    const msg = String(e.shortMessage || e.message || e);
    const reason = (msg.match(/reverted with reason string '([^']+)'/) || [])[1] || msg.split("\n")[0];
    line(`  -> REVERTED as expected: "${reason}"`);
  }
}

async function main() {
  const [creator, rani, payer] = await hre.ethers.getSigners();
  line("==============================================================");
  line(" AevumPay - LOCAL DEMO CHAIN (Hardhat + MockERC20)");
  line(" Aevum testnet deployment pending faucet - no real funds");
  line("==============================================================");
  line(` Creator (70%) : ${short(creator.address)}`);
  line(` Recipient (30%): ${short(rani.address)}`);
  line(` Payer          : ${short(payer.address)}`);
  line();

  // 1. Deploy
  const Mock = await hre.ethers.getContractFactory("MockERC20");
  const token = await Mock.deploy();
  await token.waitForDeployment();
  const Pay = await hre.ethers.getContractFactory("AevumPay");
  const pay = await Pay.deploy(await token.getAddress());
  await pay.waitForDeployment();
  line("[1] Deployed");
  line(`    MockERC20 (tUSD8 stand-in): ${await token.getAddress()}`);
  line(`    AevumPay                  : ${await pay.getAddress()}`);
  line();

  // Fund the payer
  await (await token.mint(payer.address, hre.ethers.parseUnits("1000", 18))).wait();
  line(`    Payer funded with 1,000 tUSD8 (mock mint)`);
  line();

  // 2. Create link: 100 tUSD8, split 70/30, cap 250
  const amount = hre.ethers.parseUnits("100", 18);
  const cap = hre.ethers.parseUnits("250", 18);
  const createTx = await pay
    .connect(creator)
    .createLink("Logo design - final payment", amount, [creator.address, rani.address], [7000, 3000], cap);
  const createRcpt = await createTx.wait();
  line("[2] Creator creates payment link #0");
  line(`    Title      : "Logo design - final payment"`);
  line(`    Amount     : 100 tUSD8 per payment`);
  line(`    Split      : Creator 70% / Recipient 30% (7000/3000 bps)`);
  line(`    Spend cap  : 250 tUSD8 max total`);
  line(`    Tx hash    : ${createRcpt.hash}`);
  line();

  // 3. Two successful payments
  await (await token.connect(payer).approve(await pay.getAddress(), hre.ethers.parseUnits("1000", 18))).wait();
  for (let i = 1; i <= 2; i++) {
    const tx = await pay.connect(payer).pay(0);
    const rcpt = await tx.wait();
    const bC = await token.balanceOf(creator.address);
    const bR = await token.balanceOf(rani.address);
    line(`[3.${i}] Payer pays 100 tUSD8 -> split automatically in ONE transaction`);
    line(`    Tx hash    : ${rcpt.hash}`);
    line(`    Creator balance  : ${fmt(bC)} tUSD8`);
    line(`    Recipient balance: ${fmt(bR)} tUSD8`);
    line();
  }

  // 4. Third payment exceeds cap (200 + 100 > 250)
  line("[4] Payer tries a 3rd payment (would exceed the 250 cap)...");
  await expectRevert("over-cap payment", pay.connect(payer).pay(0));
  line();

  // 5. Revoke, then payment must fail
  const revokeTx = await pay.connect(creator).revokeLink(0);
  const revokeRcpt = await revokeTx.wait();
  line("[5] Creator revokes the link");
  line(`    Tx hash    : ${revokeRcpt.hash}`);
  line("    Payer tries to pay the revoked link...");
  await expectRevert("payment to revoked link", pay.connect(payer).pay(0));
  line();

  // Final state
  const link = await pay.getLink(0);
  line("==============================================================");
  line(" Final on-chain state of link #0");
  line(`   Total received : ${fmt(link.totalReceived)} tUSD8 (cap ${fmt(link.spendCap)})`);
  line(`   Active         : ${link.active}`);
  line(`   Creator balance  : ${fmt(await token.balanceOf(creator.address))} tUSD8 (= 70% x 200)`);
  line(`   Recipient balance: ${fmt(await token.balanceOf(rani.address))} tUSD8 (= 30% x 200)`);
  line(`   Contract balance : ${fmt(await token.balanceOf(await pay.getAddress()))} tUSD8 (funds never sit in the contract)`);
  line("==============================================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
