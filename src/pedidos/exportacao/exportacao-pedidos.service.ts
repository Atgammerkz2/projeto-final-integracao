import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pedido } from '../pedido.entity';
import { ItemPedido } from '../item-pedido.entity';
import { Cliente } from '../../clientes/cliente.entity';
import { Produto } from '../../produtos/produto.entity';
import { PedidoExportacaoDto, ItemExportacaoDto } from './pedido-exportacao.dto';

/**
 * Serviço responsável por montar o DTO canônico de exportação.
 *
 * Carrega o pedido e todas as suas relações do banco de dados e produz
 * um PedidoExportacaoDto — a "mensagem canônica" — que é então passada
 * ao MessageTranslatorService para conversão ao formato solicitado.
 */
@Injectable()
export class ExportacaoPedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidosRepository: Repository<Pedido>,
    @InjectRepository(ItemPedido)
    private readonly itensPedidoRepository: Repository<ItemPedido>,
    @InjectRepository(Cliente)
    private readonly clientesRepository: Repository<Cliente>,
    @InjectRepository(Produto)
    private readonly produtosRepository: Repository<Produto>,
  ) {}

  async montarDto(pedidoId: string): Promise<PedidoExportacaoDto> {
    // 1. Busca o pedido
    const pedido = await this.pedidosRepository.findOne({ where: { id: pedidoId } });
    if (!pedido) {
      throw new NotFoundException(`Pedido #${pedidoId} não encontrado`);
    }

    // 2. Carrega cliente e itens em paralelo (sem N+1)
    const [cliente, itens] = await Promise.all([
      this.clientesRepository.findOne({ where: { id: pedido.idCliente } }),
      this.itensPedidoRepository.find({ where: { idPedido: pedido.id } }),
    ]);

    if (!cliente) {
      throw new NotFoundException(`Cliente #${pedido.idCliente} não encontrado`);
    }

    // 3. Carrega os produtos de todos os itens em paralelo
    const produtos = await Promise.all(
      itens.map((item) =>
        this.produtosRepository.findOne({ where: { id: item.idProduto } }),
      ),
    );

    // 4. Monta os itens do DTO
    const itensDto: ItemExportacaoDto[] = itens.map((item, index) => {
      const produto = produtos[index];
      const precoUnitario = parseFloat(item.precoUnitario);
      const subtotal = item.quantidade * precoUnitario;

      return {
        id: item.id,
        idProduto: item.idProduto,
        nomeProduto: produto?.nome ?? 'Produto não encontrado',
        descricaoProduto: produto?.descricao ?? null,
        quantidade: item.quantidade,
        precoUnitario,
        subtotal,
      };
    });

    // 5. Calcula valor total
    const valorTotal = itensDto.reduce((acc, i) => acc + i.subtotal, 0);

    // 6. Retorna o DTO canônico completo
    return {
      id: pedido.id,
      dataPedido: pedido.dataPedido.toISOString(),
      status: pedido.status,
      observacao: pedido.observacao,
      exportadoEm: new Date().toISOString(),
      cliente: {
        id: cliente.id,
        nome: cliente.nome,
        email: cliente.email,
        documento: cliente.documento,
        telefone: cliente.telefone,
      },
      itens: itensDto,
      valorTotal,
    };
  }
}
