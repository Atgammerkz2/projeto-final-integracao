import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Produto do catálogo' })
export class ProdutoType {
  @Field(() => ID, { description: 'Identificador único do produto' })
  id!: string;

  @Field({ description: 'Nome do produto' })
  nome!: string;

  @Field(() => String, { nullable: true, description: 'Descrição do produto' })
  descricao!: string | null;

  @Field(() => Float, { description: 'Preço de venda atual' })
  preco!: number;

  @Field(() => Int, { description: 'Quantidade disponível em estoque' })
  estoque!: number;
}
