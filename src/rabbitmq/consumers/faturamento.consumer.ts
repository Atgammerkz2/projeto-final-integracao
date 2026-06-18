import { Injectable, Logger } from '@nestjs/common';
import { PedidoCriadoPayload } from '../pedido-criado.payload';

/**
 * Etapa 2 do pipeline – Sistema de Faturamento
 *
 * Chamado pelo EstoqueConsumer após a baixa de estoque ser concluída.
 * Simula a geração de nota fiscal eletrônica (NF-e).
 */
@Injectable()
export class FaturamentoConsumer {
  private readonly logger = new Logger(FaturamentoConsumer.name);

  /** Ponto de entrada do pipeline – chamado pelo EstoqueConsumer */
  async processar(payload: PedidoCriadoPayload, tag: string): Promise<void> {
    await this.gerarNotaFiscal(payload, tag);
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

