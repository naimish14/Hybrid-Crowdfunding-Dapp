const { ethers } = require("hardhat");

async function main() {
  const CONTRACT_ADDRESS = "0xc91b321661215E8A9eD716A69faBF9C71EcDBfab";
  const poolId = 1;
  const investmentAmount = "0.5"; 
  const accountIndex = 0; 
  
  console.log("\n💰 Investing from different account...");
  
  const accounts = await ethers.getSigners();
  console.log(`\nAvailable accounts: ${accounts.length}`);
  
  const investor = accounts[accountIndex];
  console.log(`Using account #${accountIndex}: ${investor.address}`);
  
  const InvestmentPool = await ethers.getContractFactory("InvestmentPool");
  const contract = InvestmentPool.attach(CONTRACT_ADDRESS);
  
  try {
    const balance = await ethers.provider.getBalance(investor.address);
    console.log(`Balance: ${ethers.formatEther(balance)} ETH`);
    
    console.log(`\n⏳ Investing ${investmentAmount} ETH into Pool #${poolId}...`);
    const tx = await contract.connect(investor).invest(poolId, {
      value: ethers.parseEther(investmentAmount)
    });
    console.log(`Transaction hash: ${tx.hash}`);
    
    await tx.wait();
    console.log("\n✅ Investment successful!\n");
    
    const pool = await contract.pools(poolId);
    console.log(`Pool Total: ${ethers.formatEther(pool.TotalInvested)} ETH`);
    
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