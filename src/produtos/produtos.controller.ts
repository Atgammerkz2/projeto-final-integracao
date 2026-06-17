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
import { CreateProdutoDto } from './dto/create-produto.dto';
import { UpdateProdutoDto } from './dto/update-produto.dto';
import { ProdutosService } from './produtos.service';

@Controller('produtos')
export class ProdutosController {
	constructor(private readonly produtosService: ProdutosService) {}

	@Get()
	async findAll(): Promise<{ data: unknown[] }> {
		try {
			const data = await this.produtosService.findAll();
			return { data };
		} catch (error) {
			throw new InternalServerErrorException('Erro ao listar produtos');
		}
	}

	@Get(':id')
	async findOne(@Param('id') id: string): Promise<{ data: unknown }> {
		try {
			const data = await this.produtosService.findOne(id);
			return { data };
		} catch (error) {
			if (error instanceof Error) {
				throw error;
			}

			throw new InternalServerErrorException('Erro ao buscar produto');
		}
	}

	@Post()
	@HttpCode(HttpStatus.CREATED)
	async create(@Body() createProdutoDto: CreateProdutoDto): Promise<{ data: unknown }> {
		try {
			const data = await this.produtosService.create(createProdutoDto);
			return { data };
		} catch (error) {
			if (error instanceof Error) {
				throw error;
			}

			throw new InternalServerErrorException('Erro ao criar produto');
		}
	}

	@Put(':id')
	async update(
		@Param('id') id: string,
		@Body() updateProdutoDto: UpdateProdutoDto
	): Promise<{ data: unknown }> {
		try {
			const data = await this.produtosService.update(id, updateProdutoDto);
			return { data };
		} catch (error) {
			if (error instanceof Error) throw error;
			throw new InternalServerErrorException('Erro ao atualizar produto');
		}
	}

	@Delete(':id')
	@HttpCode(HttpStatus.NO_CONTENT)
	async remove(@Param('id') id: string): Promise<void> {
		try {
			await this.produtosService.remove(id);
		} catch (error) {
			if (error instanceof Error) throw error;
			throw new InternalServerErrorException('Erro ao remover produto');
		}
	}
}