import { api } from "./client";

export type BackendInvestment = {
  id: number;
  amount: string;
  investorAddress: string;
  txHash?: string;
  createdAt: string;
  pool: {
    id: number;
    contractPoolId: number;
    goal: string;
    deadline: Date;
    isClosed: boolean;
  };
  investorWallet?: {  
    id: number;
    address: string;
    nickname?: string;
  };
};

export type InvestmentResponse = {
  type: "byUser" | "byWalletAddress";  
  address?: string; 
  user?: {  
    id: number;
    cognitoId: string;
  };
  wallets?: any[]; 
  pools: any[];
  investments: BackendInvestment[];
};

export async function getInvestments(addressOrCognitoId: string): Promise<InvestmentResponse> {
  try {
    const { data } = await api.get<InvestmentResponse>(`/investment/${addressOrCognitoId}`);
    console.log("Raw API response:", data);
    return data;
  } catch (error) {
    console.error("Error fetching investments:", error);
    throw error;
  }
}