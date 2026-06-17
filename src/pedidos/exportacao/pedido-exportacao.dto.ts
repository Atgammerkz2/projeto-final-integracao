/**
 * DTO Canônico de Pedido para Exportação
 *
 * Representa a estrutura normalizada do pedido independente de formato de saída.
 * É o "Canonical Data Model" que o Message Translator usa como entrada.
 */
export interface ItemExportacaoDto {
  id: string;
  idProduto: string;
  nomeProduto: string;
  descricaoProduto: string | null;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
}

export interface PedidoExportacaoDto {
  id: string;
  dataPedido: string; // ISO 8601
  status: string;
  observacao: string | null;
  cliente: {
    id: string;
    nome: string;
    email: string;
    documento: string | null;
    telefone: string | null;
  };
  itens: ItemExportacaoDto[];
  valorTotal: number;
  exportadoEm: string; // ISO 8601 – timestamp da exportação
}
