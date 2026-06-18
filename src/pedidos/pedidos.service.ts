import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { Pedido } from './pedido.entity';
import { ItemPedido } from './item-pedido.entity';
import { Produto } from '../produtos/produto.entity';
import { ClientesService } from '../clientes/clientes.service';
import { PedidoRouter } from '../rabbitmq/pedido.router';

@Injectable()
export class PedidosService {
	private readonly logger = new Logger(PedidosService.name);

	constructor(
		@InjectRepository(Pedido)
		private readonly pedidosRepository: Repository<Pedido>,
		@InjectRepository(ItemPedido)
		private readonly itensRepository: Repository<ItemPedido>,
		@InjectRepository(Produto)
		private readonly produtosRepository: Repository<Produto>,
		private readonly clientesService: ClientesService,
		private readonly pedidoRouter: PedidoRouter,
	) {}

	findAll(): Promise<Pedido[]> {
		return this.pedidosRepository.find({ order: { id: 'ASC' } });
	}

	async findOne(id: string): Promise<Pedido> {
		const pedido = await this.pedidosRepository.findOne({ where: { id } });

		if (!pedido) {
			throw new NotFoundException(`Pedido ${id} não encontrado`);
		}

		return pedido;
	}

	async create(createPedidoDto: CreatePedidoDto): Promise<Pedido> {
		if (!createPedidoDto.idCliente) {
			throw new BadRequestException('idCliente é obrigatório');
		}

		await this.clientesService.findOne(createPedidoDto.idCliente);

		const pedido = this.pedidosRepository.create({
			idCliente: createPedidoDto.idCliente,
			status: createPedidoDto.status ?? 'ABERTO',
			observacao: createPedidoDto.observacao ?? null,
			valor: createPedidoDto.valor
		});

		const pedidoSalvo = await this.pedidosRepository.save(pedido);

		let valorTotalCalculado = 0;

		if (createPedidoDto.itens && createPedidoDto.itens.length > 0) {
			for (const itemDto of createPedidoDto.itens) {
				const produto = await this.produtosRepository.findOne({ where: { id: itemDto.idProduto } });
				if (!produto) throw new NotFoundException(`Produto ${itemDto.idProduto} não encontrado`);
				
				const precoStr = produto.preco as string | number;
				const precoUnitario = typeof precoStr === 'string' ? parseFloat(precoStr) : precoStr;

				valorTotalCalculado += precoUnitario * itemDto.quantidade;

				const item = this.itensRepository.create({
					idPedido: pedidoSalvo.id,
					idProduto: produto.id,
					quantidade: itemDto.quantidade,
					precoUnitario: precoUnitario.toString()
				});
				await this.itensRepository.save(item);
			}
		}

		// Se o usuário não enviou o valor, usamos o valor calculado
		const valorFinal = createPedidoDto.valor ?? valorTotalCalculado;

		if (createPedidoDto.valor === undefined && valorTotalCalculado > 0) {
			pedidoSalvo.valor = valorFinal as any;
			await this.pedidosRepository.save(pedidoSalvo);
		}

		const itensSalvos = await this.itensRepository.find({ where: { idPedido: pedidoSalvo.id } });

		const filaDestino = await this.pedidoRouter.route({
			pedidoId: pedidoSalvo.id,
			clienteId: pedidoSalvo.idCliente,
			valor: valorFinal,
			urgente: createPedidoDto.urgente ?? false,
			itens: itensSalvos.map((item) => ({
				produtoId: item.idProduto,
				quantidade: item.quantidade,
				precoUnitario: parseFloat(item.precoUnitario as unknown as string),
			})),
		});

		this.logger.log(
			`Pedido #${pedidoSalvo.id} criado e roteado para a fila "${filaDestino}"`,
		);

		return pedidoSalvo;
	}
}

