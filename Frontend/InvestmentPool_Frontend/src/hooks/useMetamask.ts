import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserProvider, getAddress } from "ethers";

export type WalletState = {
  address: string | null;
  chainId: string | null;
  isConnecting: boolean;
  error: string | null;
};

function shorten(addr: string, left = 6, right = 4) {
  return `${addr.slice(0, left)}...${addr.slice(-right)}`;
}

export default function useMetamask() {
  const [state, setState] = useState<WalletState>({
    address: null,
    chainId: null,
    isConnecting: false,
    error: null,
  });

  const provider = useMemo(() => {
    if (typeof window !== "undefined" && window.ethereum) {
      return new BrowserProvider(window.ethereum);
    }
    return null;
  }, []);

  const refreshFromProvider = useCallback(async () => {
    if (!provider) return;

    try {
      const network = await provider.getNetwork();
      const accounts = (await provider.send("eth_accounts", [])) as string[];
      const address = accounts[0] ? getAddress(accounts[0]) : null;

      setState((s) => ({
        ...s,
        address,
        chainId: network.chainId?.toString() ?? null,
        error: null,
      }));
    } catch (err: any) {
      setState((s) => ({ ...s, error: err?.message ?? "Wallet error" }));
    }
  }, [provider]);

  const connect = useCallback(async () => {
    if (!provider) {
      setState((s) => ({ ...s, error: "MetaMask not found. Install the extension." }));
      return;
    }
    setState((s) => ({ ...s, isConnecting: true, error: null }));
    try {
      const accounts = (await provider.send("eth_requestAccounts", [])) as string[];
      const address = getAddress(accounts[0]);

      const network = await provider.getNetwork();

      setState({
        address,
        chainId: network.chainId?.toString() ?? null,
        isConnecting: false,
        error: null,
      });
    } catch (err: any) {
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: err?.message ?? "User rejected or connection failed",
      }));
    }
  }, [provider]);

  const disconnect = useCallback(() => {
    setState({ address: null, chainId: null, isConnecting: false, error: null });
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;

    const onAccountsChanged = (accs: string[]) => {
      setState((s) => ({
        ...s,
        address: accs[0] ? getAddress(accs[0]) : null,
      }));
    };

    const onChainChanged = (_hexChainId: string) => {
      refreshFromProvider();
    };

    window.ethereum.on?.("accountsChanged", onAccountsChanged);
    window.ethereum.on?.("chainChanged", onChainChanged);

    return () => {
      window.ethereum?.removeListener?.("accountsChanged", onAccountsChanged);
      window.ethereum?.removeListener?.("chainChanged", onChainChanged);
    };
  }, [refreshFromProvider]);

  useEffect(() => {
    refreshFromProvider();
  }, [refreshFromProvider]);

  return {
    ...state,
    connect,
    disconnect,
    shorten,
    hasProvider: !!provider,
  };
}