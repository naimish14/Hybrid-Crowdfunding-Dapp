import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entities/Users";
import { Pool } from "../entities/Pool";
import * as crud from "../utils/crud";

const userRepo = AppDataSource.getRepository(User);
const poolRepo = AppDataSource.getRepository(Pool);


export const registerUser = async (req:Request, res:Response) => {
    try{
        const {cognitoId , email} = req.body;

        const existing = await userRepo.findOneBy({cognitoId});
        if(existing){
            return res.status(200).json({message:"User already exists"});
        }
        const user  = await crud.create(userRepo, {
            cognitoId,
            email,
            isAdmin:false,
        });
        return res.status(201).json(user);
    }catch(err){
        console.log(err);
        return res.status(500).json({error: "Failed to register user"});
    }
};



export const getUser = async (req:Request, res:Response) => {
    try{
        const {id} = req.params;
        const user = await crud.findById(userRepo, parseInt(id));
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    }
    catch (err) {
        res.status(500).json({ error: "Failed to fetch user" });
      }
};


export const checkCanCreatePool  = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = await crud.findById(userRepo, parseInt(id));
        if (!user) return res.status(404).json({ error: "User not found" });

        const activePool = await poolRepo.findOne({
            where: {
              creator: { id: user.id },
              isClosed: false,
            },
          });
      
          res.json({ canCreate: !activePool });
    } catch (err) {
        res.status(500).json({ error: "Failed to check pool eligibility" });
      }
};



