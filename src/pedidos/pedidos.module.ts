import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientesModule } from '../clientes/clientes.module';
import { RabbitMQModule } from '../rabbitmq/rabbitmq.module';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';
import { PedidosResolver } from './graphql/pedidos.resolver';
import { ExportacaoPedidosController } from './exportacao/exportacao-pedidos.controller';
import { ExportacaoPedidosService } from './exportacao/exportacao-pedidos.service';
import { MessageTranslatorService } from './exportacao/message-translator.service';
import { Pedido } from './pedido.entity';
import { ItemPedido } from './item-pedido.entity';
import { Cliente } from '../clientes/cliente.entity';
import { Produto } from '../produtos/produto.entity';

@Module({
  imports: [
    ClientesModule,
    RabbitMQModule,
    TypeOrmModule.forFeature([Pedido, ItemPedido, Cliente, Produto]),
  ],
  controllers: [PedidosController, ExportacaoPedidosController],
  providers: [
    PedidosService,
    PedidosResolver,
    ExportacaoPedidosService,
    MessageTranslatorService,
  ],
  exports: [PedidosService],
})
export class PedidosModule {}
