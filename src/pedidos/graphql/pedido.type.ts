import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { ClienteType } from '../../clientes/graphql/cliente.type';
import { ItemPedidoType } from './item-pedido.type';

@ObjectType({ description: 'Pedido realizado por um cliente' })
export class PedidoType {
  @Field(() => ID, { description: 'Identificador único do pedido' })
  id!: string;

  @Field(() => String, { description: 'Status atual do pedido' })
  status!: string;

  @Field(() => Date, { description: 'Data e hora de criação do pedido' })
  dataPedido!: Date;

  @Field(() => String, { nullable: true, description: 'Observação adicional' })
  observacao!: string | null;

  @Field(() => ClienteType, { description: 'Cliente que realizou o pedido' })
  cliente!: ClienteType;

  @Field(() => [ItemPedidoType], { description: 'Itens que compõem o pedido' })
  itens!: ItemPedidoType[];

  @Field(() => Float, { description: 'Valor total do pedido (soma de quantidade × preço unitário)' })
  valorTotal!: number;
}
