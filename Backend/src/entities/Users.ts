import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from "typeorm";

import { Pool } from "./Pool";
import { Investment } from "./Investment";
import { Refund } from "./Refund";
import { Wallet } from "./Wallet";

@Entity()
export class User{
    @PrimaryGeneratedColumn()
    id!: number;


    @Column({type: "varchar", unique: true, nullable: true }) 
    cognitoId!: string | null;

    @Column({type: "varchar", nullable: true })
    email!: string | null; 

    @Column({type: "boolean", default: false})
    isAdmin!: boolean;
    
    
    @OneToMany(() => Pool, (pool) => pool.creator)
    pools!: Pool[];


    @OneToMany(() => Investment, (investment) => investment.investor)
    investments!: Investment[];



    @OneToMany(() => Refund, (refund) => refund.user)
    refunds!: Refund[];


    @OneToMany(() => Wallet, (wallet) => wallet.user)
    wallets!: Wallet[];


    @CreateDateColumn()
    createdAt!: Date;
  
    @UpdateDateColumn()
    updatedAt!: Date;


}



