import { NavLink } from 'react-router-dom'

const links = [
  { to: '/clientes', icon: '👤', label: 'Clientes' },
  { to: '/produtos', icon: '📦', label: 'Produtos' },
  { to: '/pedidos', icon: '🛒', label: 'Novo Pedido' },
  { to: '/pedidos-graphql', icon: '📊', label: 'Consultar Pedidos' },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1>⚡ OrderFlow</h1>
        <p>Sistema de Pedidos</p>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Menu</span>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="status-badge-sidebar">
          <span className="status-dot" />
          API conectada · :3000
        </div>
      </div>
    </aside>
  )
}
