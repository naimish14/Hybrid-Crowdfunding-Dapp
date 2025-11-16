import { useState, useEffect } from "react";
import { getPools, getPoolById } from "../api/pools";
import { fetchPool } from "../hooks/useEthers";
import type { UIPool } from "../hooks/useEthers";
import PoolCard from "./PoolCard";
// import { getPoolsByInvestor } from "../api/investments";
import { getInvestments, type BackendInvestment } from "../api/investments";
import { useAuth } from "../contexts/AuthContext";


function useWalletAddress() {
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const ethereum = (window as any)?.ethereum;

    async function readAccounts() {
      if (!ethereum) return;
      try {
        const accs: string[] = await ethereum.request({ method: "eth_accounts" });
        if (mounted) setAddress(accs?.[0] ? accs[0].toLowerCase() : null);
      } catch {
      }
    }

    readAccounts();

    if (ethereum?.on) {
      const handler = (accs: string[]) =>
        mounted && setAddress(accs?.[0] ? accs[0].toLowerCase() : null);
      ethereum.on("accountsChanged", handler);
      return () => {
        mounted = false;
        try {
          ethereum.removeListener("accountsChanged", handler);
        } catch {
        }
      };
    }

    return () => {
      mounted = false;
    };
  }, []);

  return address;
}

