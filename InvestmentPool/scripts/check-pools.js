const { ethers } = require("hardhat");

async function main() {
  console.log("\n🔍 Checking Pool Status...");
  
  const CONTRACT_ADDRESS = "0xAb6EC4101Fb96D0270f3350bD5d6D7d5f13a8939";
  const InvestmentPool = await ethers.getContractFactory("InvestmentPool");
  const contract = InvestmentPool.attach(CONTRACT_ADDRESS);
  
  const [signer] = await ethers.getSigners();
  console.log(`Your account: ${signer.address}`);
  
  const poolId = 1;
  
  try {
    const pool = await contract.pools(poolId);
    const latestBlock = await ethers.provider.getBlock("latest");
    const currentTime = latestBlock.timestamp;
    
    console.log(`\n📊 Pool #${poolId} Status:`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`Creator: ${pool.creator}`);
    console.log(`Your address: ${signer.address}`);
    console.log(`Are you creator? ${pool.creator.toLowerCase() === signer.address.toLowerCase() ? '✅ YES' : '❌ NO'}`);
    console.log(`\nTarget: ${ethers.formatEther(pool.target)} ETH`);
    console.log(`Total Invested: ${ethers.formatEther(pool.TotalInvested)} ETH`);
    console.log(`Goal Met? ${pool.TotalInvested >= pool.target ? '✅ YES' : '❌ NO'}`);
    console.log(`\nDeadline: ${new Date(Number(pool.deadline) * 1000).toLocaleString()}`);
    console.log(`Current Time: ${new Date(currentTime * 1000).toLocaleString()}`);
    console.log(`Is Expired? ${currentTime > Number(pool.deadline) ? '✅ YES' : '❌ NO'}`);
    console.log(`\nIs Closed? ${pool.isClosed ? '✅ YES' : '❌ NO'}`);
    
    const refundProcessed = await contract.refundProcessed(poolId);
    console.log(`Refund Processed? ${refundProcessed ? '✅ YES' : '❌ NO'}`);
    
    const investorCount = await contract.getInvestorCount(poolId);
    console.log(`Number of Investors: ${investorCount}`);
    
    const yourInvestment = await contract.investments(poolId, signer.address);
    console.log(`Your Investment: ${ethers.formatEther(yourInvestment)} ETH`);
    
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`\n💡 Analysis:`);
    
    if (pool.creator.toLowerCase() !== signer.address.toLowerCase()) {
      console.log(`❌ You are NOT the pool creator. Only the creator can claim funds.`);
      console.log(`   Creator address: ${pool.creator}`);
    } else if (pool.isClosed) {
      console.log(`❌ Pool is already closed. Funds may have already been claimed.`);
    } else if (pool.TotalInvested < pool.target) {
      console.log(`❌ Goal NOT met. Need ${ethers.formatEther(pool.target - pool.TotalInvested)} more ETH.`);
      console.log(`   You can only get a refund after deadline expires.`);
    } else if (currentTime <= Number(pool.deadline) && pool.TotalInvested < pool.target) {
      console.log(`❌ Pool hasn't ended yet and goal not met.`);
    } else {
      console.log(`✅ Pool is ready to claim! You can claim ${ethers.formatEther(pool.TotalInvested)} ETH`);
    }
    
  } catch (error) {
    console.error("\n❌ Error:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });