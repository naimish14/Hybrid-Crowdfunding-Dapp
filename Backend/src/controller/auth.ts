import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entities/Users";
import { Wallet } from "../entities/Wallet";
import * as crud from "../utils/crud";

const userRepo = AppDataSource.getRepository(User);
const walletRepo = AppDataSource.getRepository(Wallet);

export const getMe = async (req: Request, res: Response) => {
  try {
    const cognitoSub = req.user?.sub;
    const email = req.user?.email || "";

    if (!cognitoSub) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    let user = await userRepo.findOne({
      where: { cognitoId: cognitoSub },
      relations: { wallets: true },
    });

    if (!user) {
      user = await crud.create(userRepo, {
        cognitoId: cognitoSub,
        email: email,
        isAdmin: false,
      });
      console.log(`[auth] Created new user: ${email}`);
    }

    res.json({
      id: user.id,
      cognitoId: user.cognitoId,
      email: user.email,
      isAdmin: user.isAdmin,
      wallets: user.wallets || [],
      createdAt: user.createdAt,
    });
  } catch (err) {
    console.error("[auth] Error getting user:", err);
    res.status(500).json({ error: "Failed to get user info" });
  }
};


export const linkWallet = async (req: Request, res: Response) => {
  try {
    const { walletAddress, nickname } = req.body;
    const cognitoSub = req.user?.sub;

    if (!cognitoSub) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!walletAddress || !walletAddress.startsWith("0x")) {
      return res.status(400).json({ error: "Invalid wallet address" });
    }

    const user = await userRepo.findOne({
      where: { cognitoId: cognitoSub },
      relations: { wallets: true },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const normalizedAddress = walletAddress.toLowerCase();

    let wallet = await walletRepo.findOne({
      where: { address: normalizedAddress },
      relations: { user: true },
    });

    if (wallet && wallet.user && wallet.user.id !== user.id) {
      return res.status(400).json({
        error: "This wallet is already claimed by another user",
      });
    }

    if (!wallet) {
      wallet = await crud.create(walletRepo, {
        address: normalizedAddress,
        user: user,
        nickname: nickname,
        isPrimary: user.wallets.length === 0,
      });
    } else {
      wallet.user = user;
      wallet.nickname = nickname;
      if (user.wallets.length === 0) {
        wallet.isPrimary = true;
      }
      await walletRepo.save(wallet);
    }

    res.json({
      success: true,
      message: "Wallet linked successfully",
      wallet: {
        id: wallet.id,
        address: wallet.address,
        nickname: wallet.nickname,
        isPrimary: wallet.isPrimary,
      },
    });
  } catch (err) {
    console.error("[auth] Error linking wallet:", err);
    res.status(500).json({ error: "Failed to link wallet" });
  }
};

export const getMyWallets = async (req: Request, res: Response) => {
  try {
    const cognitoSub = req.user?.sub;

    if (!cognitoSub) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await userRepo.findOne({
      where: { cognitoId: cognitoSub },
      relations: { wallets: true },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user.wallets || []);
  } catch (err) {
    console.error("[auth] Error getting wallets:", err);
    res.status(500).json({ error: "Failed to get wallets" });
  }
};


export const unclaimWallet = async (req: Request, res: Response) => {
  try {
    const walletId = parseInt(req.params.walletId);
    const cognitoSub = req.user?.sub;

    if (!cognitoSub) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await userRepo.findOne({
      where: { cognitoId: cognitoSub },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const wallet = await walletRepo.findOne({
      where: { id: walletId },
      relations: { user: true },
    });

    if (!wallet || !wallet.user || wallet.user.id !== user.id) {
      return res.status(404).json({
        error: "Wallet not found or not owned by user",
      });
    }

    wallet.user = null;
    wallet.isPrimary = false;
    wallet.nickname = "";
    await walletRepo.save(wallet);

    res.json({ success: true, message: "Wallet unclaimed successfully" });
  } catch (err) {
    console.error("[auth] Error unclaiming wallet:", err);
    res.status(500).json({ error: "Failed to unclaim wallet" });
  }
};

export const setPrimaryWallet = async (req: Request, res: Response) => {
  try {
    const walletId = parseInt(req.params.walletId);
    const cognitoSub = req.user?.sub;

    if (!cognitoSub) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await userRepo.findOne({
      where: { cognitoId: cognitoSub },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const wallet = await walletRepo.findOne({
      where: { id: walletId },
      relations: { user: true },
    });

    if (!wallet || !wallet.user || wallet.user.id !== user.id) {
      return res.status(404).json({
        error: "Wallet not found or not owned by user",
      });
    }

    await walletRepo
      .createQueryBuilder()
      .update()
      .set({ isPrimary: false })
      .where("userId = :userId", { userId: user.id })
      .execute();

    wallet.isPrimary = true;
    await walletRepo.save(wallet);

    res.json({ success: true, message: "Primary wallet updated" });
  } catch (err) {
    console.error("[auth] Error setting primary wallet:", err);
    res.status(500).json({ error: "Failed to set primary wallet" });
  }
};