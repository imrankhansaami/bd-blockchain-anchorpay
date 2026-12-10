import { expect } from "chai";
import { ethers } from "hardhat";
import { MerkleTree, hashLeaf } from "./merkle";

describe("SettlementRegistry", function () {
  async function deploy() {
    const [admin, operator, auditor, stranger] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory("SettlementRegistry");
    const registry = await Registry.deploy(admin.address);
    await registry.waitForDeployment();
    await registry.grantRole(await registry.OPERATOR_ROLE(), operator.address);
    return { registry, admin, operator, auditor, stranger };
  }

  it("anchors a batch and verifies a merchant proof", async function () {
    const { registry, operator, auditor } = await deploy();
    const rows = [
      "pay_1|mer_1|100000|2200|97800",
      "pay_2|mer_1|250000|5500|244500",
      "pay_3|mer_2|99000|1980|97020",
    ];
    const tree = new MerkleTree(rows);
    const batchId = ethers.id("batch_2026_01");
    const leaf = hashLeaf(rows[0]);
    const proof = tree.proof(0);

    await expect(
      registry
        .connect(operator)
        .anchorSettlement(
          batchId,
          tree.root,
          439320,
          3,
          "BDT",
          "ipfs://anchorpay/batches/batch_2026_01"
        )
    )
      .to.emit(registry, "SettlementAnchored")
      .withArgs(batchId, tree.root, 439320, 3, "BDT", operator.address, "ipfs://anchorpay/batches/batch_2026_01");

    expect(await registry.connect(auditor).verify(batchId, leaf, proof)).to.equal(true);
    expect(await registry.verify(batchId, hashLeaf("tampered"), proof)).to.equal(false);

    const anchor = await registry.getAnchor(batchId);
    expect(anchor.merkleRoot).to.equal(tree.root);
    expect(anchor.totalNetMinor).to.equal(439320n);
    expect(anchor.revoked).to.equal(false);
    expect(await registry.batchCount()).to.equal(1n);
  });

  it("rejects duplicate batches and unauthorised anchors", async function () {
    const { registry, operator, stranger } = await deploy();
    const batchId = ethers.id("batch_1");
    const root = ethers.id("root");
    await registry.connect(operator).anchorSettlement(batchId, root, 1, 1, "BDT", "");
    await expect(
      registry.connect(operator).anchorSettlement(batchId, root, 1, 1, "BDT", "")
    ).to.be.revertedWithCustomError(registry, "AnchorAlreadyExists");
    await expect(
      registry.connect(stranger).anchorSettlement(ethers.id("batch_2"), root, 1, 1, "BDT", "")
    ).to.be.revertedWithCustomError(registry, "AccessControlUnauthorizedAccount");
  });

  it("lets an admin revoke an anchor", async function () {
    const { registry, operator } = await deploy();
    const batchId = ethers.id("batch_revoke");
    await registry.connect(operator).anchorSettlement(batchId, ethers.id("root"), 1, 1, "BDT", "");
    await registry.revokeAnchor(batchId, "operator error");
    const anchor = await registry.getAnchor(batchId);
    expect(anchor.revoked).to.equal(true);
    expect(await registry.verify(batchId, ethers.id("leaf"), [])).to.equal(false);
  });
});
