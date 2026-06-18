import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqplib from 'amqplib';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { RabbitMQService } from '../rabbitmq.service';
import { PedidoCriadoPayload, ItemPedidoPayload } from '../pedido-criado.payload';
import { Produto } from '../../produtos/produto.entity';
import { Pedido } from '../../pedidos/pedido.entity';
import { QUEUES } from '../queue-names';
import { FaturamentoConsumer } from './faturamento.consumer';
import { NotificacoesConsumer } from './notificacoes.consumer';

const DELAY_MS = 5_000;

const PREFETCH = 1; // Operações de estoque são críticas – processa uma por vez

/**
 * Consumer – Controle de Estoque
 *
 * Dá baixa no estoque de cada produto dos itens do pedido dentro de uma
 * transação atômica. Se algum produto não tiver estoque suficiente, a
 * transação é revertida e a mensagem é reenfileirada.
 *
 * Quando o payload não inclui `itens`, apenas registra o evento com aviso
 * (compatibilidade retroativa com pedidos criados sem itens no payload).
 */
@Injectable()
export class EstoqueConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EstoqueConsumer.name);
  private channel: amqplib.Channel | null = null;

  constructor(
    private readonly rabbitMQService: RabbitMQService,
    @InjectRepository(Produto)
    private readonly produtosRepository: Repository<Produto>,
    @InjectRepository(Pedido)
    private readonly pedidosRepository: Repository<Pedido>,
    private readonly dataSource: DataSource,
    private readonly faturamentoConsumer: FaturamentoConsumer,
    private readonly notificacoesConsumer: NotificacoesConsumer,
  ) {}

  async onModuleInit(): Promise<void> {
    this.channel = await this.rabbitMQService.createChannel();

    // PREFETCH=1: garante que o mesmo produto não seja decrementado duas vezes em paralelo
    await this.channel.prefetch(PREFETCH);

    for (const queue of [QUEUES.PEDIDOS_PRIORITARIA, QUEUES.PEDIDOS_NORMAL]) {
      await this.channel.assertQueue(queue, { durable: true });
      await this.channel.consume(queue, (msg) => this.handleMessage(msg, queue));
      this.logger.log(`[Estoque] Aguardando mensagens na fila "${queue}"...`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
    } catch {
      // ignora erros no shutdown
    }
  }

  private async handleMessage(msg: amqplib.ConsumeMessage | null, queue: string): Promise<void> {
    if (!msg) return;

    const tag = queue === QUEUES.PEDIDOS_PRIORITARIA ? '[PRIORITÁRIA]' : '[NORMAL]';
    let payload: PedidoCriadoPayload;

    try {
      payload = JSON.parse(msg.content.toString()) as PedidoCriadoPayload;
    } catch {
      this.logger.error(`[Estoque]${tag} Mensagem inválida – descartando (nack sem requeue)`);
      this.channel!.nack(msg, false, false);
      return;
    }

    try {
      this.logger.log(
        `[Estoque]${tag} ⏸  Aguardando ${DELAY_MS / 1000}s antes de processar Pedido #${payload.pedidoId}…`,
      );
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS));

      await this.baixarEstoque(payload, tag);

      this.logger.log(`[Pipeline]${tag} ▶ Etapa 2 – Faturamento`);
      await this.faturamentoConsumer.processar(payload, tag);

      this.logger.log(`[Pipeline]${tag} ▶ Etapa 3 – Notificações`);
      await this.notificacoesConsumer.processar(payload, tag);

      await this.marcarPedidoFinalizado(payload.pedidoId, tag);
      this.channel!.ack(msg);
    } catch (error) {
      this.logger.error(`[Estoque]${tag} Falha ao processar mensagem – reenfileirando`, error);
      this.channel!.nack(msg, false, true);
    }
  }

  private async baixarEstoque(payload: PedidoCriadoPayload, tag: string): Promise<void> {
    if (!payload.itens || payload.itens.length === 0) {
      this.logger.warn(
        `[Estoque]${tag} ⚠️  Pedido #${payload.pedidoId} não possui itens no payload – ` +
          `nenhuma baixa de estoque realizada.`,
      );
      return;
    }

    this.logger.log(
      `[Estoque]${tag} ⏳ Processando baixa de estoque para Pedido #${payload.pedidoId} ` +
        `(${payload.itens.length} item(s))`,
    );

    await this.dataSource.transaction(async (manager) => {
      for (const item of payload.itens as ItemPedidoPayload[]) {
        const produto = await manager.findOne(Produto, {
          where: { id: item.produtoId },
          // Lock pessimista: evita race condition entre consumers concorrentes
          lock: { mode: 'pessimistic_write' },
        });

        if (!produto) {
          throw new Error(
            `[Estoque] Produto #${item.produtoId} não encontrado – abortando transação`,
          );
        }

        if (produto.estoque < item.quantidade) {
          throw new Error(
            `[Estoque] Estoque insuficiente para Produto #${item.produtoId} ` +
              `(disponível: ${produto.estoque}, solicitado: ${item.quantidade}) – abortando transação`,
          );
        }

        const estoqueAnterior = produto.estoque;
        produto.estoque -= item.quantidade;

        await manager.save(Produto, produto);

        this.logger.log(
          `[Estoque] 📦 Produto #${produto.id} "${produto.nome}"\n` +
            `   Qtd baixada : ${item.quantidade}\n` +
            `   Estoque ant : ${estoqueAnterior}\n` +
            `   Estoque novo: ${produto.estoque}`,
        );
      }
    });

    this.logger.log(
      `[Estoque]${tag} ✅ Baixa de estoque concluída para Pedido #${payload.pedidoId}`,
    );
  }

  private async marcarPedidoFinalizado(pedidoId: string, tag: string): Promise<void> {
    const resultado = await this.pedidosRepository.update(
      { id: pedidoId },
      { status: 'FINALIZADO' },
    );

    if (resultado.affected && resultado.affected > 0) {
      this.logger.log(`[Estoque]${tag} 🏁 Pedido #${pedidoId} marcado como FINALIZADO`);
    } else {
      this.logger.warn(`[Estoque]${tag} ⚠️  Pedido #${pedidoId} não encontrado ao tentar marcar como FINALIZADO`);
    }
  }
}
