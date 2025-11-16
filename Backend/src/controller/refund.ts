import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Refund } from "../entities/Refund";
import { Pool } from "../entities/Pool";
import { User } from "../entities/Users";
import * as crud from "../utils/crud";

const refundRepo = AppDataSource.getRepository(Refund);
const userRepo = AppDataSource.getRepository(User);
const poolRepo = AppDataSource.getRepository(Pool);


export const createRefund = async (req: Request, res: Response) => {
  try {
    const { userId, poolId, amount, txHash } = req.body;

    const user = await crud.findById(userRepo, userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const pool = await crud.findById(poolRepo, poolId);
    if (!pool) return res.status(404).json({ error: "Pool not found" });

    const refund = await crud.create(refundRepo, {
      user,
      pool,
      amount,
      txHash,
    });

    res.status(201).json(refund);
  } catch (err) {
    res.status(500).json({ error: "Failed to create refund" });
  }
};


export const getUserRefunds = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await crud.findById(userRepo, parseInt(id));
    if (!user) return res.status(404).json({ error: "User not found" });

    const refunds = await refundRepo.find({
      where: { user: { id: user.id } },
      relations: ["pool"],
    });

    res.json(refunds);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user refunds" });
  }
};


export const getPoolRefunds = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const pool = await crud.findById(poolRepo, parseInt(id));
    if (!pool) return res.status(404).json({ error: "Pool not found" });

    const refunds = await refundRepo.find({
      where: { pool: { id: pool.id } },
      relations: ["user"],
    });

    res.json(refunds);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch pool refunds" });
  }
};
