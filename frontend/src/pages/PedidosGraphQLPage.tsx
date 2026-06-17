import { useQuery } from '@apollo/client/react'
import { gql } from '@apollo/client'

const PEDIDOS_QUERY = gql`
  query ConsultarPedidos {
    pedidos {
      id
      status
      dataPedido
      observacao
      valorTotal
      cliente {
        id
        nome
        email
      }
      itens {
        id
        quantidade
        precoUnitario
        subtotal
        produto {
          id
          nome
          preco
        }
      }
    }
  }
`

interface Produto { id: string; nome: string; preco: number }
interface Item { id: string; quantidade: number; precoUnitario: number; subtotal: number; produto: Produto }
interface Cliente { id: string; nome: string; email: string }
interface Pedido {
  id: string
  status: string
  dataPedido: string
  observacao: string | null
  valorTotal: number
  cliente: Cliente
  itens: Item[]
}

function StatusBadge({ status }: { status: string }) {
  const cls = {
    ABERTO: 'badge-aberto',
    FECHADO: 'badge-fechado',
    CANCELADO: 'badge-cancelado',
  }[status] ?? 'badge-default'
  return <span className={`badge ${cls}`}>⬤ {status}</span>
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export default function PedidosGraphQLPage() {
  const { data, loading, error, refetch } = useQuery<{ pedidos: Pedido[] }>(PEDIDOS_QUERY)

  const pedidos = data?.pedidos ?? []
  const totalPedidos = pedidos.length
  const valorTotal = pedidos.reduce((a: number, p: Pedido) => a + (p.valorTotal ?? 0), 0)
  const totalItens = pedidos.reduce((a: number, p: Pedido) => a + p.itens.length, 0)

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="header-badge">📊 GraphQL</div>
          <h2>Consultar Pedidos</h2>
          <p>Dados consolidados via query GraphQL — cliente, itens e valor total</p>
        </div>
        <button className="btn btn-ghost" onClick={() => refetch()} disabled={loading}>
          {loading ? '⟳ Carregando…' : '⟳ Atualizar'}
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total de Pedidos</div>
          <div className="stat-value">{loading ? '–' : totalPedidos}</div>
          <span className="stat-icon">🛒</span>
        </div>
        <div className="stat-card">
          <div className="stat-label">Valor Acumulado</div>
          <div className="stat-value" style={{ fontSize: 22 }}>
            {loading ? '–' : formatCurrency(valorTotal)}
          </div>
          <span className="stat-icon">💰</span>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total de Itens</div>
          <div className="stat-value">{loading ? '–' : totalItens}</div>
          <span className="stat-icon">📦</span>
        </div>
      </div>

      {/* Erro */}
      {error && (
        <div className="alert alert-error">
          <span className="alert-icon">🚨</span>
          <span>Erro GraphQL: {error.message}</span>
        </div>
      )}

      {/* Tabela */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="card-title-icon">📋</span>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Lista de Pedidos</span>
          {!loading && <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>{totalPedidos} registro(s)</span>}
        </div>

        {loading ? (
          <div style={{ padding: 24 }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton skeleton-row" style={{ opacity: 1 - i * 0.15 }} />
            ))}
          </div>
        ) : pedidos.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>Nenhum pedido encontrado.<br />Crie um pedido para começar.</p>
          </div>
        ) : (
          <div className="table-wrapper" style={{ borderRadius: 0, border: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Data</th>
                  <th>Status</th>
                  <th>Itens</th>
                  <th>Valor Total</th>
                  <th>Exportar</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((pedido: Pedido) => (
                  <tr key={pedido.id}>
                    <td className="td-mono">#{pedido.id}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{pedido.cliente.nome}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{pedido.cliente.email}</div>
                    </td>
                    <td style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{formatDate(pedido.dataPedido)}</td>
                    <td><StatusBadge status={pedido.status} /></td>
                    <td>
                      {pedido.itens.length === 0 ? (
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>–</span>
                      ) : (
                        <details style={{ cursor: 'pointer' }}>
                          <summary style={{ fontSize: 13, color: 'var(--text-secondary)', listStyle: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
                            📦 {pedido.itens.length} item{pedido.itens.length !== 1 ? 's' : ''}
                          </summary>
                          <div className="items-popover" style={{ marginTop: 8 }}>
                            {pedido.itens.map((item: Item) => (
                              <div key={item.id} className="item-row">
                                <span style={{ color: 'var(--text-secondary)' }}>{item.produto.nome}</span>
                                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                                  {item.quantidade}× {formatCurrency(item.precoUnitario)}
                                </span>
                              </div>
                            ))}
                            <div className="item-row" style={{ marginTop: 6, fontWeight: 700, color: 'var(--accent)' }}>
                               <span>Subtotal</span>
                               <span>{formatCurrency(pedido.itens.reduce((a: number, i: Item) => a + i.subtotal, 0))}</span>
                            </div>
                          </div>
                        </details>
                      )}
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--success)', fontSize: 15 }}>
                        {formatCurrency(pedido.valorTotal)}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <a
                          href={`/api/pedidos/${pedido.id}/exportar?formato=json`}
                          className="btn btn-ghost"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          download
                        >
                          JSON
                        </a>
                        <a
                          href={`/api/pedidos/${pedido.id}/exportar?formato=xml`}
                          className="btn btn-ghost"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          download
                        >
                          XML
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
