import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("MarketplaceEscrow", function () {
  async function deploy() {
    const [admin, operator, arbiter, buyer, seller, other] = await ethers.getSigners();
    const MockBDT = await ethers.getContractFactory("MockBDT");
    const token = await MockBDT.deploy();
    await token.waitForDeployment();

    const Escrow = await ethers.getContractFactory("MarketplaceEscrow");
    const escrow = await Escrow.deploy(await token.getAddress(), admin.address, admin.address);
    await escrow.waitForDeployment();

    await escrow.grantRole(await escrow.OPERATOR_ROLE(), operator.address);
    await escrow.grantRole(await escrow.ARBITER_ROLE(), arbiter.address);

    await token.mint(buyer.address, 1_000_00n);
    await token.connect(buyer).approve(await escrow.getAddress(), 1_000_00n);

    return { token, escrow, admin, operator, arbiter, buyer, seller, other };
  }

  it("funds, releases after the release time, and pays the fee", async function () {
    const { token, escrow, buyer, seller } = await deploy();
    const orderId = ethers.id("order_1");
    const amount = 500_00n;
    const fee = 10_00n;
    const releaseAfter = (await time.latest()) + 3600;

    await expect(
      escrow.connect(buyer).createEscrow(orderId, seller.address, amount, fee, releaseAfter, "ipfs://order_1")
    )
      .to.emit(escrow, "EscrowCreated")
      .withArgs(orderId, buyer.address, seller.address, amount, fee, releaseAfter);

    expect(await token.balanceOf(await escrow.getAddress())).to.equal(amount + fee);
    await expect(escrow.connect(buyer).release(orderId)).to.be.revertedWithCustomError(escrow, "TooEarly");

    await time.increaseTo(releaseAfter + 1);
    await escrow.connect(buyer).release(orderId);
    expect(await token.balanceOf(seller.address)).to.equal(amount);
    expect(await token.balanceOf(await escrow.getAddress())).to.equal(0n);
    const stored = await escrow.getEscrow(orderId);
    expect(stored.status).to.equal(2n); // Released
  });

  it("refunds the buyer and resolves a dispute", async function () {
    const { token, escrow, arbiter, buyer, seller } = await deploy();
    const orderId = ethers.id("order_2");
    const amount = 200_00n;
    const fee = 4_00n;
    const releaseAfter = (await time.latest()) + 3600;

    await escrow.connect(buyer).createEscrow(orderId, seller.address, amount, fee, releaseAfter, "");
    await escrow.connect(buyer).dispute(orderId, "item not as described");
    expect((await escrow.getEscrow(orderId)).status).to.equal(4n); // Disputed

    await expect(escrow.connect(buyer).resolve(orderId, false)).to.be.revertedWithCustomError(
      escrow,
      "AccessControlUnauthorizedAccount"
    );

    await escrow.connect(arbiter).resolve(orderId, false);
    expect(await token.balanceOf(buyer.address)).to.equal(1_000_00n);
    expect(await token.balanceOf(await escrow.getAddress())).to.equal(0n);
    expect((await escrow.getEscrow(orderId)).status).to.equal(5n); // Resolved
  });

  it("blocks a second escrow for the same order", async function () {
    const { escrow, buyer, seller } = await deploy();
    const orderId = ethers.id("order_3");
    const releaseAfter = (await time.latest()) + 3600;
    await escrow.connect(buyer).createEscrow(orderId, seller.address, 100_00n, 2_00n, releaseAfter, "");
    await expect(
      escrow.connect(buyer).createEscrow(orderId, seller.address, 100_00n, 2_00n, releaseAfter, "")
    ).to.be.revertedWithCustomError(escrow, "EscrowExists");
  });
});
