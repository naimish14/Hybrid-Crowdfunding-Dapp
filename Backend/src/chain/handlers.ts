import { DataSource } from "typeorm";
import { formatEther } from "ethers";
import { Pool } from "../entities/Pool";
import { Investment } from "../entities/Investment";
import { Refund } from "../entities/Refund";
import { getOrCreateWallet } from "./getOrCreateOnchainUser"; // ✅ CHANGE

export function makeHandlers(ds: DataSource) {
  const poolRepo = ds.getRepository(Pool);
  const invRepo = ds.getRepository(Investment);
  const refRepo = ds.getRepository(Refund);

  return {
    onPoolCreated: async (
      id: any, 
      creator: string, 
      targetWei: any, 
      deadlineSec: any, 
      ev?: any
    ) => {
      try {
        const creatorWallet = await getOrCreateWallet(ds, creator);
        const contractPoolId = Number(id);
        const goal = formatEther(targetWei);
        const deadline = new Date(Number(deadlineSec) * 1000);

        const existing = await poolRepo.findOne({ where: { contractPoolId } });
        
        if (existing) {
          existing.goal = goal;
          existing.deadline = deadline;
          existing.isClosed = false;
          existing.creatorWallet = creatorWallet; 
          existing.creator = null; 
          await poolRepo.save(existing);
          console.log(`[handler] Updated pool ${contractPoolId}`);
        } else {
          const newPool = poolRepo.create({
            contractPoolId,
            creatorWallet, 
            creator: null, 
            goal,
            deadline,
            isClosed: false,
          });
          await poolRepo.save(newPool);
          console.log(`[handler] Created pool ${contractPoolId} by wallet ${creator}`);
        }
      } catch (err) {
        console.error("[handler] onPoolCreated error:", err);
      }
    },

   onInvested: async (
  poolId: any, 
  investor: string,
  amountWei: any, 
  ev: any
) => {
  try {
    const contractPoolId = Number(poolId);
    const pool = await poolRepo.findOne({ where: { contractPoolId } });
    
    if (!pool) {
      console.warn(`[handler] Pool ${contractPoolId} not found for investment`);
      return;
    }

    const amount = formatEther(amountWei);
    const txHash = ev?.transactionHash ?? ev?.log?.transactionHash;
    const logIndex = ev?.index ?? ev?.log?.index;

    if (typeof txHash === "string" && typeof logIndex === "number") {
      const dup = await invRepo.findOne({ where: { txHash, logIndex } });
      if (dup) {
        console.log(`[handler] Duplicate investment detected, skipping (tx: ${txHash})`);
        return;
      }
    }

    const investorWallet = await getOrCreateWallet(ds, investor);
    
    const investment = invRepo.create({
      pool,
      investorWallet, 
      investor: null, 
      amount,
      investorAddress: investor, 
      txHash,
      logIndex,
    });
    
    await invRepo.save(investment);
    console.log(`[handler] Recorded investment: ${amount} ETH by ${investor} in pool ${contractPoolId}`);
  } catch (err) {
    console.error("[handler] onInvested error:", err);
  }
},
    onFundsClaimed: async (
      poolId: any, 
      _creator?: string, 
      _amountWei?: any, 
      _ev?: any
    ) => {
      try {
        const contractPoolId = Number(poolId);
        const pool = await poolRepo.findOne({ where: { contractPoolId } });
        
        if (pool && !pool.isClosed) {
          pool.isClosed = true;
          await poolRepo.save(pool);
          console.log(`[handler] Pool ${contractPoolId} closed (funds claimed)`);
        }
      } catch (err) {
        console.error("[handler] onFundsClaimed error:", err);
      }
    },

    onRefunded: async (
      poolId: any, 
      investor: string, 
      amountWei: any, 
      ev: any
    ) => {
      try {
        const contractPoolId = Number(poolId);
        const pool = await poolRepo.findOne({ where: { contractPoolId } });
        
        if (!pool) {
          console.warn(`[handler] Pool ${contractPoolId} not found for refund`);
          return;
        }

        const amount = formatEther(amountWei);
        const txHash = ev?.transactionHash ?? ev?.log?.transactionHash;
        const logIndex = ev?.index ?? ev?.log?.index;

        if (typeof txHash === "string" && typeof logIndex === "number") {
          const dup = await refRepo.findOne({ where: { txHash, logIndex } });
          if (dup) {
            console.log(`[handler] Duplicate refund detected, skipping (tx: ${txHash})`);
            return;
          }
        }

        const wallet = await getOrCreateWallet(ds, investor);
        
        const refund = refRepo.create({
          pool,
          wallet, 
          user: null, 
          amount,
          txHash,
          logIndex,
        });
        
        await refRepo.save(refund);
        console.log(`[handler] Recorded refund: ${amount} ETH from pool ${contractPoolId}`);
      } catch (err) {
        console.error("[handler] onRefunded error:", err);
      }
    },
  };
}