function BrowsePoolsContent() {
  const [pools, setPools] = useState<UIPool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPools = async () => {
    try {
      setLoading(true);
      setError(null);

      const backendPools = await getPools();

      const poolsWithChainData = await Promise.all(
        backendPools.map(async (backendPool) => {
          try {
            const poolId = (backendPool as any).contractPoolId ?? backendPool.id;
            const chainPool = await fetchPool(poolId);
            return chainPool;
          } catch (err) {
            console.error(`Error fetching pool ${backendPool.id}:`, err);
            return null;
          }
        })
      );

      const valid = poolsWithChainData.filter(
        (p): p is UIPool => p !== null
      );

      setPools(valid);
    } catch (err: any) {
      setError(err?.message || "Failed to load pools");
      console.error("Error loading pools:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPools();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500"></div>
        <p className="text-xl text-gray-600">Loading pools...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {error}
      </div>
    );
  }

  if (pools.length === 0) {
    return (
      <div className="text-center py-16 px-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl">
        <h3 className="text-2xl font-semibold text-gray-700 mb-2">
          No pools available yet
        </h3>
        <p className="text-gray-600">
          Be the first to create an investment pool!
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {pools.map((pool) => (
        <PoolCard key={pool.id} pool={pool} onInvestSuccess={loadPools} />
      ))}
    </div>
  );
}


function MyPoolsContent() {
  const { user } = useAuth(); 
  const [pools, setPools] = useState<UIPool[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMyPools = async () => {
    if (!user?.cognitoId) {
      console.log("⚠️ No cognitoId available");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log("📡 Fetching pools for cognitoId:", user.cognitoId);
      console.log("👛 User has wallets:", user.wallets?.map(w => w.address));
      
      const raw = await getPoolById(user.cognitoId);

      const backendPools = Array.isArray(raw) ? raw : raw ? [raw] : [];
      console.log("✅ Backend returned pools:", backendPools.length);

      const withChain = await Promise.all(
        backendPools.map(async (bp: any) => {
          try {
            const poolId = bp.contractPoolId ?? bp.id;
            console.log(`📡 Fetching on-chain data for pool ${poolId}...`);
            const chainPool = await fetchPool(poolId);
            return chainPool;
          } catch (e) {
            console.error("❌ Error fetching on-chain pool", bp, e);
            return null;
          }
        })
      );

      const validPools = withChain.filter((p): p is UIPool => p !== null);
      console.log("✅ Valid pools with chain data:", validPools.length);
      setPools(validPools);
    } catch (e: any) {
      console.error("❌ Error loading pools:", e);
      setError(e?.message || "Failed to load your pools");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyPools();
  }, [user?.cognitoId]);

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500"></div>
        <p className="text-xl text-gray-600">Loading your account...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500"></div>
        <p className="text-xl text-gray-600">Loading your pools…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        <p className="font-semibold mb-2">Error:</p>
        <p>{error}</p>
        <button 
          onClick={loadMyPools}
          className="mt-3 px-4 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-red-800 font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  if (pools.length === 0) {
    return (
      <div className="text-center py-16 px-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl">
        <h3 className="text-2xl font-semibold text-gray-700 mb-2">No pools yet</h3>
        <p className="text-gray-600">Create a pool to see it here.</p>
        {user.wallets && user.wallets.length > 0 && (
          <p className="text-sm text-gray-500 mt-4">
            Connected wallets: {user.wallets.length}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {user.wallets && user.wallets.length > 1 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
          💡 Showing pools from all your {user.wallets.length} connected wallets
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pools.map((pool) => (
          <PoolCard key={pool.id} pool={pool} onInvestSuccess={loadMyPools} />
        ))}
      </div>
    </div>
  );
}


// function MyInvestmentsContent() {
//   return (
//     <div className="text-center py-16">
//       <h3 className="text-2xl font-semibold text-gray-700 mb-2">My Investments</h3>
//       <p className="text-gray-600">Your investments will appear here</p>
//     </div>
//   );
// }



// function MyInvestmentsContent() {
//   const address = useWalletAddress();
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [pools, setPools] = useState<UIPool[]>([]);
//   const [investmentsByPool, setInvestmentsByPool] = useState<Record<number, number>>({});

//   const loadMyInvestments = async () => {
//     if (!address) return;

//     try {
//       setLoading(true);
//       setError(null);

//       console.log("1. Fetching investments for:", address);

//       // Get investments response
//       const response = await getInvestments(address);
//       console.log("2. API Response:", response);

//       // Extract data
//       const investments = response?.investments || [];
//       console.log("3. Investments array:", investments);

//       if (!Array.isArray(investments) || investments.length === 0) {
//         console.log("4. No investments found");
//         setPools([]);
//         setInvestmentsByPool({});
//         return;
//       }

//       // Calculate total investment per contractPoolId
//       const investmentTotals: Record<number, number> = {};
      
//       for (const inv of investments) {
//         console.log("5. Processing investment:", inv);
        
//         const pool = inv?.pool;
//         const contractPoolId = pool?.contractPoolId;
        
//         console.log("   - Pool:", pool);
//         console.log("   - contractPoolId:", contractPoolId);
        
//         if (typeof contractPoolId !== "number") {
//           console.warn("   - SKIPPED: Invalid contractPoolId");
//           continue;
//         }

//         if (!investmentTotals[contractPoolId]) {
//           investmentTotals[contractPoolId] = 0;
//         }

//         const amount = parseFloat(inv.amount) || 0;
//         investmentTotals[contractPoolId] += amount;
        
//         console.log(`   - Added ${amount} ETH to pool ${contractPoolId}`);
//         console.log(`   - Total for pool ${contractPoolId}: ${investmentTotals[contractPoolId]} ETH`);
//       }

//       console.log("6. Investment totals by contractPoolId:", investmentTotals);

//       // Get unique contract pool IDs
//       const contractPoolIds = Object.keys(investmentTotals).map(Number);
//       console.log("7. Contract Pool IDs to fetch:", contractPoolIds);
      
//       if (contractPoolIds.length === 0) {
//         console.log("8. No valid contract pool IDs");
//         setPools([]);
//         setInvestmentsByPool({});
//         return;
//       }

//       // Fetch on-chain data for each pool
//       console.log("9. Fetching blockchain data...");
//       const chainPools = await Promise.all(
//         contractPoolIds.map(async (contractPoolId) => {
//           try {
//             console.log(`   - Fetching pool ${contractPoolId}...`);
//             const chainPool = await fetchPool(contractPoolId);
//             console.log(`   - Pool ${contractPoolId} fetched:`, chainPool);
//             return chainPool;
//           } catch (e) {
//             console.error(`   - ERROR fetching pool ${contractPoolId}:`, e);
//             return null;
//           }
//         })
//       );

//       const validPools = chainPools.filter((p): p is UIPool => p !== null);
//       console.log("10. Valid pools:", validPools);
      
//       if (validPools.length === 0) {
//         console.warn("11. No valid pools after blockchain fetch!");
//         setPools([]);
//         setInvestmentsByPool({});
//         return;
//       }

//       // Create investment amounts lookup by pool.id (which IS the contractPoolId)
//       const investmentsMap: Record<number, number> = {};
//       validPools.forEach(pool => {
//         console.log(`12. Mapping pool ${pool.id} to investment amount`);
//         console.log(`    - Looking up investmentTotals[${pool.id}]`);
//         console.log(`    - Found: ${investmentTotals[pool.id]} ETH`);
        
//         investmentsMap[pool.id] = investmentTotals[pool.id] || 0;
//       });

//       console.log("13. Final investments map:", investmentsMap);
//       console.log("14. Setting state with pools:", validPools);

//       setPools(validPools);
//       setInvestmentsByPool(investmentsMap);
      
//       console.log("15. ✅ State updated successfully!");

//     } catch (e: any) {
//       console.error("❌ Load error:", e);
//       setError(e?.message || "Failed to load your investments");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     console.log("=== MyInvestmentsContent mounted ===");
//     loadMyInvestments();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [address]);

//   // Log whenever pools state changes
//   useEffect(() => {
//     console.log("🔄 Pools state changed:", pools);
//     console.log("🔄 Investments map:", investmentsByPool);
//   }, [pools, investmentsByPool]);

//   if (!address) {
//     return (
//       <div className="text-center py-16 px-4">
//         <h3 className="text-2xl font-semibold text-gray-700 mb-2">Connect your wallet</h3>
//         <p className="text-gray-600">Please connect MetaMask to see your investments.</p>
//       </div>
//     );
//   }

//   if (loading) {
//     return (
//       <div className="flex flex-col items-center gap-4 py-16">
//         <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500" />
//         <p className="text-xl text-gray-600">Loading your investments…</p>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
//         <p className="font-semibold mb-2">Error:</p>
//         <p>{error}</p>
//       </div>
//     );
//   }

//   if (pools.length === 0) {
//     return (
//       <div className="text-center py-16 px-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl">
//         <h3 className="text-2xl font-semibold text-gray-700 mb-2">No investments yet</h3>
//         <p className="text-gray-600">Invest in a pool to see it here.</p>
//       </div>
//     );
//   }

//   console.log("🎨 Rendering", pools.length, "pool cards");

//   // Render pools with investment amounts
//   return (
//     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//       {pools.map((pool) => {
//         const userInvestment = investmentsByPool[pool.id] || 0;
//         console.log(`Rendering card for pool ${pool.id}, investment: ${userInvestment} ETH`);
        
//         return (
//           <div key={pool.id} className="relative">
//             {/* Investment badge */}
//             <div className="mb-3 px-4 py-2.5 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
//               <p className="text-sm font-bold text-indigo-700">
//                 💰 Your Investment: {userInvestment.toFixed(4)} ETH
//               </p>
//             </div>
            
//             {/* Pool Card */}
//             <PoolCard 
//               pool={pool} 
//               onInvestSuccess={loadMyInvestments} 
//               hideInvestButton={true} 
//             />
//           </div>
//         );
//       })}
//     </div>
//   );
// }






function MyInvestmentsContent() {
  const address = useWalletAddress();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pools, setPools] = useState<UIPool[]>([]);
  const [investmentsByPool, setInvestmentsByPool] = useState<Record<number, number>>({});

  const loadMyInvestments = async () => {
    if (!address) return;

    try {
      setLoading(true);
      setError(null);

      console.log("1. Fetching investments for:", address);

      const response = await getInvestments(address);
      console.log("2. API Response:", response);

      const investments = response?.investments || [];
      console.log("3. Investments array:", investments);

      if (!Array.isArray(investments) || investments.length === 0) {
        console.log("4. No investments found");
        setPools([]);
        setInvestmentsByPool({});
        return;
      }

      const investmentTotals: Record<number, number> = {};
      
      for (const inv of investments) {
        console.log("5. Processing investment:", inv);
        
        const pool = inv?.pool;
        const contractPoolId = pool?.contractPoolId;
        
        console.log("   - Pool:", pool);
        console.log("   - contractPoolId:", contractPoolId);
        
        if (typeof contractPoolId !== "number") {
          console.warn("   - SKIPPED: Invalid contractPoolId");
          continue;
        }

        if (!investmentTotals[contractPoolId]) {
          investmentTotals[contractPoolId] = 0;
        }

        const amount = parseFloat(inv.amount) || 0;
        investmentTotals[contractPoolId] += amount;
        
        console.log(`   - Added ${amount} ETH to pool ${contractPoolId}`);
        console.log(`   - Total for pool ${contractPoolId}: ${investmentTotals[contractPoolId]} ETH`);
      }

      console.log("6. Investment totals by contractPoolId:", investmentTotals);

      const contractPoolIds = Object.keys(investmentTotals).map(Number);
      console.log("7. Contract Pool IDs to fetch:", contractPoolIds);
      
      if (contractPoolIds.length === 0) {
        console.log("8. No valid contract pool IDs");
        setPools([]);
        setInvestmentsByPool({});
        return;
      }

      console.log("9. Fetching blockchain data...");
      const chainPools = await Promise.all(
        contractPoolIds.map(async (contractPoolId) => {
          try {
            console.log(`   - Fetching pool ${contractPoolId}...`);
            const chainPool = await fetchPool(contractPoolId);
            console.log(`   - Pool ${contractPoolId} fetched:`, chainPool);
            return chainPool;
          } catch (e) {
            console.error(`   - ERROR fetching pool ${contractPoolId}:`, e);
            return null;
          }
        })
      );

      const validPools = chainPools.filter((p): p is UIPool => p !== null);
      console.log("10. Valid pools:", validPools);
      
      if (validPools.length === 0) {
        console.warn("11. No valid pools after blockchain fetch!");
        setPools([]);
        setInvestmentsByPool({});
        return;
      }

      const investmentsMap: Record<number, number> = {};
      validPools.forEach(pool => {
        console.log(`12. Mapping pool ${pool.id} to investment amount`);
        console.log(`    - Looking up investmentTotals[${pool.id}]`);
        console.log(`    - Found: ${investmentTotals[pool.id]} ETH`);
        
        investmentsMap[pool.id] = investmentTotals[pool.id] || 0;
      });

      console.log("13. Final investments map:", investmentsMap);
      console.log("14. Setting state with pools:", validPools);

      setPools(validPools);
      setInvestmentsByPool(investmentsMap);
      
      console.log("15. ✅ State updated successfully!");

    } catch (e: any) {
      console.error("❌ Load error:", e);
      setError(e?.message || "Failed to load your investments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log("=== MyInvestmentsContent mounted ===");
    loadMyInvestments();
  }, [address]);

  useEffect(() => {
    console.log("🔄 Pools state changed:", pools);
    console.log("🔄 Investments map:", investmentsByPool);
  }, [pools, investmentsByPool]);

  if (!address) {
    return (
      <div className="text-center py-16 px-4">
        <h3 className="text-2xl font-semibold text-gray-700 mb-2">Connect your wallet</h3>
        <p className="text-gray-600">Please connect MetaMask to see your investments.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500" />
        <p className="text-xl text-gray-600">Loading your investments…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        <p className="font-semibold mb-2">Error:</p>
        <p>{error}</p>
      </div>
    );
  }

  if (pools.length === 0) {
    return (
      <div className="text-center py-16 px-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl">
        <h3 className="text-2xl font-semibold text-gray-700 mb-2">No investments yet</h3>
        <p className="text-gray-600">Invest in a pool to see it here.</p>
      </div>
    );
  }

  console.log("🎨 Rendering", pools.length, "pool cards");

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {pools.map((pool) => {
        const userInvestment = investmentsByPool[pool.id] || 0;
        console.log(`Rendering card for pool ${pool.id}, investment: ${userInvestment} ETH`);
        
        return (
          <div key={pool.id} className="relative">
            <div className="mb-3 px-4 py-2.5 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
              <p className="text-sm font-bold text-indigo-700">
                💰 Your Investment: {userInvestment.toFixed(4)} ETH
              </p>
            </div>
            
            <PoolCard 
              pool={pool} 
              onInvestSuccess={loadMyInvestments} 
              hideInvestButton={true} 
            />
          </div>
        );
      })}
    </div>
  );
}




function Tabs() {
  const [activeTab, setActiveTab] = useState<"browse" | "my-pools" | "my-investments">("browse");

  const tabs = [
    { id: "browse", label: "Browse Pools" },
    { id: "my-pools", label: "My Pools" },
    { id: "my-investments", label: "My Investments" },
  ] as const;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="flex items-center justify-center pt-3 pb-8">
        <div className="inline-flex gap-1 p-1.5 bg-white rounded-2xl shadow-lg border border-slate-200">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                px-8 py-3.5 rounded-xl font-semibold text-sm tracking-wide
                transition-all duration-300 ease-out
                ${activeTab === tab.id
                  ? "text-white shadow-md bg-indigo-500"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"}
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-12">
        {activeTab === "browse" && <BrowsePoolsContent />}
        {activeTab === "my-pools" && <MyPoolsContent />}
        {activeTab === "my-investments" && <MyInvestmentsContent />}
      </div>
    </div>
  );
}

export default Tabs;
