import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
} from "typeorm";
import { User } from "./Users";
import { Pool } from "./Pool";
import { Investment } from "./Investment";
import { Refund } from "./Refund";

@Entity()
export class Wallet {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  @Index()
  address!: string; 

  @ManyToOne(() => User, (user) => user.wallets, { nullable: true })
  user!: User | null; 

  @Column({ nullable: true })
  nickname?: string;

  @Column({ default: false })
  isPrimary!: boolean;

  @OneToMany(() => Pool, (pool) => pool.creatorWallet)
  pools!: Pool[];

  @OneToMany(() => Investment, (investment) => investment.investorWallet)
  investments!: Investment[];

  @OneToMany(() => Refund, (refund) => refund.wallet)
  refunds!: Refund[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}