import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ExportacaoPedidosService } from './exportacao-pedidos.service';
import {
  FormatoExportacao,
  MessageTranslatorService,
} from './message-translator.service';

const FORMATOS_VALIDOS: FormatoExportacao[] = ['json', 'xml'];

/**
 * Controller de exportação de pedidos.
 *
 * Aplica o padrão EIP Message Translator: busca os dados do pedido,
 * constrói a mensagem canônica (PedidoExportacaoDto) e a traduz para
 * o formato solicitado pelo cliente via query string `?formato=json|xml`.
 *
 * Rotas:
 *   GET /pedidos/:id/exportar?formato=json   → application/json
 *   GET /pedidos/:id/exportar?formato=xml    → application/xml
 */
@Controller('pedidos')
export class ExportacaoPedidosController {
  constructor(
    private readonly exportacaoService: ExportacaoPedidosService,
    private readonly translatorService: MessageTranslatorService,
  ) {}

  @Get(':id/exportar')
  async exportar(
    @Param('id') id: string,
    @Query('formato') formatoRaw: string = 'json',
    @Res() res: Response,
  ): Promise<void> {
    const formato = formatoRaw.toLowerCase() as FormatoExportacao;

    if (!FORMATOS_VALIDOS.includes(formato)) {
      throw new BadRequestException(
        `Formato "${formatoRaw}" não suportado. Use: ${FORMATOS_VALIDOS.join(', ')}`,
      );
    }

    // 1. Monta a mensagem canônica (agnóstica de formato)
    const dto = await this.exportacaoService.montarDto(id);

    // 2. Message Translator: converte canônico → formato solicitado
    const { conteudo, contentType } = this.translatorService.translate(dto, formato);

    // 3. Escreve a resposta com o Content-Type correto
    res
      .status(200)
      .header('Content-Type', contentType)
      .header(
        'Content-Disposition',
        `attachment; filename="pedido-${id}.${formato}"`,
      )
      .send(conteudo);
  }
}
