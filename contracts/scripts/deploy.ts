import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer, operator, auditor, arbiter, buyer, seller] =
    await ethers.getSigners();

  console.log("Deploying BD Blockchain AnchorPay contracts...");
  console.log("Deployer:", deployer.address);

  const MockBDT = await ethers.getContractFactory("MockBDT");
  const mockBdt = await MockBDT.deploy();
  await mockBdt.waitForDeployment();

  const SettlementRegistry = await ethers.getContractFactory("SettlementRegistry");
  const settlementRegistry = await SettlementRegistry.deploy(deployer.address);
  await settlementRegistry.waitForDeployment();

  const MerchantRegistry = await ethers.getContractFactory("MerchantRegistry");
  const merchantRegistry = await MerchantRegistry.deploy(deployer.address);
  await merchantRegistry.waitForDeployment();

  const MarketplaceEscrow = await ethers.getContractFactory("MarketplaceEscrow");
  const escrow = await MarketplaceEscrow.deploy(
    await mockBdt.getAddress(),
    deployer.address,
    deployer.address
  );
  await escrow.waitForDeployment();

  // Grant operational roles to separate keys so no single key can both anchor
  // and administer the registry.
  await (await settlementRegistry.grantRole(await settlementRegistry.OPERATOR_ROLE(), operator.address)).wait();
  await (await settlementRegistry.grantRole(await settlementRegistry.AUDITOR_ROLE(), auditor.address)).wait();
  await (await merchantRegistry.grantRole(await merchantRegistry.OPERATOR_ROLE(), operator.address)).wait();
  await (await escrow.grantRole(await escrow.ARBITER_ROLE(), arbiter.address)).wait();
  await (await escrow.grantRole(await escrow.OPERATOR_ROLE(), operator.address)).wait();
  // The platform operator key also acts as the escrow buyer/arbiter for the
  // sandbox marketplace, so the API can exercise every path end to end.
  await (await escrow.grantRole(await escrow.ARBITER_ROLE(), deployer.address)).wait();
  await (await escrow.grantRole(await escrow.OPERATOR_ROLE(), deployer.address)).wait();

  // Seed sandbox balances for the marketplace demo. The deployer is the
  // platform-controlled escrow buyer; the seller receives released funds.
  await (await mockBdt.mint(deployer.address, 10_000_000_00n)).wait(); // 10,000,000.00 mBDT
  await (await mockBdt.mint(seller.address, 10_000_00n)).wait();
  await (await mockBdt.connect(deployer).approve(await escrow.getAddress(), 2n ** 256n - 1n)).wait();

  const artifact = (name: string) => require(`../artifacts/contracts/${name}.sol/${name}.json`);

  const deployment = {
    network: network.name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      mockBdt: {
        address: await mockBdt.getAddress(),
        abi: artifact("MockBDT").abi,
      },
      settlementRegistry: {
        address: await settlementRegistry.getAddress(),
        abi: artifact("SettlementRegistry").abi,
      },
      merchantRegistry: {
        address: await merchantRegistry.getAddress(),
        abi: artifact("MerchantRegistry").abi,
      },
      marketplaceEscrow: {
        address: await escrow.getAddress(),
        abi: artifact("MarketplaceEscrow").abi,
      },
    },
    actors: {
      deployer: deployer.address,
      operator: operator.address,
      auditor: auditor.address,
      arbiter: arbiter.address,
      buyer: buyer.address,
      seller: seller.address,
    },
  };

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${network.name}.json`);
  fs.writeFileSync(outFile, JSON.stringify(deployment, null, 2));

  console.log("Contracts deployed:");
  console.log("  MockBDT:            ", deployment.contracts.mockBdt.address);
  console.log("  SettlementRegistry: ", deployment.contracts.settlementRegistry.address);
  console.log("  MerchantRegistry:   ", deployment.contracts.merchantRegistry.address);
  console.log("  MarketplaceEscrow:  ", deployment.contracts.marketplaceEscrow.address);
  console.log("Deployment written to", outFile);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
