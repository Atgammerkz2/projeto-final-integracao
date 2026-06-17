import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Produto } from './produto.entity';
import { CreateProdutoDto } from './dto/create-produto.dto';
import { UpdateProdutoDto } from './dto/update-produto.dto';

@Injectable()
export class ProdutosService {
	constructor(
		@InjectRepository(Produto)
		private readonly produtosRepository: Repository<Produto>
	) {}

	findAll(): Promise<Produto[]> {
		return this.produtosRepository.find({ order: { id: 'ASC' } });
	}

	async findOne(id: string): Promise<Produto> {
		const produto = await this.produtosRepository.findOne({ where: { id } });

		if (!produto) {
			throw new NotFoundException(`Produto ${id} não encontrado`);
		}

		return produto;
	}

	async create(createProdutoDto: CreateProdutoDto): Promise<Produto> {
		if (!createProdutoDto.nome || createProdutoDto.preco === undefined) {
			throw new BadRequestException('nome e preco são obrigatórios');
		}

		const produto = this.produtosRepository.create({
			nome: createProdutoDto.nome,
			descricao: createProdutoDto.descricao ?? null,
			preco: createProdutoDto.preco.toFixed(2),
			estoque: createProdutoDto.estoque ?? 0
		});

		return this.produtosRepository.save(produto);
	}

	async update(id: string, updateProdutoDto: UpdateProdutoDto): Promise<Produto> {
		const produto = await this.findOne(id);
		if (updateProdutoDto.nome) produto.nome = updateProdutoDto.nome;
		if (updateProdutoDto.descricao !== undefined) produto.descricao = updateProdutoDto.descricao;
		if (updateProdutoDto.preco !== undefined) produto.preco = updateProdutoDto.preco.toFixed(2) as any;
		if (updateProdutoDto.estoque !== undefined) produto.estoque = updateProdutoDto.estoque;
		return this.produtosRepository.save(produto);
	}

	async remove(id: string): Promise<void> {
		const produto = await this.findOne(id);
		await this.produtosRepository.remove(produto);
	}
}