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
export class Investment {

    @PrimaryGeneratedColumn()
    id!: number;

    @ManyToOne(() => Pool, (pool) => pool.investments)
    pool!: Pool;


    @ManyToOne(() => Wallet, (wallet) => wallet.investments)
    investorWallet!: Wallet;

    @ManyToOne(() => User, (user) => user.investments, { nullable: true })
    investor!: User | null;


    @Column({type: "varchar"})
    amount!: string;

    @Column({type: "varchar"})  
    investorAddress!: string;

    @CreateDateColumn()
    createdAt!: Date;

    @Column({type: "integer", nullable: true })
    logIndex!: number;

    @Column({type: "varchar", nullable: true })
    txHash!: string;
  
    @Column({type: "timestamp", nullable: true })  
    refundedAt?: Date;
}