import { Injectable, Logger } from '@nestjs/common';
import { PedidoCriadoPayload } from '../pedido-criado.payload';

/**
 * Etapa 3 do pipeline – Sistema de Notificações
 *
 * Chamado pelo EstoqueConsumer após o faturamento ser concluído.
 * Registra o evento e simula o envio de e-mail de confirmação.
 */
@Injectable()
export class NotificacoesConsumer {
  private readonly logger = new Logger(NotificacoesConsumer.name);

  /** Ponto de entrada do pipeline – chamado pelo EstoqueConsumer */
  async processar(payload: PedidoCriadoPayload, tag: string): Promise<void> {
    await this.registrarENotificar(payload, tag);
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
