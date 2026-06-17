import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Produto } from '../produtos/produto.entity';
import { Pedido } from './pedido.entity';

@Entity({ name: 'ItemPedido' })
export class ItemPedido {
  @PrimaryGeneratedColumn({ name: 'id_item_pedido', type: 'bigint' })
  id!: string;

  @Column({ name: 'id_pedido', type: 'bigint' })
  idPedido!: string;

  @Column({ name: 'id_produto', type: 'bigint' })
  idProduto!: string;

  @Column({ name: 'quantidade', type: 'int' })
  quantidade!: number;

  @Column({ name: 'preco_unitario', type: 'numeric', precision: 12, scale: 2 })
  precoUnitario!: string;

  @ManyToOne(() => Pedido, (pedido) => pedido.itens, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_pedido' })
  pedido?: Pedido;

  @ManyToOne(() => Produto, (produto) => produto.itensPedido, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_produto' })
  produto?: Produto;
}