import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Dados do cliente' })
export class ClienteType {
  @Field(() => ID, { description: 'Identificador único do cliente' })
  id!: string;

  @Field({ description: 'Nome completo do cliente' })
  nome!: string;

  @Field({ description: 'E-mail do cliente' })
  email!: string;

  @Field(() => String, { nullable: true, description: 'Documento (CPF/CNPJ) do cliente' })
  documento!: string | null;

  @Field(() => String, { nullable: true, description: 'Telefone de contato' })
  telefone!: string | null;
}
