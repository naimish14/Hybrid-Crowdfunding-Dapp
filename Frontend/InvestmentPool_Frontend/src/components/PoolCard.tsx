import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  Typography,
  Box,
  LinearProgress,
  TextField,
  Button,
  Chip,
  Stack,
} from "@mui/material";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PeopleIcon from "@mui/icons-material/People";
import { invest, claimRefund, claimFunds, getWriteProvider, getReadContract } from "../hooks/useEthers";
import type { UIPool } from "../hooks/useEthers";
import { formatEther } from "ethers";

type Props = {
  pool: UIPool;
  onInvestSuccess?: () => void;
  hideInvestButton?: boolean;
};

export default function PoolCard({ pool, onInvestSuccess, hideInvestButton }: Props) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userAddress, setUserAddress] = useState<string>("");
  const [userInvestment, setUserInvestment] = useState<number>(0);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const provider = await getWriteProvider();
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        setUserAddress(address.toLowerCase());

        const contract = await getReadContract();
        const investment = await contract.investments(pool.id, address);
        setUserInvestment(Number(formatEther(investment)));
      } catch (e) {
        console.error("Error fetching user data:", e);
      }
    };

    fetchUserData();
  }, [pool.id]);

  const handleInvest = async () => {
    setError(null);
    const amountNum = Number(amount);

    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    try {
      setBusy(true);
      await invest(pool.id, amount);
      setAmount("");
      onInvestSuccess?.();
    } catch (e: any) {
      setError(e?.reason || e?.message || "Investment failed");
    } finally {
      setBusy(false);
    }
  };

  const handleClaimFunds = async () => {
    setError(null);

    try {
      setBusy(true);
      await claimFunds(pool.id);
      onInvestSuccess?.(); 
    } catch (e: any) {
      setError(e?.reason || e?.message || "Claim failed");
    } finally {
      setBusy(false);
    }
  };

  const handleClaimRefund = async () => {
    setError(null);

    try {
      setBusy(true);
      await claimRefund(pool.id);
      onInvestSuccess?.(); 
    } catch (e: any) {
      setError(e?.reason || e?.message || "Refund claim failed");
    } finally {
      setBusy(false);
    }
  };

  const getStatusColor = () => {
    switch (pool.status) {
      case "Active":
        return "primary";
      case "GoalMet":
        return "success";
      case "Expired":
      case "Expired-Refund":
        return "error";
      default:
        return "default";
    }
  };

  const getStatusLabel = () => {
    switch (pool.status) {
      case "Active":
        return "Active";
      case "GoalMet":
        return "Goal Met";
      case "Expired":
        return "Expired";
      case "Expired-Refund":
        return "Refund Available";
      default:
        return pool.status;
    }
  };

  const isCreator = userAddress === pool.creator.toLowerCase();
  
  const isInvestor = userInvestment > 0;

  const showClaimFunds = isCreator && pool.status === "GoalMet" && !pool.isClosed;
  
  const showClaimRefund = isInvestor && pool.status === "Expired-Refund";

  return (
    <Card
      sx={{
        borderRadius: 3,
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        transition: "all 0.3s ease",
        "&:hover": {
          boxShadow: "0 8px 30px rgba(102, 126, 234, 0.2)",
          transform: "translateY(-4px)",
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.25rem" }}>
            Pool #{pool.id}
          </Typography>
          <Chip
            label={getStatusLabel()}
            color={getStatusColor()}
            size="small"
            sx={{ fontWeight: 600 }}
          />
        </Box>

        <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 2 }}>
          Creator: {pool.creator.slice(0, 6)}...{pool.creator.slice(-4)}
          {isCreator && <Chip label="You" size="small" sx={{ ml: 1, height: 20 }} color="primary" />}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary" }}>
            🎯 Target: {pool.targetEth} ETH
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary" }}>
            {pool.progressPct}%
          </Typography>
        </Box>

        <LinearProgress
          variant="determinate"
          value={pool.progressPct}
          sx={{
            height: 8,
            borderRadius: 4,
            mb: 2,
            backgroundColor: "rgba(102, 126, 234, 0.1)",
            "& .MuiLinearProgress-bar": {
              borderRadius: 4,
              backgroundImage: "linear-gradient(90deg, #667EEA 0%, #764BA2 100%)",
            },
          }}
        />

        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
          {pool.totalInvestedEth} ETH raised
        </Typography>

        <Stack direction="row" spacing={3} sx={{ mb: 2.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <PeopleIcon sx={{ fontSize: 18, color: "text.secondary" }} />
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {pool.investorCount} investors
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <AccessTimeIcon sx={{ fontSize: 18, color: "text.secondary" }} />
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {pool.timeLeft}
            </Typography>
          </Box>
        </Stack>

        {isInvestor && (
          <Box sx={{ mb: 2, p: 1.5, bgcolor: "rgba(102, 126, 234, 0.1)", borderRadius: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Your Investment: {userInvestment.toFixed(4)} ETH
            </Typography>
          </Box>
        )}

          {pool.status === "Active" && !isCreator && !hideInvestButton && ( // ✅ Added !hideInvestButton
          <>
            <TextField
              placeholder="Amount in ETH"
              fullWidth
              size="small"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={busy}
              sx={{ mb: 1.5 }}
            />

            {error && (
              <Typography variant="caption" color="error" sx={{ display: "block", mb: 1 }}>
                {error}
              </Typography>
            )}

            <Button
              onClick={handleInvest}
              disabled={busy}
              fullWidth
              sx={{
                py: 1.2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                color: "white",
                backgroundImage: "linear-gradient(90deg, #667EEA 0%, #764BA2 100%)",
                "&:hover": {
                  backgroundImage: "linear-gradient(90deg, #5A6DD8 0%, #6A4190 100%)",
                },
              }}
            >
              {busy ? "Investing..." : "Invest"}
            </Button>
          </>
        )}

        {/* {pool.status === "Active" && !isCreator && (
          <>
            <TextField
              placeholder="Amount in ETH"
              fullWidth
              size="small"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={busy}
              sx={{ mb: 1.5 }}
            />

            {error && (
              <Typography variant="caption" color="error" sx={{ display: "block", mb: 1 }}>
                {error}
              </Typography>
            )}

            <Button
              onClick={handleInvest}
              disabled={busy}
              fullWidth
              sx={{
                py: 1.2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                color: "white",
                backgroundImage: "linear-gradient(90deg, #667EEA 0%, #764BA2 100%)",
                "&:hover": {
                  backgroundImage: "linear-gradient(90deg, #5A6DD8 0%, #6A4190 100%)",
                },
              }}
            >
              {busy ? "Investing..." : "Invest"}
            </Button>
          </>
        )} */}

        {showClaimFunds && (
          <>
            {error && (
              <Typography variant="caption" color="error" sx={{ display: "block", mb: 1 }}>
                {error}
              </Typography>
            )}

            <Button
              onClick={handleClaimFunds}
              disabled={busy}
              fullWidth
              sx={{
                py: 1.2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                color: "white",
                backgroundColor: "#4caf50",
                "&:hover": {
                  backgroundColor: "#45a049",
                },
                "&:disabled": {
                  backgroundColor: "#cccccc",
                },
              }}
            >
              {busy ? "Claiming..." : `Claim ${pool.totalInvestedEth} ETH`}
            </Button>
          </>
        )}

        {showClaimRefund && (
          <>
            {error && (
              <Typography variant="caption" color="error" sx={{ display: "block", mb: 1 }}>
                {error}
              </Typography>
            )}

            <Button
              onClick={handleClaimRefund}
              disabled={busy}
              fullWidth
              sx={{
                py: 1.2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                color: "white",
                backgroundColor: "#ff6b35",
                "&:hover": {
                  backgroundColor: "#ff5722",
                },
                "&:disabled": {
                  backgroundColor: "#cccccc",
                },
              }}
            >
              {busy ? "Processing..." : `Claim Refund (${userInvestment.toFixed(4)} ETH)`}
            </Button>
          </>
        )}

        {isCreator && pool.status === "Active" && !hideInvestButton &&(
          <Box sx={{ p: 1.5, bgcolor: "rgba(29, 40, 92, 0.1)", borderRadius: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: "primary.main" }}>
              🎯 This is your pool. You can claim funds once the goal is met!
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}