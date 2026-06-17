import { Field, Float, ID, InputType } from '@nestjs/graphql';

@InputType({ description: 'Dados para criação de um novo pedido' })
export class CriarPedidoInput {
  @Field(() => ID, { description: 'ID do cliente que está fazendo o pedido' })
  idCliente!: string;

  @Field(() => String, { nullable: true, description: 'Status inicial do pedido (padrão: ABERTO)' })
  status?: string;

  @Field(() => String, { nullable: true, description: 'Observação adicional sobre o pedido' })
  observacao?: string;

  @Field(() => Float, { nullable: true, description: 'Valor total do pedido para roteamento via CBR' })
  valor?: number;

  @Field(() => Boolean, { nullable: true, description: 'Se true, roteia para a fila prioritária independente do valor' })
  urgente?: boolean;
}
