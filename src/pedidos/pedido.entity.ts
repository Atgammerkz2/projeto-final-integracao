import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Cliente } from '../clientes/cliente.entity';
import { ItemPedido } from './item-pedido.entity';

@Entity({ name: 'Pedido' })
export class Pedido {
  @PrimaryGeneratedColumn({ name: 'id_pedido', type: 'bigint' })
  id!: string;

  @Column({ name: 'id_cliente', type: 'bigint' })
  idCliente!: string;

  @Column({ name: 'data_pedido', type: 'timestamptz', default: () => 'NOW()' })
  dataPedido!: Date;

  @Column({ name: 'status', type: 'varchar', length: 30, default: 'ABERTO' })
  status!: string;

  @Column({ name: 'observacao', type: 'text', nullable: true })
  observacao!: string | null;

  @Column({ name: 'valor', type: 'numeric', precision: 12, scale: 2, nullable: true })
  valor!: number | null;

  @ManyToOne(() => Cliente, (cliente) => cliente.pedidos, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_cliente' })
  cliente?: Cliente;

  @OneToMany(() => ItemPedido, (itemPedido) => itemPedido.pedido)
  itens?: ItemPedido[];
}