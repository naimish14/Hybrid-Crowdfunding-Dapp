import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class ChainCursor {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  key!: string;  

  @Column()
  block!: string;  

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}