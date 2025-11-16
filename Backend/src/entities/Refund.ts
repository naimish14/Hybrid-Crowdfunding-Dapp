
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
  } from "typeorm";
  
  import { User } from "./Users";
  import { Pool } from "./Pool";
  import { Wallet } from "./Wallet";
  
  @Entity()
  export class Refund {
    @PrimaryGeneratedColumn()
    id!: number;
  
   @ManyToOne(() => User, (user) => user.refunds, { nullable: true })
    user!: User | null;
  
    @ManyToOne(() => Pool, (pool) => pool.refunds)
    pool!: Pool;
  
    @Column({type: "varchar"})
    amount!: string;
  
    @Column({type: "varchar", nullable: true })
    txHash!: string;

    @Column({type: "integer", nullable: true })
    logIndex!: number;
  
    @CreateDateColumn()
    refundedAt!: Date;

    @ManyToOne(() => Wallet, (wallet) => wallet.refunds)
    wallet!: Wallet;

   
  }
  