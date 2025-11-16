import { api } from "./client";

export type BackendUser = { id: number; wallet?: string; address?: string };
export type BackendPool = {
  id: number;
  creator: BackendUser | string | number;
  goal: string | number;          
  deadline: string | number | Date; 
  isClosed?: boolean;
  contractPoolId?: number;
};

export async function getPools(): Promise<BackendPool[]> {
  const { data } = await api.get<BackendPool[]>("/pool");
  return data || [];
}


export async function getPoolById(id: string | number): Promise<BackendPool | null> {
  try {
    const { data } = await api.get<BackendPool>(`/pool/${id}`);
    return data;
  } catch (err) {
    console.error("Failed to fetch pool:", err);
    return null;
  }
}
