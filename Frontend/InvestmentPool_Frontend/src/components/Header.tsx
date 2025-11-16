import { AppBar, Toolbar, Button, Typography, Box, CircularProgress } from "@mui/material";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import AddIcon from "@mui/icons-material/Add";
import LinkIcon from "@mui/icons-material/Link";
import LogoutIcon from "@mui/icons-material/Logout";
import useMetamask from "../hooks/useMetamask";
import { useState } from "react";
import CreatePoolDialog from "./CreatePoolDialog";
import { linkWallet } from "../api/authApi";
import { useAuth } from "../contexts/AuthContext"; 

export default function Header() {
  const { address, connect, disconnect, shorten, isConnecting, error, hasProvider } = useMetamask();
  const [openCreate, setOpenCreate] = useState(false);
  const [linking, setLinking] = useState(false);
  
  const { isAuthenticated, accessToken, signOut, refreshUser } = useAuth();

  const handleWalletClick = () => {
    if (address) {
      disconnect();
    } else {
      connect();
    }
  };

  const handleCreatePool = () => setOpenCreate(true);

  const handleLinkWallet = async () => {
    if (!address || !accessToken) {
      alert("Please ensure you're logged in and wallet is connected");
      return;
    }
    
    try {
      setLinking(true);
      const result = await linkWallet(accessToken, address);
      alert(result.message || "Wallet linked successfully!"); 
      console.log("Wallet linked:", result);
      
      await refreshUser();
    } catch (err: any) {
      console.error("Failed to link wallet:", err);
      alert(err?.response?.data?.error || "Failed to link wallet");
    } finally {
      setLinking(false);
    }
  };

  const handleSignOut = async () => {
    if (window.confirm("Are you sure you want to sign out?")) {
      await signOut();
    }
  };

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        color="transparent"
        className="backdrop-blur-md bg-white/70 border-b border-slate-200/80"
        sx={{ borderBottom: "1px solid rgba(226, 232, 240, 0.8)" }}
      >
        <Toolbar 
          sx={{ 
            px: { xs: 2, sm: 3 },
            minHeight: { xs: 64, sm: 70 },
            justifyContent: "space-between",
            width: "100%",
          }}
          disableGutters
        >
          <Box className="flex items-center gap-2.5">
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: 1.5,
                display: "grid",
                placeItems: "center",
                color: "white",
                backgroundImage: "linear-gradient(135deg, #667EEA 0%, #764BA2 100%)",
              }}
            >
              <TrendingUpRoundedIcon sx={{ fontSize: 24 }} />
            </Box>

            <Typography 
              variant="h6"
              sx={{
                fontWeight: 700,
                fontSize: "1.35rem",
                letterSpacing: "-0.02em",
                background: "linear-gradient(135deg, #667EEA 0%, #764BA2 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Investment Pool
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            {error && (
              <Typography 
                variant="caption" 
                sx={{ 
                  color: "error.main",
                  maxWidth: 200,
                  fontSize: "0.75rem"
                }}
              >
                {error}
              </Typography>
            )}

            {address && (
              <Box
                sx={{
                  px: 2.5,
                  py: 1,
                  borderRadius: 2,
                  backgroundColor: "rgba(102, 126, 234, 0.08)",
                  border: "1px solid rgba(102, 126, 234, 0.2)",
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    fontFamily: "monospace",
                    color: "#667EEA",
                  }}
                >
                  {shorten(address)}
                </Typography>
              </Box>
            )}

            {isAuthenticated && address && (
              <Button
                onClick={handleLinkWallet}
                disabled={linking}
                size="large"
                sx={{
                  px: 3,
                  py: 1.25,
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  color: "white",
                  backgroundColor: "#F59E0B",
                  "&:hover": { backgroundColor: "#D97706" },
                  "&:disabled": {
                    backgroundColor: "#FCD34D",
                    color: "white",
                  },
                }}
                startIcon={linking ? <CircularProgress size={16} sx={{ color: "white" }} /> : <LinkIcon />}
              >
                {linking ? "Linking..." : "Link Wallet"}
              </Button>
            )}

            {/* isAuthenticated && user?.wallets?.some(w => w.address === address) */}
            {address &&  (
              <Button
                onClick={handleCreatePool}
                size="large"
                sx={{
                  px: 3,
                  py: 1.25,
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  color: "white",
                  backgroundColor: "#10B981",
                  "&:hover": { backgroundColor: "#059669" },
                }}
                startIcon={<AddIcon />}
              >
                Create Pool
              </Button>
            )}

            {isAuthenticated && (
              <Button
                onClick={handleSignOut}
                size="large"
                sx={{
                  px: 3,
                  py: 1.25,
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  color: "white",
                  backgroundColor: "#EF4444",
                  "&:hover": { backgroundColor: "#DC2626" },
                }}
                startIcon={<LogoutIcon />}
              >
                Sign Out
              </Button>
            )}
          
            <Button
              onClick={handleWalletClick}
              disabled={isConnecting || !hasProvider}
              size="large"
              sx={{
                px: 3.5,
                py: 1.5,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "1rem",
                color: "white",
                backgroundImage: "linear-gradient(90deg, #667EEA 0%, #764BA2 100%)",
                boxShadow: "none",
                "&:hover": {
                  backgroundImage: "linear-gradient(90deg, #5A6DD8 0%, #6A4190 100%)",
                  boxShadow: "none",
                },
                "&:disabled": {
                  backgroundImage: "linear-gradient(90deg, #9CA3AF 0%, #9CA3AF 100%)",
                  color: "white",
                },
              }}
              startIcon={
                isConnecting ? (
                  <CircularProgress size={20} sx={{ color: "white" }} />
                ) : (
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v1.25H14a3.75 3.75 0 1 0 0 7.5h6V16.5A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-9Z"
                        fill="white"
                      />
                      <rect x="14" y="10.5" width="6" height="3" rx="1.2" fill="white" />
                    </svg>
                  </Box>
                )
              }
            >
              {isConnecting 
                ? "Connecting..." 
                : address 
                ? "Disconnect"
                : !hasProvider
                ? "Install MetaMask"
                : "Connect Wallet"
              }
            </Button>
          </Box>
        </Toolbar>
      </AppBar>
      <CreatePoolDialog open={openCreate} onClose={() => setOpenCreate(false)} />
    </>
  );
}