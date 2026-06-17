import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ApolloProvider } from '@apollo/client/react'
import { apolloClient } from './apollo/client'
import Sidebar from './components/Sidebar'
import ClientesPage from './pages/ClientesPage'
import ProdutosPage from './pages/ProdutosPage'
import PedidosPage from './pages/PedidosPage'
import PedidosGraphQLPage from './pages/PedidosGraphQLPage'

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Navigate to="/pedidos-graphql" replace />} />
              <Route path="/clientes" element={<ClientesPage />} />
              <Route path="/produtos" element={<ProdutosPage />} />
              <Route path="/pedidos" element={<PedidosPage />} />
              <Route path="/pedidos-graphql" element={<PedidosGraphQLPage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ApolloProvider>
  )
}
