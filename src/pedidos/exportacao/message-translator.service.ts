import { Injectable } from '@nestjs/common';
import { Builder } from 'xml2js';
import { PedidoExportacaoDto } from './pedido-exportacao.dto';

export type FormatoExportacao = 'json' | 'xml';

export interface MensagemTraduzida {
  conteudo: string;
  contentType: string;
}

/**
 * Message Translator (EIP)
 *
 * Traduz a mensagem canônica (PedidoExportacaoDto) para o formato de
 * saída solicitado, sem que o chamador precise conhecer detalhes de
 * serialização. Novos formatos (CSV, YAML, etc.) podem ser adicionados
 * aqui sem alterar nenhuma outra camada.
 *
 *  ┌──────────────────────────┐
 *  │  PedidoExportacaoDto     │  ← Canonical Message
 *  └────────────┬─────────────┘
 *               │
 *    ┌──────────▼──────────────┐
 *    │   MessageTranslator     │
 *    └──────┬──────────┬───────┘
 *           │          │
 *     JSON  │          │  XML
 *           ▼          ▼
 *    application/  application/
 *       json           xml
 */
@Injectable()
export class MessageTranslatorService {
  private readonly xmlBuilder = new Builder({
    rootName: 'pedido',
    xmldec: { version: '1.0', encoding: 'UTF-8' },
    renderOpts: { pretty: true, indent: '  ' },
  });

  /**
   * Ponto de entrada do tradutor: escolhe a estratégia conforme o formato.
   */
  translate(dto: PedidoExportacaoDto, formato: FormatoExportacao): MensagemTraduzida {
    switch (formato) {
      case 'json':
        return this.toJson(dto);
      case 'xml':
        return this.toXml(dto);
      default: {
        const _exhaust: never = formato;
        throw new Error(`Formato de exportação não suportado: ${String(_exhaust)}`);
      }
    }
  }

  // ─── Estratégia JSON ────────────────────────────────────────────────────────

  private toJson(dto: PedidoExportacaoDto): MensagemTraduzida {
    return {
      conteudo: JSON.stringify(dto, null, 2),
      contentType: 'application/json; charset=utf-8',
    };
  }

  // ─── Estratégia XML ─────────────────────────────────────────────────────────

  private toXml(dto: PedidoExportacaoDto): MensagemTraduzida {
    // Molda o DTO para a estrutura XML (xml2js exige objetos aninhados)
    const xmlObject = {
      id: dto.id,
      dataPedido: dto.dataPedido,
      status: dto.status,
      observacao: dto.observacao ?? '',
      exportadoEm: dto.exportadoEm,
      valorTotal: dto.valorTotal.toFixed(2),
      cliente: {
        id: dto.cliente.id,
        nome: dto.cliente.nome,
        email: dto.cliente.email,
        documento: dto.cliente.documento ?? '',
        telefone: dto.cliente.telefone ?? '',
      },
      itens: {
        item: dto.itens.map((i) => ({
          id: i.id,
          idProduto: i.idProduto,
          nomeProduto: i.nomeProduto,
          descricaoProduto: i.descricaoProduto ?? '',
          quantidade: i.quantidade,
          precoUnitario: i.precoUnitario.toFixed(2),
          subtotal: i.subtotal.toFixed(2),
        })),
      },
    };

    return {
      conteudo: this.xmlBuilder.buildObject(xmlObject),
      contentType: 'application/xml; charset=utf-8',
    };
  }
}
