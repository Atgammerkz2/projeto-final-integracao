import { Args, ID, Mutation, Query, Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PedidoType } from './pedido.type';
import { ItemPedidoType } from './item-pedido.type';
import { CriarPedidoInput } from './criar-pedido.input';
import { PedidosService } from '../pedidos.service';
import { Pedido } from '../pedido.entity';
import { ItemPedido } from '../item-pedido.entity';
import { Cliente } from '../../clientes/cliente.entity';
import { Produto } from '../../produtos/produto.entity';
import { ClienteType } from '../../clientes/graphql/cliente.type';
import { ProdutoType } from '../../produtos/graphql/produto.type';

@Resolver(() => PedidoType)
export class PedidosResolver {
  constructor(
    private readonly pedidosService: PedidosService,
    @InjectRepository(Pedido)
    private readonly pedidosRepository: Repository<Pedido>,
    @InjectRepository(ItemPedido)
    private readonly itensPedidoRepository: Repository<ItemPedido>,
    @InjectRepository(Cliente)
    private readonly clientesRepository: Repository<Cliente>,
    @InjectRepository(Produto)
    private readonly produtosRepository: Repository<Produto>,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // Queries
  // ─────────────────────────────────────────────────────────────────────────────

  @Query(() => [PedidoType], {
    name: 'pedidos',
    description: 'Retorna todos os pedidos com dados consolidados do cliente, itens e valor total',
  })
  async findAll(): Promise<PedidoType[]> {
    const pedidos = await this.pedidosRepository.find({ order: { id: 'ASC' } });
    return Promise.all(pedidos.map((p) => this.toPedidoType(p)));
  }

  @Query(() => PedidoType, {
    name: 'pedido',
    description: 'Retorna um pedido específico pelo ID',
    nullable: true,
  })
  async findOne(@Args('id', { type: () => ID }) id: string): Promise<PedidoType | null> {
    const pedido = await this.pedidosRepository.findOne({ where: { id } });
    if (!pedido) return null;
    return this.toPedidoType(pedido);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Mutations
  // ─────────────────────────────────────────────────────────────────────────────

  @Mutation(() => PedidoType, {
    name: 'criarPedido',
    description: 'Cria um novo pedido, salva no banco e publica mensagem via Content-Based Router',
  })
  async criarPedido(
    @Args('input') input: CriarPedidoInput,
  ): Promise<PedidoType> {
    const pedidoCriado = await this.pedidosService.create({
      idCliente: input.idCliente,
      status: input.status,
      observacao: input.observacao,
      valor: input.valor,
      urgente: input.urgente,
    });

    return this.toPedidoType(pedidoCriado);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Field resolvers (carregados sob demanda)
  // ─────────────────────────────────────────────────────────────────────────────

  @ResolveField('cliente', () => ClienteType)
  async resolveCliente(@Parent() pedido: Pedido & { _clienteLoaded?: Cliente }): Promise<ClienteType> {
    if (pedido._clienteLoaded) return this.toClienteType(pedido._clienteLoaded);

    const cliente = await this.clientesRepository.findOneOrFail({
      where: { id: pedido.idCliente },
    });
    return this.toClienteType(cliente);
  }

  @ResolveField('itens', () => [ItemPedidoType])
  async resolveItens(@Parent() pedido: Pedido & { _itensLoaded?: ItemPedido[] }): Promise<ItemPedidoType[]> {
    const itens = pedido._itensLoaded
      ?? await this.itensPedidoRepository.find({ where: { idPedido: pedido.id } });

    return Promise.all(itens.map((i) => this.toItemPedidoType(i)));
  }

  @ResolveField('valorTotal', () => Number)
  async resolveValorTotal(@Parent() pedido: Pedido & { _itensLoaded?: ItemPedido[] }): Promise<number> {
    const itens = pedido._itensLoaded
      ?? await this.itensPedidoRepository.find({ where: { idPedido: pedido.id } });

    return itens.reduce(
      (acc, item) => acc + item.quantidade * parseFloat(item.precoUnitario),
      0,
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Mapeadores privados (entidade → tipo GraphQL)
  // ─────────────────────────────────────────────────────────────────────────────

  private async toPedidoType(pedido: Pedido): Promise<PedidoType> {
    // Carrega relações de uma vez para evitar N+1 nos field resolvers
    const [cliente, itens] = await Promise.all([
      this.clientesRepository.findOneOrFail({ where: { id: pedido.idCliente } }),
      this.itensPedidoRepository.find({ where: { idPedido: pedido.id } }),
    ]);

    // Anexa ao objeto para que field resolvers reutilizem sem nova query
    (pedido as Pedido & { _clienteLoaded?: Cliente })._clienteLoaded = cliente;
    (pedido as Pedido & { _itensLoaded?: ItemPedido[] })._itensLoaded = itens;

    const valorTotal = itens.reduce(
      (acc, item) => acc + item.quantidade * parseFloat(item.precoUnitario),
      0,
    );

    const result = new PedidoType();
    result.id = pedido.id;
    result.status = pedido.status;
    result.dataPedido = pedido.dataPedido;
    result.observacao = pedido.observacao;
    result.valorTotal = valorTotal;
    result.cliente = this.toClienteType(cliente);
    result.itens = await Promise.all(itens.map((i) => this.toItemPedidoType(i)));

    return result;
  }

  private toClienteType(cliente: Cliente): ClienteType {
    const result = new ClienteType();
    result.id = cliente.id;
    result.nome = cliente.nome;
    result.email = cliente.email;
    result.documento = cliente.documento;
    result.telefone = cliente.telefone;
    return result;
  }

  private async toItemPedidoType(item: ItemPedido): Promise<ItemPedidoType> {
    const produto = await this.produtosRepository.findOneOrFail({
      where: { id: item.idProduto },
    });

    const result = new ItemPedidoType();
    result.id = item.id;
    result.quantidade = item.quantidade;
    result.precoUnitario = parseFloat(item.precoUnitario);
    result.subtotal = item.quantidade * parseFloat(item.precoUnitario);
    result.produto = this.toProdutoType(produto);

    return result;
  }

  private toProdutoType(produto: Produto): ProdutoType {
    const result = new ProdutoType();
    result.id = produto.id;
    result.nome = produto.nome;
    result.descricao = produto.descricao;
    result.preco = parseFloat(produto.preco);
    result.estoque = produto.estoque;
    return result;
  }
}
