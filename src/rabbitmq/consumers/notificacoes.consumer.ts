import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqplib from 'amqplib';
import { RabbitMQService } from '../rabbitmq.service';
import { PedidoCriadoPayload } from '../pedido-criado.payload';
import { QUEUES } from '../queue-names';

const PREFETCH = 10;

/**
 * Consumer – Sistema de Notificações
 *
 * Registra um log estruturado do evento e simula o envio de e-mail de
 * confirmação de pedido ao cliente. Escuta as filas normal e prioritária —
 * o roteamento já foi decidido pelo Content-Based Router.
 */
@Injectable()
export class NotificacoesConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificacoesConsumer.name);
  private channel: amqplib.Channel | null = null;

  constructor(private readonly rabbitMQService: RabbitMQService) {}

  async onModuleInit(): Promise<void> {
    this.channel = await this.rabbitMQService.createChannel();
    await this.channel.prefetch(PREFETCH);

    for (const queue of [QUEUES.PEDIDOS_PRIORITARIA, QUEUES.PEDIDOS_NORMAL]) {
      await this.channel.assertQueue(queue, { durable: true });
      await this.channel.consume(queue, (msg) => this.handleMessage(msg, queue));
      this.logger.log(`[Notificações] Aguardando mensagens na fila "${queue}"...`);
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
      this.logger.error(`[Notificações]${tag} Mensagem inválida – descartando (nack sem requeue)`);
      this.channel!.nack(msg, false, false);
      return;
    }

    try {
      await this.registrarENotificar(payload, tag);
      this.channel!.ack(msg);
    } catch (error) {
      this.logger.error(`[Notificações]${tag} Falha ao processar mensagem – reenfileirando`, error);
      this.channel!.nack(msg, false, true);
    }
  }

  private async registrarENotificar(payload: PedidoCriadoPayload, tag: string): Promise<void> {
    // ── 1. Log estruturado do evento ───────────────────────────────────────────
    this.logger.log(
      `[Notificações]${tag} 📋 Evento recebido:\n` +
        `   Pedido  : #${payload.pedidoId}\n` +
        `   Cliente : #${payload.clienteId}\n` +
        `   Valor   : R$ ${payload.valor.toFixed(2)}\n` +
        `   Itens   : ${payload.itens?.length ?? 0} item(s)\n` +
        `   Data    : ${new Date().toISOString()}`,
    );

    // ── 2. Simula envio de e-mail (delay de I/O) ──────────────────────────────
    await this.simularEnvioEmail(payload, tag);
  }

  private async simularEnvioEmail(payload: PedidoCriadoPayload, tag: string): Promise<void> {
    this.logger.log(
      `[Notificações]${tag} 📧 Enviando e-mail de confirmação para o ` +
        `Cliente #${payload.clienteId}...`,
    );

    // Simula latência de SMTP (100-400ms)
    await this.simularLatencia(100, 400);

    const protocolo = `CONF-${payload.pedidoId}-${Date.now()}`;

    this.logger.log(
      `[Notificações]${tag} ✅ E-mail enviado com sucesso!\n` +
        `   Protocolo : ${protocolo}\n` +
        `   Assunto   : Pedido #${payload.pedidoId} confirmado – R$ ${payload.valor.toFixed(2)}\n` +
        `   Timestamp : ${new Date().toISOString()}`,
    );
  }

  private simularLatencia(minMs: number, maxMs: number): Promise<void> {
    const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
