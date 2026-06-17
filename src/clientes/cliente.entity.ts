import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Pedido } from '../pedidos/pedido.entity';

@Entity({ name: 'Cliente' })
export class Cliente {
  @PrimaryGeneratedColumn({ name: 'id_cliente', type: 'bigint' })
  id!: string;

  @Column({ name: 'nome', type: 'varchar', length: 150 })
  nome!: string;

  @Column({ name: 'email', type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ name: 'documento', type: 'varchar', length: 20, nullable: true, unique: true })
  documento!: string | null;

  @Column({ name: 'telefone', type: 'varchar', length: 20, nullable: true })
  telefone!: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'NOW()' })
  createdAt!: Date;

  @OneToMany(() => Pedido, (pedido) => pedido.cliente)
  pedidos?: Pedido[];
}