import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cliente } from './cliente.entity';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

@Injectable()
export class ClientesService {

	constructor(
		@InjectRepository(Cliente)
		private readonly clientesRepository: Repository<Cliente>
	) {}

	findAll(): Promise<Cliente[]> {
		return this.clientesRepository.find({ order: { id: 'ASC' } });
	}

	async findOne(id: string): Promise<Cliente> {
		const cliente = await this.clientesRepository.findOne({ where: { id } });

		if (!cliente) {
			throw new NotFoundException(`Cliente ${id} não encontrado`);
		}

		return cliente;
	}

	async create(createClienteDto: CreateClienteDto): Promise<Cliente> {
		if (!createClienteDto.nome || !createClienteDto.email) {
			throw new BadRequestException('nome e email são obrigatórios');
		}

		const cliente = this.clientesRepository.create({
			nome: createClienteDto.nome,
			email: createClienteDto.email,
			documento: createClienteDto.documento ?? null,
			telefone: createClienteDto.telefone ?? null
		});

		return this.clientesRepository.save(cliente);
	}

	async update(id: string, updateClienteDto: UpdateClienteDto): Promise<Cliente> {
		const cliente = await this.findOne(id);
		if (updateClienteDto.nome) cliente.nome = updateClienteDto.nome;
		if (updateClienteDto.email) cliente.email = updateClienteDto.email;
		if (updateClienteDto.documento !== undefined) cliente.documento = updateClienteDto.documento;
		if (updateClienteDto.telefone !== undefined) cliente.telefone = updateClienteDto.telefone;
		return this.clientesRepository.save(cliente);
	}

	async remove(id: string): Promise<void> {
		const cliente = await this.findOne(id);
		await this.clientesRepository.remove(cliente);
	}
}