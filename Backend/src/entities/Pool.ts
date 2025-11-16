import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne} from "typeorm";
import { User } from "./Users";
import { Investment } from "./Investment";
import { Refund } from "./Refund";
import { Wallet } from "./Wallet";




@Entity()
 export class Pool{

    @PrimaryGeneratedColumn()
    id!: number;

    @ManyToOne(() => User, (user) => user.pools, { nullable: true })
    creator!: User | null;

    @ManyToOne(() => Wallet, (wallet) => wallet.pools)
    creatorWallet!: Wallet;
    
    
    @Column({type: "varchar"})
    goal!: string;

    @Column({type: "timestamp"})
    deadline!: Date;

    @Column({type: "integer", unique: true })
    contractPoolId!: number;


    @Column({type: "boolean", default: false })
    isClosed!: boolean;


    @OneToMany(() => Investment, (investment) => investment.pool)
    investments!: Investment[];


    @OneToMany(() => Refund, (refund) => refund.pool)
    refunds!: Refund[];


    @CreateDateColumn()
    createdAt!: Date;
  
    @UpdateDateColumn()
    updatedAt!: Date;

    


    
}