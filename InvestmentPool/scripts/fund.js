const { ethers } = require("hardhat");

async function main() {
  console.log("\n💰 Claiming funds from successful pool...");
  
  const CONTRACT_ADDRESS = "0x92A83714358ae2b6FF799c01F6Dd2A19d9Efc6F9";
  const CREATOR_PRIVATE_KEY = "0x15df9e3324a5b1fd2b5293974087cd4f0e309a11b0228f071bd8ca7cf202404e";
  
  const provider = ethers.provider;
  const creatorWallet = new ethers.Wallet(CREATOR_PRIVATE_KEY, provider);
  
  console.log(`Using creator account: ${creatorWallet.address}`);
  
  const InvestmentPool = await ethers.getContractFactory("InvestmentPool");
  const contract = InvestmentPool.attach(CONTRACT_ADDRESS);
  
  const poolId = 1;
  
  try {
    const pool = await contract.pools(poolId);
    console.log(`\nPool #${poolId} Details:`);
    console.log(`- Creator: ${pool.creator}`);
    console.log(`- Target: ${ethers.formatEther(pool.target)} ETH`);
    console.log(`- Total Invested: ${ethers.formatEther(pool.TotalInvested)} ETH`);
    console.log(`- Is Closed: ${pool.isClosed}`);
    
    if (pool.creator.toLowerCase() !== creatorWallet.address.toLowerCase()) {
      console.log("\n⚠️  Wallet address doesn't match pool creator!");
      return;
    }
    
    if (pool.TotalInvested < pool.target) {
      console.log("\n⚠️  Goal not met. Cannot claim funds.");
      return;
    }
    
    if (pool.isClosed) {
      console.log("\n⚠️  Pool already closed. Funds may have been claimed.");
      return;
    }
    
    console.log(`\n✅ Goal met! Ready to claim ${ethers.formatEther(pool.TotalInvested)} ETH`);
    
    const balanceBefore = await provider.getBalance(creatorWallet.address);
    console.log(`Balance before: ${ethers.formatEther(balanceBefore)} ETH`);
    
    console.log(`\n⏳ Claiming funds...`);
    const tx = await contract.connect(creatorWallet).claimFunds(poolId);
    console.log(`Transaction hash: ${tx.hash}`);
    
    const receipt = await tx.wait();
    console.log("\n✅ Funds claimed successfully!");
    
    const balanceAfter = await provider.getBalance(creatorWallet.address);
    console.log(`Balance after: ${ethers.formatEther(balanceAfter)} ETH`);
    
    const gasUsed = receipt.gasUsed * receipt.gasPrice;
    const netReceived = balanceAfter - balanceBefore;
    console.log(`Net received: ${ethers.formatEther(netReceived)} ETH (after gas)`);
    console.log(`Gas used: ${ethers.formatEther(gasUsed)} ETH\n`);
    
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