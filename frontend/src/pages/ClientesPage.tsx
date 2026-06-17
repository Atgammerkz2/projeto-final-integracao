import { useState, useEffect, type FormEvent } from 'react'

interface Cliente {
  id: number;
  nome: string;
  email: string;
  documento: string | null;
  telefone: string | null;
}

interface Alert { type: 'success' | 'error'; message: string }

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingList, setLoadingList] = useState(true)
  const [alert, setAlert] = useState<Alert | null>(null)
  
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  
  const [form, setForm] = useState({ nome: '', email: '', documento: '', telefone: '' })

  const loadClientes = async () => {
    setLoadingList(true)
    try {
      const res = await fetch('/api/clientes')
      const json = await res.json()
      setClientes(json.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    loadClientes()
  }, [])

  const handleOpenCreate = () => {
    setEditingId(null)
    setForm({ nome: '', email: '', documento: '', telefone: '' })
    setAlert(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (c: Cliente) => {
    setEditingId(c.id)
    setForm({
      nome: c.nome,
      email: c.email,
      documento: c.documento || '',
      telefone: c.telefone || ''
    })
    setAlert(null)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este cliente?')) return
    try {
      const res = await fetch(`/api/clientes/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erro ao excluir cliente')
      loadClientes()
    } catch (err) {
      alert((err as Error).message)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setAlert(null)
    
    const isEditing = editingId !== null
    const url = isEditing ? `/api/clientes/${editingId}` : '/api/clientes'
    const method = isEditing ? 'PUT' : 'POST'
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: form.nome,
          email: form.email,
          documento: form.documento || undefined,
          telefone: form.telefone || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message ?? 'Erro ao salvar cliente')
      
      setIsModalOpen(false)
      loadClientes()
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
          <div className="header-badge">👤 Cadastro</div>
          <h2>Clientes</h2>
          <p>Gerencie os clientes cadastrados no sistema</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          ➕ Novo Cliente
        </button>
      </div>

      <div className="card table-wrapper">
        {loadingList ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Carregando...</div>
        ) : clientes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👤</div>
            <p>Nenhum cliente cadastrado.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Documento</th>
                <th>Telefone</th>
                <th style={{ width: 80, textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map(c => (
                <tr key={c.id}>
                  <td className="td-mono">#{c.id}</td>
                  <td>{c.nome}</td>
                  <td>{c.email}</td>
                  <td>{c.documento || '-'}</td>
                  <td>{c.telefone || '-'}</td>
                  <td>
                    <div className="actions-cell" style={{ justifyContent: 'center' }}>
                      <button className="btn-action edit" onClick={() => handleOpenEdit(c)} title="Editar">✏️</button>
                      <button className="btn-action delete" onClick={() => handleDelete(c.id)} title="Excluir">🗑️</button>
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
            <div className="modal-title">{editingId ? 'Editar Cliente' : 'Novo Cliente'}</div>
            
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nome completo <span className="required">*</span></label>
                <input
                  className="form-input" type="text" placeholder="Ex: João da Silva" required
                  value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">E-mail <span className="required">*</span></label>
                <input
                  className="form-input" type="email" placeholder="joao@email.com" required
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Documento (CPF/CNPJ)</label>
                  <input
                    className="form-input" type="text" placeholder="000.000.000-00"
                    value={form.documento} onChange={(e) => setForm({ ...form, documento: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Telefone</label>
                  <input
                    className="form-input" type="text" placeholder="(11) 99999-9999"
                    value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })}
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
