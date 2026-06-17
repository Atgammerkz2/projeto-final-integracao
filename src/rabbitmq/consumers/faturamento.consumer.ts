import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqplib from 'amqplib';
import { RabbitMQService } from '../rabbitmq.service';
import { PedidoCriadoPayload } from '../pedido-criado.payload';
import { QUEUES } from '../queue-names';

const PREFETCH = 5;

/**
 * Consumer – Sistema de Faturamento
 *
 * Simula a geração de nota fiscal eletrônica após a criação de um pedido.
 * Escuta tanto a fila normal quanto a prioritária – o roteamento foi feito
 * pelo Content-Based Router antes de chegar aqui.
 */
@Injectable()
export class FaturamentoConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FaturamentoConsumer.name);
  private channel: amqplib.Channel | null = null;

  constructor(private readonly rabbitMQService: RabbitMQService) {}

  async onModuleInit(): Promise<void> {
    this.channel = await this.rabbitMQService.createChannel();
    await this.channel.prefetch(PREFETCH);

    // Declara e subscreve a ambas as filas com o mesmo handler
    for (const queue of [QUEUES.PEDIDOS_PRIORITARIA, QUEUES.PEDIDOS_NORMAL]) {
      await this.channel.assertQueue(queue, { durable: true });
      await this.channel.consume(queue, (msg) => this.handleMessage(msg, queue));
      this.logger.log(`[Faturamento] Aguardando mensagens na fila "${queue}"...`);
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
      this.logger.error(`[Faturamento]${tag} Mensagem inválida – descartando (nack sem requeue)`);
      this.channel!.nack(msg, false, false);
      return;
    }

    try {
      await this.gerarNotaFiscal(payload, tag);
      this.channel!.ack(msg);
    } catch (error) {
      this.logger.error(`[Faturamento]${tag} Falha ao processar mensagem – reenfileirando`, error);
      this.channel!.nack(msg, false, true);
    }
  }

  /** Simula emissão de NF-e com delay de I/O */
  private async gerarNotaFiscal(payload: PedidoCriadoPayload, tag: string): Promise<void> {
    this.logger.log(
      `[Faturamento]${tag} ⏳ Gerando nota fiscal para Pedido #${payload.pedidoId} ` +
        `| Cliente #${payload.clienteId} | Valor R$ ${payload.valor.toFixed(2)}`,
    );

    // Simula latência de integração com SEFAZ (200-600ms)
    await this.simularLatencia(200, 600);

    const numeroNF = this.gerarNumeroNF();
    const chaveAcesso = this.gerarChaveAcesso(payload.pedidoId);

    this.logger.log(
      `[Faturamento]${tag} ✅ Nota Fiscal emitida com sucesso!\n` +
        `   Pedido  : #${payload.pedidoId}\n` +
        `   NF Nº   : ${numeroNF}\n` +
        `   Chave   : ${chaveAcesso}\n` +
        `   Valor   : R$ ${payload.valor.toFixed(2)}`,
    );
  }

  private gerarNumeroNF(): string {
    return String(Math.floor(Math.random() * 9_000_000) + 1_000_000);
  }

  private gerarChaveAcesso(pedidoId: string): string {
    const base = `${Date.now()}${pedidoId}`.padEnd(44, '0');
    return base.substring(0, 44);
  }

  private simularLatencia(minMs: number, maxMs: number): Promise<void> {
    const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

