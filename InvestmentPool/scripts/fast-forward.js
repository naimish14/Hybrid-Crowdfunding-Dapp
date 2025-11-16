const { ethers } = require("hardhat");

async function main() {
  console.log("\n⏰ Current blockchain time...");
  
  let block = await ethers.provider.getBlock("latest");
  console.log(`Before: ${new Date(block.timestamp * 1000).toLocaleString()}`);
  
  console.log("\n⏩ Fast forwarding time by 1 day...");
  await ethers.provider.send("evm_increaseTime", [86400]);
  await ethers.provider.send("evm_mine", []);
  
  block = await ethers.provider.getBlock("latest");
  console.log(`After: ${new Date(block.timestamp * 1000).toLocaleString()}`);
  
  console.log("\n✅ Time fast-forwarded successfully!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });