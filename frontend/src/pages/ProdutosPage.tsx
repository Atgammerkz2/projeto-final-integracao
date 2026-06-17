import { useState, useEffect, type FormEvent } from 'react'

interface Produto {
  id: number;
  nome: string;
  descricao: string | null;
  preco: string; // comes as string from numeric/decimal
  estoque: number;
}

interface Alert { type: 'success' | 'error'; message: string }

export default function ProdutosPage() {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingList, setLoadingList] = useState(true)
  const [alert, setAlert] = useState<Alert | null>(null)
  
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  
  const [form, setForm] = useState({ nome: '', descricao: '', preco: '', estoque: '0' })

  const loadProdutos = async () => {
    setLoadingList(true)
    try {
      const res = await fetch('/api/produtos')
      const json = await res.json()
      setProdutos(json.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    loadProdutos()
  }, [])

  const handleOpenCreate = () => {
    setEditingId(null)
    setForm({ nome: '', descricao: '', preco: '', estoque: '0' })
    setAlert(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (p: Produto) => {
    setEditingId(p.id)
    setForm({
      nome: p.nome,
      descricao: p.descricao || '',
      preco: p.preco,
      estoque: p.estoque.toString()
    })
    setAlert(null)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return
    try {
      const res = await fetch(`/api/produtos/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erro ao excluir produto')
      loadProdutos()
    } catch (err) {
      alert((err as Error).message)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setAlert(null)
    
    const isEditing = editingId !== null
    const url = isEditing ? `/api/produtos/${editingId}` : '/api/produtos'
    const method = isEditing ? 'PUT' : 'POST'
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: form.nome,
          descricao: form.descricao || undefined,
          preco: parseFloat(form.preco),
          estoque: parseInt(form.estoque, 10) || 0,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message ?? 'Erro ao salvar produto')
      
      setIsModalOpen(false)
      loadProdutos()
    } catch (err) {
      setAlert({ type: 'error', message: `❌ ${(err as Error).message}` })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="header-badge">📦 Catálogo</div>
          <h2>Produtos</h2>
          <p>Gerencie os produtos do catálogo</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          ➕ Novo Produto
        </button>
      </div>

      <div className="card table-wrapper">
        {loadingList ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Carregando...</div>
        ) : produtos.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <p>Nenhum produto cadastrado.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>Descrição</th>
                <th>Preço</th>
                <th>Estoque</th>
                <th style={{ width: 80, textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map(p => (
                <tr key={p.id}>
                  <td className="td-mono">#{p.id}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.nome}</td>
                  <td style={{ maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.descricao || '-'}</td>
                  <td style={{ color: 'var(--success)', fontWeight: 500 }}>R$ {Number(p.preco).toFixed(2)}</td>
                  <td>{p.estoque} un</td>
                  <td>
                    <div className="actions-cell" style={{ justifyContent: 'center' }}>
                      <button className="btn-action edit" onClick={() => handleOpenEdit(p)} title="Editar">✏️</button>
                      <button className="btn-action delete" onClick={() => handleDelete(p.id)} title="Excluir">🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setIsModalOpen(false)}>×</button>
            <div className="modal-title">{editingId ? 'Editar Produto' : 'Novo Produto'}</div>
            
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nome do produto <span className="required">*</span></label>
                <input
                  className="form-input" type="text" placeholder="Ex: Notebook Dell XPS 13" required
                  value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea
                  className="form-textarea" placeholder="Descreva o produto brevemente…"
                  value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Preço (R$) <span className="required">*</span></label>
                  <input
                    className="form-input" type="number" min="0" step="0.01" placeholder="0.00" required
                    value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estoque inicial</label>
                  <input
                    className="form-input" type="number" min="0" placeholder="0"
                    value={form.estoque} onChange={(e) => setForm({ ...form, estoque: e.target.value })}
                  />
                </div>
              </div>

              {alert && (
                <div className={`alert alert-${alert.type}`}>
                  <span className="alert-icon">🚨</span>
                  <span>{alert.message}</span>
                </div>
              )}

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                <button type="submit" className={`btn btn-primary${loading ? ' btn-loading' : ''}`} disabled={loading}>
                  {loading ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
