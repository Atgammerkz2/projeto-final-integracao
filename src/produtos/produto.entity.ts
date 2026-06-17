import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ItemPedido } from '../pedidos/item-pedido.entity';

@Entity({ name: 'Produto' })
export class Produto {
  @PrimaryGeneratedColumn({ name: 'id_produto', type: 'bigint' })
  id!: string;

  @Column({ name: 'nome', type: 'varchar', length: 150 })
  nome!: string;

  @Column({ name: 'descricao', type: 'text', nullable: true })
  descricao!: string | null;

  @Column({ name: 'preco', type: 'numeric', precision: 12, scale: 2 })
  preco!: string;

  @Column({ name: 'estoque', type: 'int', default: 0 })
  estoque!: number;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'NOW()' })
  createdAt!: Date;

  @OneToMany(() => ItemPedido, (itemPedido) => itemPedido.produto)
  itensPedido?: ItemPedido[];
}