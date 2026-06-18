import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Produto } from '../produtos/produto.entity';
import { Pedido } from '../pedidos/pedido.entity';
import { RabbitMQService } from './rabbitmq.service';
import { PedidoRouter } from './pedido.router';
import { FaturamentoConsumer } from './consumers/faturamento.consumer';
import { NotificacoesConsumer } from './consumers/notificacoes.consumer';
import { EstoqueConsumer } from './consumers/estoque.consumer';

@Module({
  imports: [TypeOrmModule.forFeature([Produto, Pedido])],
  providers: [
    RabbitMQService,
    PedidoRouter,
    FaturamentoConsumer,
    NotificacoesConsumer,
    EstoqueConsumer,
  ],
  exports: [RabbitMQService, PedidoRouter],
})
export class RabbitMQModule {}


