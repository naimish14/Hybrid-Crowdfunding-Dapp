import { api } from "./client";

export async function linkWallet(
  accessToken: string,
  walletAddress: string,
  nickname?: string
) {
  const { data } = await api.post(
    "/auth/link-wallet",
    { walletAddress, nickname },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );
  return data;
}

export async function getMe(accessToken: string) {
  const { data } = await api.get("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  return data;
}