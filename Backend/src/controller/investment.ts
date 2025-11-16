import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Investment } from "../entities/Investment";
import { Pool } from "../entities/Pool";
import { User } from "../entities/Users";
import * as crud from "../utils/crud";
import { Like, In } from "typeorm";


const investmentRepo = AppDataSource.getRepository(Investment);
const poolRepo = AppDataSource.getRepository(Pool);
const userRepo = AppDataSource.getRepository(User);


export const investInPool = async (req: Request, res: Response) => {
    try{
        const {poolId, investorId, amount} = req.body;
        const pool = await crud.findById(poolRepo, poolId);
        if(!pool){
            return res.status(404).json({error: "Pool not found"});
        }

        const investor = await crud.findById(userRepo, investorId);
        if(!investor){
            return res.status(404).json({error: "Investor not found"});
        }

        const investment = await crud.create(investmentRepo, {
            pool,
            investor,
            amount,
          });

          
    res.status(201).json(investment);

    }catch(err){
        res.status(500).json({ error: err });
    }
};


// export const investmentsByPool = async(req:Request, res: Response) => {
//     try{
//         const{id} = req.params;
//         const pool = await crud.findById(poolRepo, parseInt(id));
//         if(!pool){
//             return res.status(404).json({error: "Pool not found"});
//         }

//         const investments = await investmentRepo.find({
//             where:{
//                 pool:{id: pool.id}
//             },
//             relations:["investor"]
//         });
//         res.json(investments);
//     }catch (err) {
//         res.status(500).json({ error: "Failed to fetch investments" });
//       }
// };




// export const getInvestments = async (req: Request, res: Response) => {
//   try {
//     const raw = String(req.params.id ?? "").trim();
//     if (!raw) return res.status(400).json({ error: "Missing id param" });

//     const isNumericId   = /^\d+$/.test(raw);
//     const isEthAddress  = /^0x[a-fA-F0-9]{40}$/.test(raw);

//     // // --- Case 1: /investment/:id (pool id) ---
//     // if (isNumericId) {
//     //   const poolId = parseInt(raw, 10);
//     //   const pool = await crud.findById(poolRepo, poolId);
//     //   if (!pool) return res.status(404).json({ error: "Pool not found" });

//     //   const investments = await investmentRepo.find({
//     //     where: { pool: { id: pool.id } },
//     //     relations: ["pool", "investor"],
//     //     order: { createdAt: "DESC" },
//     //   });

//     //   return res.json({
//     //     type: "byPoolId",
//     //     pool,
//     //     investments,
//     //   });
//     // }

//     // --- Case 2: /investment/:id (investor address) ---
//     if (isEthAddress) {
//       const addr = raw.toLowerCase();

//       // Case-insensitive address match + join Pool & User
//       const investments = await investmentRepo
//         .createQueryBuilder("inv")
//         .leftJoinAndSelect("inv.pool", "pool")
//         .leftJoinAndSelect("inv.investor", "investor")
//         .where("LOWER(inv.investorAddress) = :addr", { addr })
//         .orderBy("inv.createdAt", "DESC")
//         .getMany();

     
//       const pools = Array.from(
//         new Map(investments.map(i => [i.pool.id, i.pool])).values()
//       );

//       return res.json({
//         type: "byInvestor",
//         address: addr,
//         pools,         
//         investments,   
//       });
//     }

//     return res.status(400).json({
//       error: "Invalid id: must be a numeric pool id or a 0x… Ethereum address",
//     });
//   } catch (err) {
//     console.error("Failed to fetch investments:", err);
//     return res.status(500).json({ error: "Failed to fetch investments" });
//   }
// };



export const getInvestments = async (req: Request, res: Response) => {
  try {
    const raw = String(req.params.id ?? "").trim();
    if (!raw) return res.status(400).json({ error: "Missing id param" });

    const isEthAddress = /^0x[a-fA-F0-9]{40}$/.test(raw);

    if (!isEthAddress) {
      const eightAny = "_".repeat(8);
      const user =
        (await userRepo.findOne({ 
          where: { cognitoId: raw },
          relations: ['wallets']
        })) ??
        (await userRepo.findOne({ 
          where: { cognitoId: Like(`${eightAny}${raw}`) },
          relations: ['wallets']
        }));

      if (!user) return res.status(404).json({ error: "User not found" });

      const walletIds = user.wallets.map(w => w.id);

      if (walletIds.length === 0) {
        return res.json({
          type: "byUser",
          user: { id: user.id, cognitoId: user.cognitoId },
          wallets: [],
          pools: [],
          investments: [],
        });
      }

      const investments = await investmentRepo.find({
        where: { 
          investorWallet: { 
            id: In(walletIds) 
          } 
        },
        relations: ["pool", "investorWallet", "investor"],
        order: { createdAt: "DESC" },
      });

      const pools = Array.from(
        new Map(investments.map(i => [i.pool.id, i.pool])).values()
      );

      return res.json({
        type: "byUser",
        user: { id: user.id, cognitoId: user.cognitoId },
        wallets: user.wallets,
        pools,
        investments,
      });
    }

    if (isEthAddress) {
      const addr = raw.toLowerCase();

      const investments = await investmentRepo
        .createQueryBuilder("inv")
        .leftJoinAndSelect("inv.pool", "pool")
        .leftJoinAndSelect("inv.investorWallet", "wallet")
        .leftJoinAndSelect("inv.investor", "investor")
        .where("LOWER(inv.investorAddress) = :addr", { addr })
        .orderBy("inv.createdAt", "DESC")
        .getMany();

      const pools = Array.from(
        new Map(investments.map(i => [i.pool.id, i.pool])).values()
      );

      return res.json({
        type: "byWalletAddress",
        address: addr,
        pools,
        investments,
      });
    }

    return res.status(400).json({
      error: "Invalid id: must be a cognitoId or a 0x… Ethereum address",
    });
  } catch (err) {
    console.error("Failed to fetch investments:", err);
    return res.status(500).json({ error: "Failed to fetch investments" });
  }
};





export const investmentByUser = async (req:Request, res: Response) => {
    try{
    const{id}= req.params;
    const user = await crud.findById(userRepo, parseInt(id));
    if(!user){
        return res.status(404).json({error: "User not found"});
    }

    const investments = await investmentRepo.find({
        where: { investor: { id: user.id } },
        relations: ["pool"],
      });
        res.json(investments);
    }catch(err){
        res.status(500).json({ error: "Failed to fetch user investments" });
    }


};





