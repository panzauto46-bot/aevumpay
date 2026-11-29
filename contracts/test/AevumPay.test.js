const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AevumPay", function () {
  let token, aevumPay;
  let creator, payer, alice, bob, carol, stranger;
  const ONE = ethers.parseEther("1");
  const HUNDRED = ethers.parseEther("100");

  beforeEach(async function () {
    [creator, payer, alice, bob, carol, stranger] = await ethers.getSigners();

    const Mock = await ethers.getContractFactory("MockERC20");
    token = await Mock.deploy();
    await token.waitForDeployment();

    const AevumPay = await ethers.getContractFactory("AevumPay");
    aevumPay = await AevumPay.deploy(await token.getAddress());
    await aevumPay.waitForDeployment();

    // Fund the payer with 10,000 mock tUSD8.
    await token.mint(payer.address, ethers.parseEther("10000"));
  });

  async function createDefaultLink() {
    const tx = await aevumPay
      .connect(creator)
      .createLink("Logo design", HUNDRED, [alice.address, bob.address], [7000, 3000], 0);
    await tx.wait();
    return 0n; // first link id
  }

  async function approveAndPay(linkId, amount) {
    await token.connect(payer).approve(await aevumPay.getAddress(), amount);
    return aevumPay.connect(payer).pay(linkId);
  }

  // -------------------------------------------------------------------
  describe("deployment", function () {
    it("stores the injected token address", async function () {
      expect(await aevumPay.token()).to.equal(await token.getAddress());
    });

    it("reverts when deployed with the zero token address", async function () {
      const AevumPay = await ethers.getContractFactory("AevumPay");
      await expect(AevumPay.deploy(ethers.ZeroAddress)).to.be.revertedWith(
        "Invalid token address"
      );
    });
  });

  // -------------------------------------------------------------------
  describe("createLink — valid", function () {
    it("creates a link and emits LinkCreated", async function () {
      await expect(
        aevumPay
          .connect(creator)
          .createLink("Logo design", HUNDRED, [alice.address, bob.address], [7000, 3000], 0)
      )
        .to.emit(aevumPay, "LinkCreated")
        .withArgs(0n, creator.address, HUNDRED, 0n);
    });

    it("stores all link fields readable via getLink", async function () {
      await createDefaultLink();
      const link = await aevumPay.getLink(0);
      expect(link.creator).to.equal(creator.address);
      expect(link.title).to.equal("Logo design");
      expect(link.amount).to.equal(HUNDRED);
      expect(link.spendCap).to.equal(0n);
      expect(link.totalReceived).to.equal(0n);
      expect(link.active).to.equal(true);
      expect(link.recipients.length).to.equal(2);
      expect(link.recipients[0].wallet).to.equal(alice.address);
      expect(link.recipients[0].bps).to.equal(7000n);
      expect(link.recipients[1].wallet).to.equal(bob.address);
      expect(link.recipients[1].bps).to.equal(3000n);
    });

    it("supports a single recipient at 100%", async function () {
      await aevumPay.connect(creator).createLink("Solo", ONE, [alice.address], [10000], 0);
      const link = await aevumPay.getLink(0);
      expect(link.recipients.length).to.equal(1);
    });

    it("supports the maximum of 10 recipients", async function () {
      const signers = await ethers.getSigners();
      const recipients = signers.slice(0, 10).map((s) => s.address);
      const bps = Array(10).fill(1000);
      await aevumPay.connect(creator).createLink("Team of 10", ONE, recipients, bps, 0);
      const link = await aevumPay.getLink(0);
      expect(link.recipients.length).to.equal(10);
    });

    it("tracks links per creator via getLinksByCreator", async function () {
      await aevumPay.connect(creator).createLink("A", ONE, [alice.address], [10000], 0);
      await aevumPay.connect(creator).createLink("B", ONE, [alice.address], [10000], 0);
      await aevumPay.connect(stranger).createLink("C", ONE, [bob.address], [10000], 0);

      expect(await aevumPay.getLinksByCreator(creator.address)).to.deep.equal([0n, 1n]);
      expect(await aevumPay.getLinksByCreator(stranger.address)).to.deep.equal([2n]);
      expect(await aevumPay.getLinksByCreator(alice.address)).to.deep.equal([]);
      expect(await aevumPay.totalLinks()).to.equal(3n);
    });
  });

  // -------------------------------------------------------------------
  describe("createLink — invalid", function () {
    it("reverts when amount is zero", async function () {
      await expect(
        aevumPay.connect(creator).createLink("X", 0, [alice.address], [10000], 0)
      ).to.be.revertedWith("Amount must be greater than zero");
    });

    it("reverts when total bps is not exactly 10000", async function () {
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, [alice.address, bob.address], [7000, 2000], 0)
      ).to.be.revertedWith("Total bps must equal 10000");
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, [alice.address, bob.address], [7000, 4000], 0)
      ).to.be.revertedWith("Total bps must equal 10000");
    });

    it("reverts with zero recipients", async function () {
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, [], [], 0)
      ).to.be.revertedWith("Recipients must be between 1 and 10");
    });

    it("reverts with more than 10 recipients", async function () {
      const signers = await ethers.getSigners();
      const recipients = signers.slice(0, 11).map((s) => s.address);
      const bps = [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 500, 500];
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, recipients, bps, 0)
      ).to.be.revertedWith("Recipients must be between 1 and 10");
    });

    it("reverts when recipients and bps lengths differ", async function () {
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, [alice.address, bob.address], [10000], 0)
      ).to.be.revertedWith("Recipients and bps length mismatch");
    });

    it("reverts on a zero-address recipient", async function () {
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, [ethers.ZeroAddress], [10000], 0)
      ).to.be.revertedWith("Invalid recipient address");
    });

    it("reverts when a recipient has 0 bps", async function () {
      await expect(
        aevumPay.connect(creator).createLink("X", ONE, [alice.address, bob.address], [10000, 0], 0)
      ).to.be.revertedWith("Bps must be greater than zero");
    });
  });

  // -------------------------------------------------------------------
  describe("pay — success & split accuracy", function () {
    it("splits 100 tUSD8 exactly 70/30 and emits PaymentReceived", async function () {
      await createDefaultLink();
      await expect(approveAndPay(0, HUNDRED))
        .to.emit(aevumPay, "PaymentReceived")
        .withArgs(0n, payer.address, HUNDRED, HUNDRED);

      expect(await token.balanceOf(alice.address)).to.equal(ethers.parseEther("70"));
      expect(await token.balanceOf(bob.address)).to.equal(ethers.parseEther("30"));
      // No funds may remain in the contract.
      expect(await token.balanceOf(await aevumPay.getAddress())).to.equal(0n);
    });

    it("accumulates totalReceived across multiple payments", async function () {
      await createDefaultLink();
      await approveAndPay(0, HUNDRED);
      await approveAndPay(0, HUNDRED);
      const link = await aevumPay.getLink(0);
      expect(link.totalReceived).to.equal(ethers.parseEther("200"));
      expect(await token.balanceOf(alice.address)).to.equal(ethers.parseEther("140"));
    });

    it("sends rounding dust to the first recipient (100 wei, 33.33/33.33/33.34)", async function () {
      await aevumPay
        .connect(creator)
        .createLink("Dust", 100n, [alice.address, bob.address, carol.address], [3333, 3333, 3334], 0);
      await token.connect(payer).approve(await aevumPay.getAddress(), 100n);
      await aevumPay.connect(payer).pay(0);

      // floor shares: 33, 33, 33 -> dust 1 wei to the first recipient.
      expect(await token.balanceOf(alice.address)).to.equal(34n);
      expect(await token.balanceOf(bob.address)).to.equal(33n);
      expect(await token.balanceOf(carol.address)).to.equal(33n);
      expect(await token.balanceOf(await aevumPay.getAddress())).to.equal(0n);
    });

    it("handles a 1-wei payment (whole amount is dust -> first recipient)", async function () {
      await aevumPay
        .connect(creator)
        .createLink("Tiny", 1n, [alice.address, bob.address, carol.address], [3333, 3333, 3334], 0);
      await token.connect(payer).approve(await aevumPay.getAddress(), 1n);
      await aevumPay.connect(payer).pay(0);

      expect(await token.balanceOf(alice.address)).to.equal(1n);
      expect(await token.balanceOf(bob.address)).to.equal(0n);
      expect(await token.balanceOf(carol.address)).to.equal(0n);
    });

    it("reverts when the payer has not approved the contract", async function () {
      await createDefaultLink();
      await expect(aevumPay.connect(payer).pay(0)).to.be.reverted;
    });

    it("reverts for a non-existent link", async function () {
      await expect(aevumPay.connect(payer).pay(99)).to.be.revertedWith("Link does not exist");
      await expect(aevumPay.getLink(99)).to.be.revertedWith("Link does not exist");
    });
  });

  // -------------------------------------------------------------------
  describe("pay — spend cap", function () {
    it("reverts when a payment would exceed the cap", async function () {
      await aevumPay
        .connect(creator)
        .createLink("Capped", HUNDRED, [alice.address], [10000], ethers.parseEther("150"));
      await approveAndPay(0, HUNDRED); // 100 <= 150 OK
      await token.connect(payer).approve(await aevumPay.getAddress(), HUNDRED);
      await expect(aevumPay.connect(payer).pay(0)).to.be.revertedWith("Spend cap exceeded");
    });

    it("allows payments up to exactly the cap, then blocks the next", async function () {
      await aevumPay
        .connect(creator)
        .createLink("Capped", HUNDRED, [alice.address], [10000], ethers.parseEther("200"));
      await approveAndPay(0, HUNDRED);
      await approveAndPay(0, HUNDRED); // exactly at cap
      await token.connect(payer).approve(await aevumPay.getAddress(), HUNDRED);
      await expect(aevumPay.connect(payer).pay(0)).to.be.revertedWith("Spend cap exceeded");
    });

    it("treats cap 0 as unlimited", async function () {
      await createDefaultLink(); // cap = 0
      for (let i = 0; i < 5; i++) await approveAndPay(0, HUNDRED);
      const link = await aevumPay.getLink(0);
      expect(link.totalReceived).to.equal(ethers.parseEther("500"));
    });
  });

  // -------------------------------------------------------------------
  describe("revokeLink", function () {
    it("lets the creator revoke and emits LinkRevoked", async function () {
      await createDefaultLink();
      await expect(aevumPay.connect(creator).revokeLink(0))
        .to.emit(aevumPay, "LinkRevoked")
        .withArgs(0n);
      const link = await aevumPay.getLink(0);
      expect(link.active).to.equal(false);
    });

    it("blocks payment to a revoked (inactive) link", async function () {
      await createDefaultLink();
      await aevumPay.connect(creator).revokeLink(0);
      await token.connect(payer).approve(await aevumPay.getAddress(), HUNDRED);
      await expect(aevumPay.connect(payer).pay(0)).to.be.revertedWith("Link inactive");
    });

    it("reverts when a non-creator tries to revoke", async function () {
      await createDefaultLink();
      await expect(aevumPay.connect(stranger).revokeLink(0)).to.be.revertedWith(
        "Only creator can revoke"
      );
    });

    it("reverts on double revoke", async function () {
      await createDefaultLink();
      await aevumPay.connect(creator).revokeLink(0);
      await expect(aevumPay.connect(creator).revokeLink(0)).to.be.revertedWith(
        "Link already inactive"
      );
    });

    it("reverts for a non-existent link", async function () {
      await expect(aevumPay.connect(creator).revokeLink(42)).to.be.revertedWith(
        "Link does not exist"
      );
    });
  });

  // -------------------------------------------------------------------
  describe("setSpendCap", function () {
    it("lets the creator update the cap and emits SpendCapUpdated", async function () {
      await createDefaultLink();
      await expect(aevumPay.connect(creator).setSpendCap(0, ethers.parseEther("500")))
        .to.emit(aevumPay, "SpendCapUpdated")
        .withArgs(0n, ethers.parseEther("500"));
      const link = await aevumPay.getLink(0);
      expect(link.spendCap).to.equal(ethers.parseEther("500"));
    });

    it("reverts when a non-creator tries to set the cap", async function () {
      await createDefaultLink();
      await expect(aevumPay.connect(stranger).setSpendCap(0, 1n)).to.be.revertedWith(
        "Only creator can set spend cap"
      );
    });

    it("enforces the new cap on subsequent payments", async function () {
      await createDefaultLink(); // unlimited
      await approveAndPay(0, HUNDRED);
      await aevumPay.connect(creator).setSpendCap(0, HUNDRED); // now full
      await token.connect(payer).approve(await aevumPay.getAddress(), HUNDRED);
      await expect(aevumPay.connect(payer).pay(0)).to.be.revertedWith("Spend cap exceeded");
    });

    it("can remove the cap by setting it back to 0", async function () {
      await aevumPay
        .connect(creator)
        .createLink("Capped", HUNDRED, [alice.address], [10000], HUNDRED);
      await approveAndPay(0, HUNDRED);
      await aevumPay.connect(creator).setSpendCap(0, 0);
      await approveAndPay(0, HUNDRED); // works again
      const link = await aevumPay.getLink(0);
      expect(link.totalReceived).to.equal(ethers.parseEther("200"));
    });

    it("reverts for a non-existent link", async function () {
      await expect(aevumPay.connect(creator).setSpendCap(42, 1n)).to.be.revertedWith(
        "Link does not exist"
      );
    });
  });
});
