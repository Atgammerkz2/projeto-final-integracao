import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	InternalServerErrorException,
	Param,
	Post
} from '@nestjs/common';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { PedidosService } from './pedidos.service';

@Controller('pedidos')
export class PedidosController {
	constructor(private readonly pedidosService: PedidosService) {}

	@Get()
	async findAll(): Promise<{ data: unknown[] }> {
		try {
			const data = await this.pedidosService.findAll();
			return { data };
		} catch (error) {
			throw new InternalServerErrorException('Erro ao listar pedidos');
		}
	}

	@Get(':id')
	async findOne(@Param('id') id: string): Promise<{ data: unknown }> {
		try {
			const data = await this.pedidosService.findOne(id);
			return { data };
		} catch (error) {
			if (error instanceof Error) {
				throw error;
			}

			throw new InternalServerErrorException('Erro ao buscar pedido');
		}
	}

	@Post()
	@HttpCode(HttpStatus.CREATED)
	async create(@Body() createPedidoDto: CreatePedidoDto): Promise<{ data: unknown }> {
		try {
			const data = await this.pedidosService.create(createPedidoDto);
			return { data };
		} catch (error) {
			if (error instanceof Error) {
				throw error;
			}

			throw new InternalServerErrorException('Erro ao criar pedido');
		}
	}
}