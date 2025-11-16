import { Request, Response } from "express";    
import { AppDataSource } from "../data-source";
import {Pool}  from "../entities/Pool";
import {User} from "../entities/Users";
import * as crud from "../utils/crud";
import { Like } from "typeorm";
import { In } from "typeorm";


const poolRepo = AppDataSource.getRepository(Pool);
const userRepo = AppDataSource.getRepository(User);

export const createPool = async (req: Request, res: Response) => {
    try{
      const {goal, deadline, creatorId, contractPoolId} = req.body;
      const creator = await crud.findById(userRepo, creatorId);
      if(!creator){
        return res.status(404).json({message: "Creator not found"});
      }

      const pool = await crud.create(poolRepo, {
        goal,
        deadline,
        creator,
        contractPoolId,
        isClosed:false,
      });
      return res.status(201).json(pool);

    }catch(err){
      console.log(err);
      return res.status(500).json({error: "Internal server error"});
    }
};



export const getAllPools = async (_req: Request, res: Response) => {
    try {
      const pools = await crud.findAll(poolRepo);
      res.json(pools);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch pools" });
    }
  };



  

//   export const getUserPools = async (req: Request, res: Response) => {
//   try {
//     const raw = String(req.params.id ?? "").trim();
//     if (!raw) return res.status(400).json({ error: "Missing id param" });

//     // Try exact full cognitoId first.
//     // If not found, try where DB cognitoId ends with the provided short id,
//     // i.e. DB value has ANY 8 chars + your short part.
//     const eightAny = "_".repeat(8); // eight single-char wildcards
//     const user =
//       (await userRepo.findOne({ where: { cognitoId: raw } })) ??
//       (await userRepo.findOne({ where: { cognitoId: Like(`${eightAny}${raw}`) } }));

//     if (!user) return res.status(404).json({ error: "User not found" });

//     const userPools = await poolRepo.find({
//       where: { creator: { id: user.id } },
//       relations: { creator: true }, // optional, if you need creator data
//       order: { id: "DESC" },        // optional
//     });

//     res.json(userPools);
//   } catch (err) {
//     console.error("Failed to get user pools:", err);
//     res.status(500).json({ error: "Failed to get user pools" });
//   }
// };



export const getUserPools = async (req: Request, res: Response) => {
  try {
    const raw = String(req.params.id ?? "").trim();
    if (!raw) return res.status(400).json({ error: "Missing id param" });

  
    const eightAny = "_".repeat(8); 
    const user =
      (await userRepo.findOne({ 
        where: { cognitoId: raw },
        relations: ['wallets'] // Load user's wallets
      })) ??
      (await userRepo.findOne({ 
        where: { cognitoId: Like(`${eightAny}${raw}`) },
        relations: ['wallets']
      }));

    if (!user) return res.status(404).json({ error: "User not found" });

    const walletIds = user.wallets.map(w => w.id);

    if (walletIds.length === 0) {
      return res.json([]); 
    }

    // Find pools created by any of the user's wallets
    const userPools = await poolRepo.find({
      where: { 
        creatorWallet: { 
          id: In(walletIds) // Use TypeORM's In operator
        } 
      },
      relations: { creatorWallet: true }, // Include wallet info
      order: { id: "DESC" },
    });

    res.json(userPools);
  } catch (err) {
    console.error("Failed to get user pools:", err);
    res.status(500).json({ error: "Failed to get user pools" });
  }
};

  export const closePool = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const pool = await crud.findById(poolRepo, parseInt(id));
      if (!pool) return res.status(404).json({ error: "Pool not found" });
  
      const updated = await crud.updateById(poolRepo, pool.id, { isClosed: true });
      res.json(updated); 
    } catch (err) {
      res.status(500).json({ error: "Failed to close pool" });
    }
  };


 

