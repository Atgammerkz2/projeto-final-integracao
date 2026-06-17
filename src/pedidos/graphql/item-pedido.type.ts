import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { ProdutoType } from '../../produtos/graphql/produto.type';

@ObjectType({ description: 'Item individual de um pedido' })
export class ItemPedidoType {
  @Field(() => ID, { description: 'Identificador único do item' })
  id!: string;

  @Field(() => Int, { description: 'Quantidade do produto' })
  quantidade!: number;

  @Field(() => Float, { description: 'Preço unitário no momento da compra' })
  precoUnitario!: number;

  @Field(() => Float, { description: 'Subtotal do item (quantidade × preço unitário)' })
  subtotal!: number;

  @Field(() => ProdutoType, { description: 'Dados do produto' })
  produto!: ProdutoType;
}
