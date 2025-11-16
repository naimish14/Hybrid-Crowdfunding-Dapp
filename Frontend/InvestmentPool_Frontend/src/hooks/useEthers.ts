import { BrowserProvider, JsonRpcProvider, Contract, formatEther, parseEther } from "ethers";
import ABI from "../contracts/InvestmentPool.abi.json";
import { CONTRACT_ADDRESS, RPC_URL, CHAIN_ID } from "../config/contract";

export function getReadProvider() {
    return new JsonRpcProvider(RPC_URL);
}

export async function getWriteProvider() {
    if (!window.ethereum) throw new Error("Metamask not installed");
    const provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== CHAIN_ID) {
        try { await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }] }); }
        catch { }
    }
    return provider;
}

export async function getReadContract() {
    return new Contract(CONTRACT_ADDRESS, ABI, getReadProvider());
}

export async function getWriteContract() {
    const provider = await getWriteProvider();
    const signer = await provider.getSigner();
    return new Contract(CONTRACT_ADDRESS, ABI, signer);
}

export async function fetchPoolCount(): Promise<number> {
    const c = await (await getReadContract()).PoolCount();
    return Number(c);
}



export type UIPool = {
    id: number;
    creator: string;
    targetEth: string;
    deadline: number;
    totalInvestedEth: string;
    isClosed: boolean;
    investorCount: number;
    progressPct: number;
    timeLeft: string;
    status: "Active" | "GoalMet" | "Expired" | "Expired-Refund";
}

const now = async () => {
    const provider = getReadProvider();
    const block = await provider.getBlock('latest');
    return block ? block.timestamp : Math.floor(Date.now() / 1000);
};

const timeLeftStr = async (deadline: number) => {
    const currentTime = await now();
    const d = deadline - currentTime;
    if (d <= 0) return "Expired";
    const days = Math.floor(d / 86400);
    const hours = Math.floor((d % 86400) / 3600);
    return `${days}d ${hours}h`;
};

export async function fetchPool(id: number): Promise<UIPool> {
    const c = await getReadContract();
    const p = await c.pools(id);
    const invested = Number(formatEther(p.TotalInvested as bigint));
    const target = Number(formatEther(p.target as bigint));
    
    const investorCount = Number(await c.getInvestorCount(id));
    
    const currentTime = await now();
    const expired = currentTime > Number(p.deadline);
    const goalMet = invested >= target;
    
    let status: UIPool["status"] = "Active";
    
    if (p.isClosed) {
        status = goalMet ? "GoalMet" : "Expired";
    }
    else if (!expired && !goalMet) {
        status = "Active";
    }
    else if (goalMet) {
        status = "GoalMet";
    }
    else if (expired && !goalMet) {
        const processed = await c.refundProcessed(id);
        status = (!processed && invested > 0) ? "Expired-Refund" : "Expired";
    }
    
    return {
        id: Number(p.id),
        creator: p.creator,
        targetEth: formatEther(p.target as bigint),
        deadline: Number(p.deadline),
        totalInvestedEth: formatEther(p.TotalInvested as bigint),
        isClosed: p.isClosed,
        investorCount,
        progressPct: target > 0 ? Math.min(100, Math.round((invested / target) * 100)) : 0,
        timeLeft: await timeLeftStr(Number(p.deadline)),
        status,
    };
}

export async function createPool(goalEth: string, durationSec: number) {
    const c = await getWriteContract();
    const tx = await c.createPool(parseEther(goalEth), durationSec);
    return tx.wait();
}

export async function invest(poolId: number, amountEth: string) {
    const c = await getWriteContract();
    const tx = await c.invest(poolId, { value: parseEther(amountEth) });
    return tx.wait();
}

export async function claimFunds(poolId: number) {
    const c = await getWriteContract();
    const tx = await c.claimFunds(poolId);
    return tx.wait();
}

export async function claimRefund(poolId: number) {
    const c = await getWriteContract();
    const tx = await c.claimRefund(poolId);
    return tx.wait();
}