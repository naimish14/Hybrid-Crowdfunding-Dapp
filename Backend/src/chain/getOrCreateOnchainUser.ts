import { DataSource } from "typeorm";
import { Wallet } from "../entities/Wallet";

const addrKey = (a: string) => a.toLowerCase();

export async function getOrCreateWallet(ds: DataSource, address: string): Promise<Wallet> {
  const repo = ds.getRepository(Wallet);
  const normalizedAddress = addrKey(address);
  
  let wallet = await repo.findOne({ 
    where: { address: normalizedAddress },
    relations: { user: true }
  });
  
  if (!wallet) {
    wallet = repo.create({
      address: normalizedAddress,
      user: null, 
      isPrimary: false,
    });
    await repo.save(wallet);
    console.log(`[wallet] Created unclaimed wallet: ${normalizedAddress}`);
  }
  
  return wallet;
}