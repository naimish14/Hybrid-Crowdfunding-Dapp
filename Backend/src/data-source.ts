
import "reflect-metadata";
import { DataSource } from "typeorm";
import dotenv from "dotenv";
dotenv.config();

import { User } from "./entities/Users";
import { Pool } from "./entities/Pool";
import { Investment } from "./entities/Investment";
import { Refund } from "./entities/Refund";
import { ChainCursor } from "./entities/ChainCursor";
import { Wallet } from "./entities/Wallet";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  synchronize: false, 
  logging: false,
  entities: [User, Pool, Investment, Refund, ChainCursor, Wallet],
  migrations: ["src/migrations/*.ts"],
  migrationsTableName: "migrations",
});
