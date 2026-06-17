export class CreatePedidoDto {
  idCliente!: string;
  status?: string;
  observacao?: string;
  valor?: number;
  /** Quando true, força roteamento para a fila prioritária via Content-Based Router */
  urgente?: boolean;
  itens?: { idProduto: string; quantidade: number }[];
}
