import {
  getMe,
  linkWallet,
  getMyWallets,
  unclaimWallet,
  setPrimaryWallet,
} from "../controller/auth";

const auth = [
  {
    path: "/auth/me",
    method: "get",
    action: getMe,
    middleware: "authenticateCognito", // You'll need to add middleware support
  },
  {
    path: "/auth/link-wallet",
    method: "post",
    action: linkWallet,
    middleware: "authenticateCognito",
  },
  {
    path: "/auth/wallets",
    method: "get",
    action: getMyWallets,
    middleware: "authenticateCognito",
  },
  {
    path: "/auth/wallet/:walletId",
    method: "delete",
    action: unclaimWallet,
    middleware: "authenticateCognito",
  },
  {
    path: "/auth/wallet/:walletId/primary",
    method: "put",
    action: setPrimaryWallet,
    middleware: "authenticateCognito",
  },
];

export default auth;