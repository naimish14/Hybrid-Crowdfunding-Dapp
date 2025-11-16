// import Header from "./components/Header";
// import Tabs from "./components/TabsBar";

// export default function App() {
//   return (
//     <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
//       <Header />
//      <Tabs/>
      
//     </div>
//   );
// }



// import { useState } from "react";
// import Header from "./components/Header";
// import Tabs from "./components/TabsBar";
// import AuthPages from "./components/Auth"; // Adjust path if needed

// export default function App() {
//   const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

//   const handleLoginSuccess = () => {
//     setIsAuthenticated(true);
//     console.log("User is now authenticated!");
//   };

//   // Show Auth pages if not authenticated
//   if (!isAuthenticated) {
//     return <AuthPages onLoginSuccess={handleLoginSuccess} />;
//   }

//   // Show main app if authenticated
//   return (
//     <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
//       <Header />
//       <Tabs />
//     </div>
//   );
// }









import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Header from "./components/Header";
import Tabs from "./components/TabsBar";
import AuthPages from "./components/Auth";
import { CircularProgress, Box } from "@mui/material";

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();

  const handleLoginSuccess = () => {
    console.log("User is now authenticated!");
    // No need to manually set state - AuthContext handles it
  };

  // Show loading spinner while checking auth state
  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        }}
      >
        <CircularProgress size={60} sx={{ color: "white" }} />
      </Box>
    );
  }

  // Show Auth pages if not authenticated
  if (!isAuthenticated) {
    return <AuthPages onLoginSuccess={handleLoginSuccess} />;
  }

  // Show main app if authenticated
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <Header />
      <Tabs />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}