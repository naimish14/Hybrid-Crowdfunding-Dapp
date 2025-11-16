const { ethers } = require("hardhat");

async function main() {
  console.log("\n💰 Claiming refund from expired pool...");
  
  const CONTRACT_ADDRESS = "0xc91b321661215E8A9eD716A69faBF9C71EcDBfab"; 
  const InvestmentPool = await ethers.getContractFactory("InvestmentPool");
  const contract = InvestmentPool.attach(CONTRACT_ADDRESS);
  
  const [signer] = await ethers.getSigners();
  console.log(`Using account: ${signer.address}`);
  
  const poolId = 1;
  
  try {
    const pool = await contract.pools(poolId);
    console.log(`\nPool #${poolId} Details:`);
    console.log(`- Creator: ${pool.creator}`);
    console.log(`- Target: ${ethers.formatEther(pool.target)} ETH`);
    console.log(`- Total Invested: ${ethers.formatEther(pool.TotalInvested)} ETH`);
    console.log(`- Deadline: ${new Date(Number(pool.deadline) * 1000).toLocaleString()}`);
    console.log(`- Is Closed: ${pool.isClosed}`);
    
    const latestBlock = await ethers.provider.getBlock("latest");
    const isExpired = latestBlock.timestamp > Number(pool.deadline);
    console.log(`- Is Expired: ${isExpired}`);
    
    if (!isExpired) {
      console.log("\n⚠️  Pool has not expired yet. Cannot claim refund.");
      return;
    }
    
    const goalMet = pool.TotalInvested >= pool.target;
    if (goalMet) {
      console.log("\n⚠️  Pool goal was met. Cannot claim refund.");
      return;
    }
    
    console.log(`\n⏳ Claiming refund...`);
    const tx = await contract.claimRefund(poolId);
    console.log(`Transaction hash: ${tx.hash}`);
    
    await tx.wait();
    console.log("\n✅ Refund claimed successfully!\n");
    
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    if (error.reason) console.error("Reason:", error.reason);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });