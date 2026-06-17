/**
 * Nomes centralizados das filas RabbitMQ do sistema.
 *
 * Usar estas constantes em vez de strings literais garante consistência
 * entre publishers e consumers e evita erros de digitação.
 */
export const QUEUES = {
  /** Pedidos com valor > R$ 1.000 ou flag urgente=true */
  PEDIDOS_PRIORITARIA: 'pedidos.prioritaria',

  /** Demais pedidos (fluxo padrão) */
  PEDIDOS_NORMAL: 'pedidos.normal',
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];
