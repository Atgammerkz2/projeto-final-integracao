import { useState, useEffect, type FormEvent } from 'react'

interface Alert { type: 'success' | 'error'; message: string }

interface PedidoCreado {
  id: string
  status: string
  idCliente: string
  fila?: string
}

interface Cliente {
  id: number
  nome: string
}

interface Produto {
  id: number
  nome: string
  preco: string
}

interface ItemPedido {
  produto: Produto
  quantidade: number
}

export default function PedidosPage() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])

  const [form, setForm] = useState({
    idCliente: '',
    valor: '',
    observacao: '',
    urgente: false,
    status: 'ABERTO',
  })
  
  const [itens, setItens] = useState<ItemPedido[]>([])
  const [selectedProdutoId, setSelectedProdutoId] = useState('')
  const [quantidadeStr, setQuantidadeStr] = useState('1')

  const [loading, setLoading] = useState(false)
  const [alert, setAlert] = useState<Alert | null>(null)
  const [pedidoCriado, setPedidoCriado] = useState<PedidoCreado | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resCli, resProd] = await Promise.all([
          fetch('/api/clientes'),
          fetch('/api/produtos')
        ])
        const jsonCli = await resCli.json()
        const jsonProd = await resProd.json()
        setClientes(jsonCli.data || [])
        setProdutos(jsonProd.data || [])
      } catch (err) {
        console.error('Erro ao carregar dados:', err)
      }
    }
    fetchData()
  }, [])

  // Auto-calculate value whenever items change
  useEffect(() => {
    if (itens.length > 0) {
      const total = itens.reduce((acc, item) => {
        return acc + (parseFloat(item.produto.preco) * item.quantidade)
      }, 0)
      setForm(prev => ({ ...prev, valor: total.toFixed(2) }))
    } else {
      setForm(prev => ({ ...prev, valor: '' }))
    }
  }, [itens])

  const handleAddItem = () => {
    const produto = produtos.find(p => p.id.toString() === selectedProdutoId)
    const quantidade = parseInt(quantidadeStr, 10)
    if (!produto || isNaN(quantidade) || quantidade <= 0) return

    setItens(prev => {
      const existing = prev.find(i => i.produto.id === produto.id)
      if (existing) {
        return prev.map(i => i.produto.id === produto.id ? { ...i, quantidade: i.quantidade + quantidade } : i)
      }
      return [...prev, { produto, quantidade }]
    })
    
    setSelectedProdutoId('')
    setQuantidadeStr('1')
  }

  const handleRemoveItem = (idProduto: number) => {
    setItens(prev => prev.filter(i => i.produto.id !== idProduto))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setAlert(null)
    setPedidoCriado(null)
    
    if (!form.idCliente) {
      setAlert({ type: 'error', message: 'Selecione um cliente' })
      setLoading(false)
      return
    }

    try {
      const payload = {
        idCliente: form.idCliente,
        valor: form.valor ? parseFloat(form.valor) : 0,
        observacao: form.observacao || undefined,
        urgente: form.urgente,
        status: form.status,
        itens: itens.length > 0 ? itens.map(i => ({ idProduto: i.produto.id.toString(), quantidade: i.quantidade })) : undefined
      }

      const res = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message ?? 'Erro ao criar pedido')
      const pedido = json.data
      const fila =
        form.urgente || payload.valor > 1000
          ? 'pedidos.prioritaria 🚀'
          : 'pedidos.normal 📬'
      setPedidoCriado({ id: pedido.id, status: pedido.status, idCliente: pedido.idCliente, fila })
      setAlert({ type: 'success', message: `✅ Pedido #${pedido.id} criado e publicado na fila "${fila}"` })
      
      setForm({ idCliente: '', valor: '', observacao: '', urgente: false, status: 'ABERTO' })
      setItens([])
    } catch (err) {
      setAlert({ type: 'error', message: `❌ ${(err as Error).message}` })
    } finally {
      setLoading(false)
    }
  }

  const isValorAlto = parseFloat(form.valor || '0') > 1000

  return (
    <div>
      <div className="page-header">
        <div className="header-badge">🛒 Operações</div>
        <h2>Novo Pedido</h2>
        <p>Crie um pedido — adicione produtos e defina a prioridade</p>
      </div>

      <div className="grid-2" style={{ maxWidth: 1000 }}>
        {/* Form */}
        <div className="card">
          <div className="card-title">
            <span className="card-title-icon">🛒</span>
            Dados do Pedido
          </div>

          <form className="form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">
                Cliente <span className="required">*</span>
              </label>
              <select
                className="form-select"
                value={form.idCliente}
                required
                onChange={(e) => setForm({ ...form, idCliente: e.target.value })}
              >
                <option value="" disabled>Selecione um cliente...</option>
                {clientes.map(c => (
                  <option key={c.id} value={c.id.toString()}>{c.nome} (ID: {c.id})</option>
                ))}
              </select>
            </div>

            {/* Itens do Pedido */}
            <div style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>Itens do Pedido</div>
              
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label" style={{ fontSize: 12 }}>Produto</label>
                  <select 
                    className="form-select"
                    value={selectedProdutoId}
                    onChange={e => setSelectedProdutoId(e.target.value)}
                  >
                    <option value="" disabled>Selecione...</option>
                    {produtos.map(p => (
                      <option key={p.id} value={p.id.toString()}>{p.nome} - R$ {Number(p.preco).toFixed(2)}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ width: 80 }}>
                  <label className="form-label" style={{ fontSize: 12 }}>Qtd</label>
                  <input 
                    type="number" className="form-input" min="1" 
                    value={quantidadeStr} onChange={e => setQuantidadeStr(e.target.value)} 
                  />
                </div>
                <button type="button" className="btn btn-ghost" onClick={handleAddItem} disabled={!selectedProdutoId}>
                  Add
                </button>
              </div>

              {itens.length > 0 && (
                <table style={{ marginTop: 8, fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '4px 0' }}>Produto</th>
                      <th style={{ padding: '4px 0', textAlign: 'center' }}>Qtd</th>
                      <th style={{ padding: '4px 0', textAlign: 'right' }}>Subtotal</th>
                      <th style={{ padding: '4px 0', width: 40 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((i, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px 0' }}>{i.produto.nome}</td>
                        <td style={{ padding: '8px 0', textAlign: 'center' }}>{i.quantidade}</td>
                        <td style={{ padding: '8px 0', textAlign: 'right' }}>R$ {(parseFloat(i.produto.preco) * i.quantidade).toFixed(2)}</td>
                        <td style={{ padding: '8px 0', textAlign: 'right' }}>
                          <button type="button" onClick={() => handleRemoveItem(i.produto.id)} style={{ background: 'transparent', border: 'none', color: 'var(--error)', cursor: 'pointer' }}>×</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Valor Total (R$)</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.valor}
                  onChange={(e) => setForm({ ...form, valor: e.target.value })}
                  style={isValorAlto ? { borderColor: '#8b5cf6', boxShadow: '0 0 0 3px #8b5cf620' } : {}}
                />
                {isValorAlto && (
                  <span className="form-hint" style={{ color: '#a78bfa' }}>
                    🚀 Valor {'>'} R$ 1.000 → fila prioritária ativada
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Status inicial</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="ABERTO">ABERTO</option>
                  <option value="PROCESSANDO">PROCESSANDO</option>
                  <option value="FECHADO">FECHADO</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Observação</label>
              <textarea
                className="form-textarea"
                placeholder="Instruções especiais para o pedido…"
                value={form.observacao}
                onChange={(e) => setForm({ ...form, observacao: e.target.value })}
              />
            </div>

            <label className="checkbox-group">
              <input
                type="checkbox"
                checked={form.urgente}
                onChange={(e) => setForm({ ...form, urgente: e.target.checked })}
              />
              <span className="checkbox-label">
                🚨 Marcar como <strong>URGENTE</strong> (força fila prioritária)
              </span>
            </label>

            {alert && (
              <div className={`alert alert-${alert.type}`}>
                <span className="alert-icon">{alert.type === 'success' ? '✅' : '🚨'}</span>
                <span>{alert.message}</span>
              </div>
            )}

            <button
              type="submit"
              className={`btn btn-primary btn-full${loading ? ' btn-loading' : ''}`}
              disabled={loading}
            >
              {loading ? 'Criando pedido…' : '🛒 Criar Pedido'}
            </button>
          </form>
        </div>

        {/* Info panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* CBR info */}
          <div className="card">
            <div className="card-title">
              <span className="card-title-icon">🔀</span>
              Content-Based Router
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
              <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid #8b5cf625' }}>
                <div style={{ color: '#a78bfa', fontWeight: 700, marginBottom: 4 }}>🚀 Fila Prioritária</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Valor {'>'} R$ 1.000 <strong>ou</strong> flag urgente = true</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2, fontFamily: 'monospace' }}>→ pedidos.prioritaria</div>
              </div>
              <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ color: '#60a5fa', fontWeight: 700, marginBottom: 4 }}>📬 Fila Normal</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Todos os demais pedidos</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2, fontFamily: 'monospace' }}>→ pedidos.normal</div>
              </div>
            </div>
          </div>

          {/* Resultado */}
          {pedidoCriado && (
            <div className="card" style={{ borderColor: '#10b98130' }}>
              <div className="card-title">
                <span className="card-title-icon">✅</span>
                Pedido Criado
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
                {[
                  ['ID do Pedido', `#${pedidoCriado.id}`],
                  ['Cliente', `#${pedidoCriado.idCliente}`],
                  ['Status', pedidoCriado.status],
                  ['Fila', pedidoCriado.fila ?? '–'],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
