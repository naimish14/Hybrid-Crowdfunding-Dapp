const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contract from:", deployer.address);

  const ContractFactory = await hre.ethers.getContractFactory("InvestmentPool");
  const contract = await ContractFactory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("InvestmentPool deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
