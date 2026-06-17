export interface ItemPedidoPayload {
  produtoId: string;
  quantidade: number;
  precoUnitario: number;
}

export interface PedidoCriadoPayload {
  pedidoId: string;
  clienteId: string;
  valor: number;
  /** Quando true, o pedido é roteado para a fila prioritária independente do valor */
  urgente?: boolean;
  itens?: ItemPedidoPayload[];
}
