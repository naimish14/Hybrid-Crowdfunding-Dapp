// import React, { useState } from "react";
// import { JsonRpcProvider, BrowserProvider, Contract } from "ethers";
// import abi from "./contracts/InvestmentPool.abi.json"; // adjust path if needed

// // ⬇️ Set these for your setup
// const RPC_URL = "http://127.0.0.1:7545";              // Ganache RPC
// const CHAIN_ID = 1337;                                // or 5777 — match Ganache
// const CONTRACT_ADDRESS = "0xd441A6D823971f2c3e2680028475dC66AD16584e"; // your deployed address

// export default function ConnectionTester() {
//   const [log, setLog] = useState<string[]>([]);
//   const push = (line: string) => setLog((l) => [line, ...l]);

//   const testRPC = async () => {
//     try {
//       const p = new JsonRpcProvider(RPC_URL);
//       const net = await p.getNetwork();
//       const block = await p.getBlockNumber();
//       push(`✅ RPC OK • chainId=${net.chainId.toString()} • latestBlock=${block}`);
//     } catch (e: any) {
//       push(`❌ RPC FAIL: ${e.message || e}`);
//     }
//   };

//   const testWallet = async () => {
//     try {
//       if (!window.ethereum) return push("❌ MetaMask not found");
//       await window.ethereum.request({ method: "eth_requestAccounts" });
//       const p = new BrowserProvider(window.ethereum);
//       const net = await p.getNetwork();
//       const signer = await p.getSigner();
//       push(`✅ Wallet OK • chainId=${net.chainId.toString()} • account=${await signer.getAddress()}`);
//     } catch (e: any) {
//       push(`❌ Wallet FAIL: ${e.message || e}`);
//     }
//   };

//   const testContractRead = async () => {
//     try {
//       const p = new JsonRpcProvider(RPC_URL);
//       const c = new Contract(CONTRACT_ADDRESS, abi, p);
//       const count = await c.PoolCount(); // exists in your ABI
//       push(`✅ Contract READ OK • PoolCount=${count.toString()}`);
//     } catch (e: any) {
//       push(`❌ Contract READ FAIL: ${e.message || e}`);
//     }
//   };

//   // Optional: tiny write test (creates a small pool). Cancel in MetaMask if you don't want it.
//   const testContractWrite = async () => {
//     try {
//       if (!window.ethereum) return push("❌ MetaMask not found");
//       await window.ethereum.request({ method: "eth_requestAccounts" });
//       const p = new BrowserProvider(window.ethereum);
//       const c = new Contract(CONTRACT_ADDRESS, abi, await p.getSigner());
//       const tx = await c.createPool(/** goal wei */ 10n ** 16n, /** 5 min */ 300n); // 0.01 ETH, 5 minutes
//       push(`📝 Sent tx: ${tx.hash}`);
//       const rc = await tx.wait();
//       push(`✅ Contract WRITE OK • mined in block ${rc.blockNumber}`);
//     } catch (e: any) {
//       push(`❌ Contract WRITE FAIL: ${e.message || e}`);
//     }
//   };

//   return (
//     <div className="p-4 space-y-3">
//       <div className="flex gap-2 flex-wrap">
//         <button onClick={testRPC} className="px-3 py-1.5 rounded bg-black text-white">Test RPC (read)</button>
//         <button onClick={testWallet} className="px-3 py-1.5 rounded bg-black text-white">Test Wallet (write)</button>
//         <button onClick={testContractRead} className="px-3 py-1.5 rounded bg-black text-white">Test Contract Read</button>
//         <button onClick={testContractWrite} className="px-3 py-1.5 rounded bg-black/80 text-white">Test Contract Write*</button>
//       </div>
//       <div className="text-xs text-slate-500">*Write test will prompt MetaMask; you can cancel.</div>
//       <pre className="bg-slate-100 p-3 rounded text-sm overflow-auto h-48">{log.join("\n")}</pre>
//     </div>
//   );
// }
