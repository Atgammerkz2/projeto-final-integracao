import { Injectable, Logger } from '@nestjs/common';
import { RabbitMQService } from './rabbitmq.service';
import { PedidoCriadoPayload } from './pedido-criado.payload';
import { QUEUES, QueueName } from './queue-names';

/** Valor de corte para roteamento prioritário (em R$) */
const VALOR_LIMITE_PRIORITARIO = 1_000;

/**
 * Content-Based Router (EIP)
 *
 * Inspeciona o conteúdo da mensagem e a encaminha para o canal correto:
 *
 *  ┌─────────────────────────────────────┐
 *  │         PedidoCriadoPayload         │
 *  └──────────────────┬──────────────────┘
 *                     │
 *          ┌──────────▼──────────┐
 *          │  Content-Based      │
 *          │      Router         │
 *          └──────┬──────┬───────┘
 *                 │      │
 *    valor>1000   │      │  caso contrário
 *    ou urgente   │      │
 *                 ▼      ▼
 *    pedidos.prioritaria  pedidos.normal
 *
 * Regras de roteamento:
 *  - `urgente === true`          → fila prioritária (independente do valor)
 *  - `valor > VALOR_LIMITE`      → fila prioritária
 *  - caso contrário              → fila normal
 */
@Injectable()
export class PedidoRouter {
  private readonly logger = new Logger(PedidoRouter.name);

  constructor(private readonly rabbitMQService: RabbitMQService) {}

  /**
   * Roteia a mensagem para a fila correta com base no conteúdo do payload.
   * @returns O nome da fila para a qual a mensagem foi roteada.
   */
  async route(payload: PedidoCriadoPayload): Promise<QueueName> {
    const filaDestino = this.resolverFila(payload);

    await this.rabbitMQService.publish(filaDestino, payload as unknown as Record<string, unknown>);

    this.logger.log(
      `[CBR] Pedido #${payload.pedidoId} roteado → "${filaDestino}"\n` +
        `      Valor  : R$ ${payload.valor.toFixed(2)}\n` +
        `      Urgente: ${payload.urgente ?? false}\n` +
        `      Motivo : ${this.descricaoMotivo(payload)}`,
    );

    return filaDestino;
  }

  /** Lógica pura de decisão de roteamento – fácil de testar unitariamente */
  resolverFila(payload: Pick<PedidoCriadoPayload, 'valor' | 'urgente'>): QueueName {
    if (payload.urgente === true) {
      return QUEUES.PEDIDOS_PRIORITARIA;
    }

    if (payload.valor > VALOR_LIMITE_PRIORITARIO) {
      return QUEUES.PEDIDOS_PRIORITARIA;
    }

    return QUEUES.PEDIDOS_NORMAL;
  }

  private descricaoMotivo(payload: Pick<PedidoCriadoPayload, 'valor' | 'urgente'>): string {
    if (payload.urgente === true) return 'flag urgente=true';
    if (payload.valor > VALOR_LIMITE_PRIORITARIO) {
      return `valor R$ ${payload.valor.toFixed(2)} > limite R$ ${VALOR_LIMITE_PRIORITARIO.toFixed(2)}`;
    }
    return `valor R$ ${payload.valor.toFixed(2)} ≤ limite R$ ${VALOR_LIMITE_PRIORITARIO.toFixed(2)}`;
  }
}
