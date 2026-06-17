import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	InternalServerErrorException,
	Param,
	Post,
	Put,
	Delete
} from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

@Controller('clientes')
export class ClientesController {
	constructor(private readonly clientesService: ClientesService) {}

	@Get()
	async findAll(): Promise<{ data: unknown[] }> {
		try {
			const data = await this.clientesService.findAll();
			return { data };
		} catch (error) {
			throw new InternalServerErrorException('Erro ao listar clientes');
		}
	}

	@Get(':id')
	async findOne(@Param('id') id: string): Promise<{ data: unknown }> {
		try {
			const data = await this.clientesService.findOne(id);
			return { data };
		} catch (error) {
			if (error instanceof Error) {
				throw error;
			}

			throw new InternalServerErrorException('Erro ao buscar cliente');
		}
	}

	@Post()
	@HttpCode(HttpStatus.CREATED)
	async create(@Body() createClienteDto: CreateClienteDto): Promise<{ data: unknown }> {
		try {
			const data = await this.clientesService.create(createClienteDto);
			return { data };
		} catch (error) {
			if (error instanceof Error) {
				throw error;
			}

			throw new InternalServerErrorException('Erro ao criar cliente');
		}
	}

	@Put(':id')
	async update(
		@Param('id') id: string,
		@Body() updateClienteDto: UpdateClienteDto
	): Promise<{ data: unknown }> {
		try {
			const data = await this.clientesService.update(id, updateClienteDto);
			return { data };
		} catch (error) {
			if (error instanceof Error) throw error;
			throw new InternalServerErrorException('Erro ao atualizar cliente');
		}
	}

	@Delete(':id')
	@HttpCode(HttpStatus.NO_CONTENT)
	async remove(@Param('id') id: string): Promise<void> {
		try {
			await this.clientesService.remove(id);
		} catch (error) {
			if (error instanceof Error) throw error;
			throw new InternalServerErrorException('Erro ao remover cliente');
		}
	}
}