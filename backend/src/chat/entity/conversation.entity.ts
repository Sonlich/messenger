import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Column,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/user.entity.js';
import { Message } from './message.entity.js';

@Entity('conversations')
@Index(['userAId', 'userBId'], { unique: true })
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_a_id', type: 'uuid' })
  userAId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_a_id' })
  userA: Relation<User>;

  @Column({ name: 'user_b_id', type: 'uuid' })
  userBId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_b_id' })
  userB: Relation<User>;

  @Column({ name: 'user_a_last_read_at', type: 'timestamptz', nullable: true })
  userALastReadAt: Date | null;

  @Column({ name: 'user_b_last_read_at', type: 'timestamptz', nullable: true })
  userBLastReadAt: Date | null;

  @OneToMany(() => Message, (m) => m.conversation)
  messages: Relation<Message[]>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
