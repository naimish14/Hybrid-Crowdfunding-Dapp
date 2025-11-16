import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";
import { fetchAuthSession, getCurrentUser, signOut as amplifySignOut } from "aws-amplify/auth";
import { getMe } from "../api/authApi";

interface User {
  id: number;
  cognitoId: string;
  email: string | null;
  isAdmin: boolean;
  wallets: any[];
  createdAt: Date;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  user: User | null;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const refreshUser = async () => {
    try {
      console.log("🔄 Refreshing user session...");
      const session = await fetchAuthSession();
      const token = session.tokens?.accessToken?.toString();

      if (!token) {
        console.log("❌ No access token found");
        setIsAuthenticated(false);
        setAccessToken(null);
        setUser(null);
        localStorage.removeItem('accessToken'); 
        return;
      }

      console.log("✅ Access token found, storing in localStorage...");
      setAccessToken(token);
      localStorage.setItem('accessToken', token); 

      console.log("📡 Fetching user data from backend...");
      const userData = await getMe(token);
      console.log("✅ User data fetched:", userData);
      
      setUser(userData);
      setIsAuthenticated(true);
    } catch (error) {
      console.error("❌ Failed to refresh user:", error);
      setIsAuthenticated(false);
      setAccessToken(null);
      setUser(null);
      localStorage.removeItem('accessToken'); 
    }
  };

  const signOut = async () => {
    try {
      console.log("🔵 Signing out...");
      await amplifySignOut();
      setIsAuthenticated(false);
      setAccessToken(null);
      setUser(null);
      localStorage.removeItem('accessToken'); 
      console.log("✅ Signed out successfully");
    } catch (error) {
      console.error("❌ Sign out error:", error);
      localStorage.removeItem('accessToken');
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        console.log("🔵 Initializing auth...");
        await getCurrentUser(); 
        await refreshUser();
      } catch (error) {
        console.log("⚠️ No user signed in");
        setIsAuthenticated(false);
        localStorage.removeItem('accessToken'); 
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        accessToken,
        user,
        refreshUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}