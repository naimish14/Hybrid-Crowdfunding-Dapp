import { Contract, JsonRpcProvider, WebSocketProvider, EventLog } from "ethers";
import abiJson from "../abi/InvestmentPool.abi.json";
import { DataSource } from "typeorm";
import { ChainCursor } from "../entities/ChainCursor";
import { Pool } from "../entities/Pool";
import { makeHandlers } from "./handlers";

const ABI = (abiJson as any).abi ?? (abiJson as any);

const CONFIRMATIONS = Number(process.env.CONFIRMATIONS ?? 3);
const SYNC_BATCH = Number(process.env.SYNC_BATCH ?? 2000);
const SYNC_EVERY_MS = Number(process.env.SYNC_EVERY_MS ?? 5 * 60 * 1000); // 5 min

export async function startChainListeners(ds: DataSource) {
  const ws = process.env.RPC_WS_URL;
  const http = process.env.RPC_HTTP_URL;
  if (!ws && !http) throw new Error("Set RPC_WS_URL or RPC_HTTP_URL in .env");
  
  const provider = ws ? new WebSocketProvider(ws) : new JsonRpcProvider(http);
  const address = process.env.CONTRACT_ADDRESS;
  if (!address) throw new Error("CONTRACT_ADDRESS not set");

  const contract = new Contract(address, ABI, provider);
  contract.removeAllListeners(); 

  const h = makeHandlers(ds);

  contract.on("PoolCreated", (a, b, c, d, ev) => {
    h.onPoolCreated(a, b, c, d, ev?.log ?? ev).catch(err => 
      console.error("[listener] PoolCreated error:", err)
    );
  });
  
  contract.on("Invested", (a, b, c, ev) => {
    h.onInvested(a, b, c, ev?.log ?? ev).catch(err => 
      console.error("[listener] Invested error:", err)
    );
  });
  
  contract.on("FundsClaimed", (a, _c, _a, ev) => {
    h.onFundsClaimed(a, undefined, undefined, ev?.log ?? ev).catch(err => 
      console.error("[listener] FundsClaimed error:", err)
    );
  });
  
  contract.on("Refunded", (a, b, c, ev) => {
    h.onRefunded(a, b, c, ev?.log ?? ev).catch(err => 
      console.error("[listener] Refunded error:", err)
    );
  });

  const cursorRepo = ds.getRepository(ChainCursor);
  const key = "investmentPool";
  let cursor = await cursorRepo.findOne({ where: { key } });
  
  if (!cursor) {
    const deploymentStart = Number(process.env.START_BLOCK ?? 0);
    cursor = cursorRepo.create({ key, block: String(deploymentStart) });
    await cursorRepo.save(cursor);
    console.log(`[sync] Initialized cursor at block ${deploymentStart}`);
  }

  let syncing = false;
  const runSync = async () => {
    if (syncing) return;
    syncing = true;
    
    try {
      const latest = await provider.getBlockNumber();
      const safeTo = Math.max(0, latest - CONFIRMATIONS);
      let from = Number(cursor!.block);
      
      if (from === 0) from = safeTo;

      if (safeTo > from) {
        console.log(`[sync] Syncing blocks ${from} to ${safeTo}...`);
        
        while (from < safeTo) {
          const to = Math.min(from + SYNC_BATCH, safeTo);
          console.log(`[sync] Processing blocks ${from}-${to}`);

          const pcLogs = await contract.queryFilter(
            contract.filters.PoolCreated(), 
            from, 
            to
          );
          for (const log of pcLogs) {
            if (log instanceof EventLog) {
              await h.onPoolCreated(log.args[0], log.args[1], log.args[2], log.args[3], log);
            }
          }

          const invLogs = await contract.queryFilter(
            contract.filters.Invested(), 
            from, 
            to
          );
          for (const log of invLogs) {
            if (log instanceof EventLog) {
              await h.onInvested(log.args[0], log.args[1], log.args[2], log);
            }
          }

          const fcLogs = await contract.queryFilter(
            contract.filters.FundsClaimed(), 
            from, 
            to
          );
          for (const log of fcLogs) {
            if (log instanceof EventLog) {
              await h.onFundsClaimed(log.args[0], undefined, undefined, log);
            }
          }

          const rfLogs = await contract.queryFilter(
            contract.filters.Refunded(), 
            from, 
            to
          );
          for (const log of rfLogs) {
            if (log instanceof EventLog) {
              await h.onRefunded(log.args[0], log.args[1], log.args[2], log);
            }
          }

          from = to + 1;
          cursor!.block = String(from);
          await cursorRepo.save(cursor!);
        }
        
        console.log(`[sync] Events synced up to block ${safeTo}`);
      }

      await syncPoolStates(ds, contract);

    } catch (e) {
      console.error("[sync] error:", e);
    } finally {
      syncing = false;
    }
  };

  await runSync();
  setInterval(runSync, SYNC_EVERY_MS);

  console.log("✅ Live listeners + 5-min sync started");
}


async function syncPoolStates(ds: DataSource, contract: Contract) {
  const poolRepo = ds.getRepository(Pool);
  
  const activePools = await poolRepo.find({ 
    where: { isClosed: false },
    select: ['id', 'contractPoolId', 'isClosed', 'deadline']
  });

  if (activePools.length === 0) {
    console.log("[sync] No active pools to check");
    return;
  }

  console.log(`[sync] Checking ${activePools.length} active pools...`);

  for (const dbPool of activePools) {
    try {
      const chainPool = await contract.pools(dbPool.contractPoolId);
      
      if (!chainPool || Number(chainPool.id) === 0) {
        console.warn(`[sync] Pool ${dbPool.contractPoolId} not found on chain`);
        continue;
      }

      const isClosedOnChain = chainPool.isClosed;
      
      const currentTimestamp = Math.floor(Date.now() / 1000);
      const deadlineTimestamp = Number(chainPool.deadline);
      const isExpired = currentTimestamp > deadlineTimestamp;

      if (isClosedOnChain && !dbPool.isClosed) {
        console.log(`[sync] Pool ${dbPool.contractPoolId} is closed on-chain, updating DB`);
        dbPool.isClosed = true;
        await poolRepo.save(dbPool);
      } else if (isExpired && !dbPool.isClosed) {
        const goalMet = chainPool.TotalInvested >= chainPool.target;
        
        if (!goalMet) {
          console.log(`[sync] Pool ${dbPool.contractPoolId} expired without meeting goal, marking as closed`);
          dbPool.isClosed = true;
          await poolRepo.save(dbPool);
        } else {
          console.log(`[sync] Pool ${dbPool.contractPoolId} expired but goal met, waiting for creator to claim`);
        }
      }

    } catch (err) {
      console.error(`[sync] Error syncing pool ${dbPool.contractPoolId}:`, err);
    }
  }
  
  console.log("[sync] Pool state sync complete");
}