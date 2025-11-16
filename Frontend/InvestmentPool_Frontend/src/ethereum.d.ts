import type { Eip1193Provider } from "ethers";

type EthEvents = {
  on?: (event: string, handler: (...args: any[]) => void) => void;
  off?: (event: string, handler: (...args: any[]) => void) => void;         
  removeListener?: (event: string, handler: (...args: any[]) => void) => void; 
};

declare global {
  interface Window {
    ethereum?: (Eip1193Provider & { isMetaMask?: boolean }) & EthEvents;
  }
}

export {};
