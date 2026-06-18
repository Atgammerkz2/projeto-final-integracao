# 📚 Documentação Completa — Projeto Final

> Sistema de gerenciamento de pedidos com integração assíncrona via RabbitMQ, API REST, GraphQL e interface React moderna.

---

## Sumário

1. [Visão Geral](#1-visão-geral)
2. [Arquitetura da Aplicação](#2-arquitetura-da-aplicação)
3. [Tecnologias Utilizadas](#3-tecnologias-utilizadas)
4. [Estrutura de Diretórios](#4-estrutura-de-diretórios)
5. [Configuração do Ambiente](#5-configuração-do-ambiente)
6. [Banco de Dados (PostgreSQL)](#6-banco-de-dados-postgresql)
7. [Módulos do Backend](#7-módulos-do-backend)
   - [Clientes](#71-módulo-clientes)
   - [Produtos](#72-módulo-produtos)
   - [Pedidos](#73-módulo-pedidos)
   - [RabbitMQ](#74-módulo-rabbitmq)
   - [GraphQL](#75-graphql)
   - [Exportação de Pedidos](#76-exportação-de-pedidos-message-translator)
8. [Padrões EIP Implementados](#8-padrões-eip-enterprise-integration-patterns)
9. [Frontend React](#9-frontend-react)
10. [Referência Completa de APIs](#10-referência-completa-de-apis)
11. [Testes Manuais e Conferência de Resultados](#11-testes-manuais-e-conferência-de-resultados)

---

## 1. Visão Geral

Este projeto é um sistema completo de back-office para gerenciamento de pedidos, construído como demonstração de conceitos avançados de arquitetura de software. Ele combina:

- **API REST** (NestJS) para operações CRUD de Clientes, Produtos e Pedidos.
- **GraphQL** (Apollo Server) para consultas consolidadas e com relacionamentos.
- **Mensageria Assíncrona** (RabbitMQ + amqplib) com o padrão **Content-Based Router** para rotear pedidos em filas diferentes baseando-se no conteúdo da mensagem.
- **Pipeline de Consumers** no backend: uma única assinatura RabbitMQ no `EstoqueConsumer`, seguida de etapas sequenciais de faturamento e notificação.
- **Exportação de Dados** (JSON/XML) via o padrão **Message Translator**.
- **Frontend React** (Vite + TypeScript) com CRUD completo, design premium e integração GraphQL via Apollo Client.

---

## 2. Arquitetura da Aplicação

```
┌──────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React/Vite)                        │
│  :5173  │ /clientes │ /produtos │ /pedidos │ /pedidos-graphql        │
└────────────────────────────┬─────────────────────────────────────────┘
                             │ HTTP Proxy → :3000
                             │
┌────────────────────────────▼─────────────────────────────────────────┐
│                     BACKEND (NestJS - :3000)                         │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────────┐  │
│  │  REST API    │  │   GraphQL    │  │ Exportação (EIP Translator)│  │
│  │  /clientes   │  │  /graphql    │  │  /pedidos/:id/exportar     │  │
│  │  /produtos   │  │  Query:      │  │  ?formato=json|xml         │  │
│  │  /pedidos    │  │    pedidos   │  └────────────────────────────┘  │
│  └──────────────┘  │    pedido    │                                  │
│                    │  Mutation:   │                                  │
│                    │   criarPedido│                                  │
│                    └──────────────┘                                  │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │              Content-Based Router (EIP)                        │  │
│  │    valor > R$ 1000 OU urgente=true  →  pedidos.prioritaria     │  │
│  │    caso contrário                   →  pedidos.normal          │  │
│  └────────────────────────────────────────────────────────────────┘  │
└───────────────────────────┬──────────────────────────────────────────┘
                            │ AMQP publish
                            ▼
┌───────────────────────────────────────────────────────────────────┐
│                    RabbitMQ (:5672 / UI: :15672)                  │
│                                                                   │
│   ┌────────────────────┐     ┌────────────────────────────────┐   │
│   │  pedidos.normal    │     │    pedidos.prioritaria         │   │
│   └────────┬───────────┘     └──────────────┬─────────────────┘   │
└────────────┼────────────────────────────────┼─────────────────────┘
             │ AMQP consume                   │ AMQP consume       |
             └──────────────────────┬──────────────────────────────┘
                                    ▼
┌──────────────────────────────────────────────────────────────────┐
│         Pipeline de Consumers (mesmo processo NestJS)            │
│                                                                  │
│  EstoqueConsumer (único subscriber das filas)                    │
│      │                                                           │
│      ├─ Etapa 1: baixa de estoque (transação + lock)             │
│      ├─ Etapa 2: FaturamentoConsumer.processar()                 │
│      └─ Etapa 3: NotificacoesConsumer.processar()                │
│                                                                  │
│  Ao fim: marca Pedido como FINALIZADO e faz ack da mensagem      │
└──────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌──────────────────────────────────────────────────────────────────┐
│             PostgreSQL (:5433)   banco: app_db                   │
│                                                                  │
│   Cliente ──────────── Pedido ──────────── ItemPedido            │
│      (1)               (N)                    (N)                │
│                                             Produto (N)          │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. Tecnologias Utilizadas

### Backend

| Tecnologia | Versão | Papel |
|---|---|---|
| **Node.js** | ≥ 18 | Runtime JavaScript no servidor |
| **NestJS** | ^10 | Framework de backend com IoC e módulos |
| **TypeScript** | ^5.7 | Tipagem estática |
| **TypeORM** | ^0.3 | ORM para PostgreSQL |
| **PostgreSQL** | 16 (Docker) | Banco de dados relacional |
| **amqplib** | ^2.0 | Cliente AMQP para comunicação com RabbitMQ |
| **RabbitMQ** | 3-management | Broker de mensagens |
| **@nestjs/graphql** | ^12 | Integração GraphQL com NestJS (code-first) |
| **@apollo/server** | ^4 | Servidor GraphQL |
| **graphql** | ^16 | Runtime GraphQL |
| **xml2js** | ^0.6 | Conversão de objetos JS para XML (Message Translator) |
| **@nestjs/config** | ^3 | Gerenciamento de variáveis de ambiente |
| **Docker / Docker Compose** | - | Containerização dos serviços de infraestrutura |

### Frontend

| Tecnologia | Versão | Papel |
|---|---|---|
| **React** | ^19 | Biblioteca UI declarativa |
| **Vite** | ^8 | Bundler e dev server ultrarrápido |
| **TypeScript** | ~6.0 | Tipagem estática no frontend |
| **react-router-dom** | ^7 | Roteamento SPA no lado do cliente |
| **@apollo/client** | ^4 | Cliente GraphQL com cache inteligente |
| **Vanilla CSS** | - | Estilização com design system customizado |

---

## 4. Estrutura de Diretórios

```
projeto-final/
├── docker-compose.yml          # Infra: PostgreSQL + RabbitMQ
├── init.sql                    # DDL do banco: criação das tabelas
├── .env.example                # Variáveis de ambiente (modelo)
├── package.json                # Dependências do backend
├── tsconfig.json               # Configuração TypeScript
│
├── src/                        # Código-fonte do backend (NestJS)
│   ├── main.ts                 # Ponto de entrada: bootstrap da aplicação
│   ├── app.module.ts           # Módulo raiz: TypeORM, GraphQL, ConfigModule
│   ├── schema.gql              # Schema GraphQL gerado automaticamente (code-first)
│   │
│   ├── clientes/               # Módulo de Clientes
│   │   ├── cliente.entity.ts   # Entidade TypeORM (tabela "Cliente")
│   │   ├── clientes.module.ts  # Módulo NestJS
│   │   ├── clientes.controller.ts  # REST: GET/POST/PUT/DELETE /clientes
│   │   ├── clientes.service.ts # Lógica de negócio: CRUD
│   │   ├── dto/
│   │   │   ├── create-cliente.dto.ts
│   │   │   └── update-cliente.dto.ts
│   │   └── graphql/            # Types GraphQL do cliente
│   │
│   ├── produtos/               # Módulo de Produtos
│   │   ├── produto.entity.ts   # Entidade TypeORM (tabela "Produto")
│   │   ├── produtos.module.ts
│   │   ├── produtos.controller.ts  # REST: GET/POST/PUT/DELETE /produtos
│   │   ├── produtos.service.ts
│   │   ├── dto/
│   │   │   ├── create-produto.dto.ts
│   │   │   └── update-produto.dto.ts
│   │   └── graphql/
│   │
│   ├── pedidos/                # Módulo de Pedidos
│   │   ├── pedido.entity.ts    # Entidade TypeORM (tabela "Pedido")
│   │   ├── item-pedido.entity.ts # Entidade (tabela "ItemPedido")
│   │   ├── pedidos.module.ts
│   │   ├── pedidos.controller.ts  # REST: GET/POST /pedidos
│   │   ├── pedidos.service.ts  # Cria pedido + itens + publica no RabbitMQ
│   │   ├── dto/
│   │   │   └── create-pedido.dto.ts
│   │   ├── graphql/            # Resolver, Types e Inputs GraphQL
│   │   └── exportacao/         # Padrão EIP: Message Translator
│   │       ├── exportacao-pedidos.controller.ts
│   │       ├── exportacao-pedidos.service.ts
│   │       ├── message-translator.service.ts   # JSON ↔ XML
│   │       └── pedido-exportacao.dto.ts
│   │
│   └── rabbitmq/               # Módulo de Mensageria
│       ├── rabbitmq.module.ts
│       ├── rabbitmq.service.ts # Gerenciamento de conexão e canais AMQP
│       ├── pedido.router.ts    # EIP Content-Based Router
│       ├── pedido-criado.payload.ts  # Interface do payload da mensagem
│       ├── queue-names.ts      # Constantes dos nomes das filas
│       └── consumers/
│           ├── faturamento.consumer.ts   # Worker: simula NF-e
│           ├── notificacoes.consumer.ts  # Worker: simula e-mail
│           └── estoque.consumer.ts       # Worker: baixa real no estoque (DB)
│
└── frontend/                   # Aplicação React (Vite + TypeScript)
    ├── vite.config.ts          # Proxy /api → :3000 e /graphql → :3000
    ├── index.html
    └── src/
        ├── main.tsx            # Ponto de entrada React
        ├── App.tsx             # Router + ApolloProvider + Layout
        ├── index.css           # Design system completo (tokens CSS, componentes)
        ├── apollo/
        │   └── client.ts       # Configuração do Apollo Client
        ├── components/
        │   └── Sidebar.tsx     # Navegação lateral
        └── pages/
            ├── ClientesPage.tsx      # CRUD completo de clientes
            ├── ProdutosPage.tsx      # CRUD completo de produtos
            ├── PedidosPage.tsx       # Criação de pedidos com itens
            └── PedidosGraphQLPage.tsx # Consulta de pedidos via GraphQL
```

---

## 5. Configuração do Ambiente

### Pré-requisitos

- **Node.js** ≥ 18
- **npm** ≥ 9
- **Docker Desktop** com Docker Compose

### Passo a Passo para Primeira Execução

**1. Clonar/abrir o projeto**
```bash
cd projeto-final
```

**2. Configurar variáveis de ambiente (backend)**

Copie o arquivo de exemplo e ajuste se necessário:
```bash
copy .env.example .env
```

Conteúdo padrão do `.env`:
```env
PORT=3000
DB_HOST=localhost
DB_PORT=5433
DB_USERNAME=app_user
DB_PASSWORD=app_password
DB_DATABASE=app_db
RABBITMQ_URL=amqp://app_user:app_password@localhost:5672/
```

**3. Subir a infraestrutura (PostgreSQL + RabbitMQ)**
```bash
docker-compose up -d
```

Aguarde alguns segundos para que o PostgreSQL inicialize e execute o `init.sql` automaticamente, criando todas as tabelas.

> Observação: em ambientes com volume de banco já existente, o backend aplica migrações automaticamente na inicialização (`migrationsRun: true`) para manter o schema compatível.

**4. Instalar dependências do backend**
```bash
npm install
```

**5. Iniciar o backend em modo desenvolvimento**
```bash
npm run start:dev
```

O servidor iniciará na porta `3000`. O NestJS exibirá logs de inicialização dos consumers RabbitMQ.

**6. Instalar dependências do frontend**
```bash
cd frontend
npm install
```

**7. Iniciar o frontend**
```bash
npm run dev
```

O frontend estará disponível em `http://localhost:5173`.

---

## 6. Banco de Dados (PostgreSQL)

### Conexão

| Parâmetro | Valor |
|---|---|
| Host | `localhost` |
| Porta | `5433` (mapeada para a 5432 interna) |
| Banco | `app_db` |
| Usuário | `app_user` |
| Senha | `app_password` |

### Tabelas

#### `Cliente`

| Coluna | Tipo | Descrição |
|---|---|---|
| `id_cliente` | `BIGINT` (PK, auto) | Identificador único |
| `nome` | `VARCHAR(150)` NOT NULL | Nome completo |
| `email` | `VARCHAR(255)` NOT NULL UNIQUE | E-mail (único) |
| `documento` | `VARCHAR(20)` UNIQUE | CPF ou CNPJ |
| `telefone` | `VARCHAR(20)` | Telefone |
| `created_at` | `TIMESTAMPTZ` | Data de criação (automática) |

#### `Produto`

| Coluna | Tipo | Descrição |
|---|---|---|
| `id_produto` | `BIGINT` (PK, auto) | Identificador único |
| `nome` | `VARCHAR(150)` NOT NULL | Nome do produto |
| `descricao` | `TEXT` | Descrição detalhada |
| `preco` | `NUMERIC(12,2)` NOT NULL ≥ 0 | Preço de venda |
| `estoque` | `INTEGER` NOT NULL ≥ 0 | Quantidade em estoque |
| `created_at` | `TIMESTAMPTZ` | Data de criação |

#### `Pedido`

| Coluna | Tipo | Descrição |
|---|---|---|
| `id_pedido` | `BIGINT` (PK, auto) | Identificador único |
| `id_cliente` | `BIGINT` (FK → Cliente) | Cliente do pedido |
| `data_pedido` | `TIMESTAMPTZ` | Data/hora do pedido |
| `status` | `VARCHAR(30)` | Ex.: `ABERTO`, `FINALIZADO` |
| `observacao` | `TEXT` | Observação opcional |
| `valor` | `NUMERIC(12,2)` | Valor informado/calculado do pedido |

#### `ItemPedido`

| Coluna | Tipo | Descrição |
|---|---|---|
| `id_item_pedido` | `BIGINT` (PK, auto) | Identificador único |
| `id_pedido` | `BIGINT` (FK → Pedido) | Pedido ao qual pertence |
| `id_produto` | `BIGINT` (FK → Produto) | Produto do item |
| `quantidade` | `INTEGER` > 0 | Quantidade pedida |
| `preco_unitario` | `NUMERIC(12,2)` | Preço na hora da compra |

### Relacionamentos

```
Cliente (1) ──── (N) Pedido (1) ──── (N) ItemPedido (N) ──── (1) Produto
```

### Índices

- `idx_pedido_id_cliente` — acelera consultas de pedidos por cliente
- `idx_itempedido_id_pedido` — acelera carregamento de itens de um pedido
- `idx_itempedido_id_produto` — acelera busca de itens por produto

---

## 7. Módulos do Backend

### 7.1 Módulo Clientes

Responsável pelo cadastro e gerenciamento de clientes.

**Entidade:** `Cliente` → tabela `"Cliente"`

**Endpoints REST:**

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/clientes` | Lista todos os clientes (ordenado por ID) |
| `GET` | `/clientes/:id` | Retorna um cliente por ID |
| `POST` | `/clientes` | Cria um novo cliente |
| `PUT` | `/clientes/:id` | Atualiza dados de um cliente |
| `DELETE` | `/clientes/:id` | Remove um cliente |

**Payload de criação (POST):**
```json
{
  "nome": "João da Silva",
  "email": "joao@email.com",
  "documento": "123.456.789-00",
  "telefone": "(11) 99999-9999"
}
```
> `nome` e `email` são obrigatórios. `documento` e `telefone` são opcionais.

**Payload de atualização (PUT):**
```json
{
  "nome": "João Silva Santos",
  "telefone": "(11) 88888-8888"
}
```
> Todos os campos são opcionais — apenas os enviados serão atualizados.

---

### 7.2 Módulo Produtos

Responsável pelo catálogo de produtos.

**Entidade:** `Produto` → tabela `"Produto"`

**Endpoints REST:**

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/produtos` | Lista todos os produtos |
| `GET` | `/produtos/:id` | Retorna um produto por ID |
| `POST` | `/produtos` | Cria um novo produto |
| `PUT` | `/produtos/:id` | Atualiza dados de um produto |
| `DELETE` | `/produtos/:id` | Remove um produto |

**Payload de criação (POST):**
```json
{
  "nome": "Notebook Dell XPS 13",
  "descricao": "Notebook ultrabook com tela OLED",
  "preco": 5999.90,
  "estoque": 10
}
```
> `nome` e `preco` são obrigatórios.

---

### 7.3 Módulo Pedidos

Coração do sistema. Gerencia a criação de pedidos, seus itens e dispara a mensagem para o RabbitMQ.

**Entidades:** `Pedido` e `ItemPedido`

**Endpoints REST:**

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/pedidos` | Lista todos os pedidos |
| `GET` | `/pedidos/:id` | Retorna um pedido por ID |
| `POST` | `/pedidos` | Cria um novo pedido com itens |
| `GET` | `/pedidos/:id/exportar?formato=json` | Exporta pedido em JSON |
| `GET` | `/pedidos/:id/exportar?formato=xml` | Exporta pedido em XML |

**Payload de criação (POST):**
```json
{
  "idCliente": "1",
  "status": "ABERTO",
  "observacao": "Entrega urgente",
  "urgente": false,
  "valor": 1500.00,
  "itens": [
    { "idProduto": "1", "quantidade": 2 },
    { "idProduto": "3", "quantidade": 1 }
  ]
}
```

**Fluxo interno de criação:**
1. Valida que o cliente existe
2. Cria o registro de `Pedido` no banco
3. Para cada item: valida o produto, captura o preço atual e salva o `ItemPedido`
4. Calcula o valor total (se não informado) com base nos itens
5. Publica a mensagem no RabbitMQ via **Content-Based Router**

---

### 7.4 Módulo RabbitMQ

#### Conexão e Configuração

O `RabbitMQService` gerencia a conexão via `RABBITMQ_URL` (do `.env`). A conexão usa uma estratégia de `connectionPromise` cacheada com tentativas automáticas de reconexão.

**Configurações Docker:**

| Parâmetro | Valor |
|---|---|
| Usuário | `app_user` |
| Senha | `app_password` |
| Porta AMQP | `5672` |
| Porta Management UI | `15672` |
| Vhost | `/` |

#### Filas

| Nome da Fila | Constante | Uso |
|---|---|---|
| `pedidos.normal` | `QUEUES.PEDIDOS_NORMAL` | Pedidos com valor ≤ R$ 1.000 e sem flag urgente |
| `pedidos.prioritaria` | `QUEUES.PEDIDOS_PRIORITARIA` | Pedidos com valor > R$ 1.000 OU `urgente=true` |

Ambas as filas são declaradas como `durable: true` (sobrevivem a reinicializações do broker).

#### Payload da Mensagem

```typescript
interface PedidoCriadoPayload {
  pedidoId: string;
  clienteId: string;
  valor: number;
  urgente?: boolean;
  itens?: { produtoId: string; quantidade: number; precoUnitario: number }[];
}
```

#### Workers / Consumers

Arquitetura atual dos consumers:
- Apenas o `EstoqueConsumer` consome diretamente as filas `pedidos.normal` e `pedidos.prioritaria`.
- `FaturamentoConsumer` e `NotificacoesConsumer` não assinam fila; eles são etapas internas chamadas sequencialmente pelo `EstoqueConsumer`.
- A mensagem só recebe `ack` após as 3 etapas concluírem com sucesso; em falha, ocorre `nack` com requeue.

**FaturamentoConsumer**
- Não escuta filas diretamente
- É invocado como **Etapa 2** do pipeline (`processar`)
- Simula emissão de Nota Fiscal Eletrônica com latência de 200–600ms (I/O simulado)
- Gera número de NF aleatório e chave de acesso
- Logs nos terminais com NF# e chave de acesso

**NotificacoesConsumer**
- Não escuta filas diretamente
- É invocado como **Etapa 3** do pipeline (`processar`)
- Registra log estruturado do evento (pedido, cliente, valor, data)
- Simula envio de e-mail de confirmação com latência de 100–400ms
- Gera protocolo de confirmação

**EstoqueConsumer**
- Escuta: `pedidos.prioritaria` e `pedidos.normal`
- `PREFETCH`: 1 (serializado — evita race conditions em estoque)
- Aplica delay observável de **5 segundos** antes do processamento para acompanhamento em console
- **Operação real no banco de dados**: baixa o estoque de cada produto do pedido dentro de uma **transação atômica com lock pessimista** (`pessimistic_write`)
- Após a baixa, orquestra `FaturamentoConsumer` e `NotificacoesConsumer` em sequência
- Ao final, marca o pedido como `FINALIZADO`
- Se alguma etapa falhar, a mensagem é reenfileirada (`nack` com requeue)

---

### 7.5 GraphQL

Implementado com a abordagem **code-first**: os tipos GraphQL são derivados automaticamente dos decorators TypeScript, gerando o arquivo `src/schema.gql`.

**Endpoint:** `POST /graphql` (também aceita `GET` para instrospection)

**Schema gerado:**

```graphql
type Query {
  pedidos: [PedidoType!]!         # Lista todos os pedidos consolidados
  pedido(id: ID!): PedidoType     # Busca pedido por ID
}

type Mutation {
  criarPedido(input: CriarPedidoInput!): PedidoType!  # Cria pedido
}

type PedidoType {
  id: ID!
  cliente: ClienteType!
  dataPedido: DateTime!
  status: String!
  observacao: String
  itens: [ItemPedidoType!]!
  valorTotal: Float!
}

type ItemPedidoType {
  id: ID!
  quantidade: Int!
  precoUnitario: Float!
  subtotal: Float!
  produto: ProdutoType!
}

type ClienteType {
  id: ID!
  nome: String!
  email: String!
  documento: String
  telefone: String
}

type ProdutoType {
  id: ID!
  nome: String!
  descricao: String
  preco: Float!
  estoque: Int!
}
```

---

### 7.6 Exportação de Pedidos (Message Translator)

Implementa o padrão EIP **Message Translator**: converte a representação interna (entidade do banco) para um formato canônico neutro (`PedidoExportacaoDto`) e depois traduz para o formato solicitado.

**Rota:** `GET /pedidos/:id/exportar?formato=json|xml`

**Resposta JSON** (`Content-Type: application/json`):
```json
{
  "pedido": {
    "id": "1",
    "status": "ABERTO",
    "dataPedido": "2026-06-17T00:00:00.000Z",
    "observacao": null,
    "valorTotal": 1500.00,
    "cliente": { "id": "1", "nome": "João da Silva", "email": "joao@email.com" },
    "itens": [
      { "idProduto": "1", "nomeProduto": "Notebook", "quantidade": 1, "precoUnitario": 1500.00, "subtotal": 1500.00 }
    ]
  }
}
```

**Resposta XML** (`Content-Type: application/xml`):
```xml
<?xml version="1.0" encoding="UTF-8"?>
<pedido>
  <id>1</id>
  <status>ABERTO</status>
  ...
</pedido>
```

O arquivo é retornado com o header `Content-Disposition: attachment; filename="pedido-{id}.{formato}"`.

---

## 8. Padrões EIP (Enterprise Integration Patterns)

| Padrão | Localização | Descrição |
|---|---|---|
| **Content-Based Router** | `src/rabbitmq/pedido.router.ts` | Inspeciona o payload do pedido e roteia para `pedidos.prioritaria` ou `pedidos.normal` com base no valor e na flag `urgente` |
| **Message Translator** | `src/pedidos/exportacao/message-translator.service.ts` | Converte a representação canônica do pedido para JSON ou XML conforme solicitado |
| **Publisher / Consumer** | `rabbitmq.service.ts` + `consumers/*.consumer.ts` | Desacopla a criação do pedido do seu processamento downstream |
| **Processamento em Pipeline** | `src/rabbitmq/consumers/estoque.consumer.ts` | Orquestra etapas sequenciais de estoque → faturamento → notificações antes do `ack` |

---

## 9. Frontend React

### Roteamento

| URL | Componente | Descrição |
|---|---|---|
| `/` | Redireciona para `/pedidos-graphql` | - |
| `/clientes` | `ClientesPage` | CRUD completo de clientes |
| `/produtos` | `ProdutosPage` | CRUD completo de produtos |
| `/pedidos` | `PedidosPage` | Criação de pedido com seleção de itens |
| `/pedidos-graphql` | `PedidosGraphQLPage` | Consulta consolidada de pedidos via GraphQL |

### Proxy Vite

O Vite (`vite.config.ts`) configura dois proxies para o desenvolvimento:

- Requisições para `/api/*` → `http://localhost:3000` (prefixo `/api` removido)
  - Ex: `/api/clientes` → `GET http://localhost:3000/clientes`
- Requisições para `/graphql` → `http://localhost:3000/graphql`

### Apollo Client

Configurado para apontar para `/graphql` (que é redirecionado pelo Vite proxy para o backend). O cliente usa cache `InMemoryCache` padrão.

### Páginas

**`ClientesPage`** (`/clientes`)
- Carrega e exibe todos os clientes em uma tabela ao montar
- Botão "Novo Cliente" abre um modal com formulário de criação
- Botão ✏️ (editar) por linha abre o mesmo modal pré-preenchido para edição
- Botão 🗑️ (excluir) por linha apresenta confirmação e remove o cliente

**`ProdutosPage`** (`/produtos`)
- Funcionamento idêntico ao de clientes
- Exibe: ID, Nome, Descrição, Preço (formatado R$), Estoque

**`PedidosPage`** (`/pedidos`)
- Carrega lista de clientes e produtos da API ao montar
- Select de cliente substituiu o antigo campo de texto (ID)
- Seção "Itens do Pedido": seletor de produto + campo de quantidade + botão "Add"
- Tabela interativa de itens adicionados com subtotal por linha e botão de remoção
- Campo "Valor Total" atualizado automaticamente à medida que itens são adicionados
- Painel lateral com informações sobre o Content-Based Router
- Após criação: painel de resultado com ID do pedido, status e fila de destino

**`PedidosGraphQLPage`** (`/pedidos-graphql`)
- Usa `useQuery` do Apollo Client para executar a query `pedidos`
- Exibe tabela consolidada: ID, Cliente, Data, Status, Valor Total, nº de Itens
- Coluna de itens expansível (hover) mostrando detalhes de cada produto
- Mutation `criarPedido` disponível via formulário lateral

---

## 10. Referência Completa de APIs

### REST API (Base URL: `http://localhost:3000`)

#### Clientes

```http
GET    /clientes              → { data: Cliente[] }
GET    /clientes/:id          → { data: Cliente }
POST   /clientes              → 201 { data: Cliente }
PUT    /clientes/:id          → { data: Cliente }
DELETE /clientes/:id          → 204 No Content
```

#### Produtos

```http
GET    /produtos              → { data: Produto[] }
GET    /produtos/:id          → { data: Produto }
POST   /produtos              → 201 { data: Produto }
PUT    /produtos/:id          → { data: Produto }
DELETE /produtos/:id          → 204 No Content
```

#### Pedidos

```http
GET    /pedidos               → { data: Pedido[] }
GET    /pedidos/:id           → { data: Pedido }
POST   /pedidos               → 201 { data: Pedido }
GET    /pedidos/:id/exportar?formato=json  → application/json (download)
GET    /pedidos/:id/exportar?formato=xml   → application/xml (download)
```

### GraphQL API (`POST /graphql`)

#### Query — Listar todos os pedidos
```graphql
query {
  pedidos {
    id
    status
    dataPedido
    valorTotal
    cliente {
      id
      nome
      email
    }
    itens {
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
```

#### Query — Buscar pedido por ID
```graphql
query {
  pedido(id: "1") {
    id
    status
    valorTotal
    cliente { nome }
    itens { quantidade produto { nome } }
  }
}
```

#### Mutation — Criar pedido
```graphql
mutation {
  criarPedido(input: {
    idCliente: "1"
    valor: 1500.00
    status: "ABERTO"
    urgente: false
    observacao: "Entrega prioritária"
  }) {
    id
    status
    dataPedido
  }
}
```

---

## 11. Testes Manuais e Conferência de Resultados

> **Pré-condição**: Todos os serviços estão rodando (Docker + Backend + Frontend).

---

### Teste 1 — Cadastro de Cliente

**Via Frontend:**
1. Acesse `http://localhost:5173/clientes`
2. Clique em "➕ Novo Cliente"
3. Preencha: Nome = `João Silva`, E-mail = `joao@email.com`
4. Clique em "Salvar"

**Verificar resultado:**
- A tabela deve exibir o cliente recém-criado com seu ID
- Execute via terminal para confirmar no banco:
```bash
docker exec -it projeto-final-postgres psql -U app_user -d app_db -c "SELECT * FROM \"Cliente\";"
```

**Via cURL:**
```bash
curl -X POST http://localhost:3000/clientes \
  -H "Content-Type: application/json" \
  -d '{"nome":"Maria Souza","email":"maria@email.com","documento":"987.654.321-00"}'
```

---

### Teste 2 — Cadastro de Produto

**Via Frontend:**
1. Acesse `http://localhost:5173/produtos`
2. Clique em "➕ Novo Produto"
3. Preencha: Nome = `Notebook Dell XPS`, Preço = `5999.90`, Estoque = `5`
4. Clique em "Salvar"

**Verificar resultado:**
```bash
docker exec -it projeto-final-postgres psql -U app_user -d app_db -c "SELECT * FROM \"Produto\";"
```

---

### Teste 3 — Criação de Pedido (Fila Normal)

**Via Frontend:**
1. Acesse `http://localhost:5173/pedidos`
2. Selecione o cliente criado no Teste 1
3. Adicione 1 unidade do produto criado (mas **não marque urgente** e deixe o valor calculado ≤ R$ 1.000)
4. Clique em "🛒 Criar Pedido"

**Verificar resultado:**
- O painel lateral exibirá "📬 Fila Normal"
- No terminal do backend (onde `npm run start:dev` está rodando), você verá:
  ```
  [CBR] Pedido #X roteado → "pedidos.normal"
  [Estoque][NORMAL] ⏸  Aguardando 5s antes de processar Pedido #X...
  [Estoque][NORMAL] ⏳ Processando baixa de estoque...
  [Estoque][NORMAL] ✅ Baixa de estoque concluída para Pedido #X
  [Pipeline][NORMAL] ▶ Etapa 2 – Faturamento
  [Faturamento][NORMAL] ⏳ Gerando nota fiscal para Pedido #X...
  [Faturamento][NORMAL] ✅ Nota Fiscal emitida com sucesso!
  [Pipeline][NORMAL] ▶ Etapa 3 – Notificações
  [Notificações][NORMAL] 📋 Evento recebido: Pedido #X...
  [Notificações][NORMAL] ✅ E-mail enviado com sucesso!
  [Estoque][NORMAL] 🏁 Pedido #X marcado como FINALIZADO
  ```

**Verificar estoque no banco:**
```bash
docker exec -it projeto-final-postgres psql -U app_user -d app_db -c "SELECT id_produto, nome, estoque FROM \"Produto\";"
```
O estoque do produto deve ter diminuído.

---

### Teste 4 — Criação de Pedido (Fila Prioritária por Valor)

**Via cURL:**
```bash
curl -X POST http://localhost:3000/pedidos \
  -H "Content-Type: application/json" \
  -d '{
    "idCliente": "1",
    "valor": 1500.00,
    "urgente": false,
    "status": "ABERTO",
    "itens": [
      { "idProduto": "1", "quantidade": 1 }
    ]
  }'
```

**Verificar:** No terminal do backend, o log deve mostrar o roteamento e a sequência completa do pipeline:
```
[CBR] Pedido #X roteado → "pedidos.prioritaria"
Motivo: valor R$ 1500.00 > limite R$ 1000.00
[Estoque][PRIORITÁRIA] ⏸  Aguardando 5s antes de processar Pedido #X...
[Estoque][PRIORITÁRIA] ⏳ Processando baixa de estoque...
[Estoque][PRIORITÁRIA] ✅ Baixa de estoque concluída para Pedido #X
[Pipeline][PRIORITÁRIA] ▶ Etapa 2 – Faturamento
[Faturamento][PRIORITÁRIA] ⏳ Gerando nota fiscal para Pedido #X...
[Faturamento][PRIORITÁRIA] ✅ Nota Fiscal emitida com sucesso!
[Pipeline][PRIORITÁRIA] ▶ Etapa 3 – Notificações
[Notificações][PRIORITÁRIA] 📋 Evento recebido: Pedido #X...
[Notificações][PRIORITÁRIA] ✅ E-mail enviado com sucesso!
[Estoque][PRIORITÁRIA] 🏁 Pedido #X marcado como FINALIZADO
```

---

### Teste 5 — Criação de Pedido (Fila Prioritária por Flag Urgente)

```bash
curl -X POST http://localhost:3000/pedidos \
  -H "Content-Type: application/json" \
  -d '{
    "idCliente": "1",
    "valor": 50.00,
    "urgente": true,
    "status": "ABERTO",
    "itens": [
      { "idProduto": "1", "quantidade": 1 }
    ]
  }'
```

**Verificar:** Mesmo com valor baixo, o log mostrará a regra de urgência e a mesma cadeia sequencial:
```
[CBR] Pedido #X roteado → "pedidos.prioritaria"
Motivo: flag urgente=true
[Estoque][PRIORITÁRIA] ⏸  Aguardando 5s antes de processar Pedido #X...
[Estoque][PRIORITÁRIA] ⏳ Processando baixa de estoque...
[Estoque][PRIORITÁRIA] ✅ Baixa de estoque concluída para Pedido #X
[Pipeline][PRIORITÁRIA] ▶ Etapa 2 – Faturamento
[Faturamento][PRIORITÁRIA] ⏳ Gerando nota fiscal para Pedido #X...
[Faturamento][PRIORITÁRIA] ✅ Nota Fiscal emitida com sucesso!
[Pipeline][PRIORITÁRIA] ▶ Etapa 3 – Notificações
[Notificações][PRIORITÁRIA] 📋 Evento recebido: Pedido #X...
[Notificações][PRIORITÁRIA] ✅ E-mail enviado com sucesso!
[Estoque][PRIORITÁRIA] 🏁 Pedido #X marcado como FINALIZADO
```

---

### Teste 6 — Editar e Excluir Cliente/Produto

**Editar:**
1. Em `/clientes`, clique no botão ✏️ da linha do cliente
2. Altere o nome
3. Clique em "Salvar" — a tabela deve refletir a mudança imediatamente

**Excluir:**
1. Clique no botão 🗑️
2. Confirme a exclusão na caixa de diálogo
3. A linha deve desaparecer da tabela

**Verificar via banco:**
```bash
docker exec -it projeto-final-postgres psql -U app_user -d app_db -c "SELECT * FROM \"Cliente\";"
```

---

### Teste 7 — Consulta GraphQL

**Via Frontend:**
1. Acesse `http://localhost:5173/pedidos-graphql`
2. A tabela será carregada automaticamente com todos os pedidos criados
3. Passe o mouse sobre a coluna de itens para ver o popover com detalhes

**Via cURL (raw GraphQL):**
```bash
curl -X POST http://localhost:3000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ pedidos { id status valorTotal cliente { nome } itens { quantidade produto { nome } } } }"}'
```

---

### Teste 8 — Exportação de Pedido

**Exportar em JSON:**
```bash
curl "http://localhost:3000/pedidos/1/exportar?formato=json"
```

**Exportar em XML:**
```bash
curl "http://localhost:3000/pedidos/1/exportar?formato=xml"
```

**Via navegador:** Acesse `http://localhost:3000/pedidos/1/exportar?formato=xml` — o browser fará o download automático de `pedido-1.xml`.

---

### Teste 9 — RabbitMQ Management UI

1. Acesse `http://localhost:15672`
2. Login: usuário `app_user`, senha `app_password`
3. Em **Queues**, você verá as filas `pedidos.normal` e `pedidos.prioritaria`
4. O campo **Ready** mostra mensagens aguardando processamento
5. O campo **Unacked** mostra mensagens sendo processadas
6. O gráfico de throughput mostra o histórico de publicações e consumo

---

### Teste 10 — Verificar Tabela de Itens no Banco

```bash
docker exec -it projeto-final-postgres psql -U app_user -d app_db -c "
SELECT 
  ip.id_item_pedido,
  ip.id_pedido,
  p.nome AS produto,
  ip.quantidade,
  ip.preco_unitario,
  (ip.quantidade * ip.preco_unitario) AS subtotal
FROM \"ItemPedido\" ip
JOIN \"Produto\" p ON p.id_produto = ip.id_produto
ORDER BY ip.id_pedido;
"
```

---

### Tabela de Verificação de Resultados

| Cenário | Como verificar |
|---|---|
| Cliente criado | `GET /clientes` ou tabela no frontend |
| Produto criado | `GET /produtos` ou tabela no frontend |
| Pedido roteado para fila correta | Logs do terminal do backend |
| Nota fiscal gerada | Logs do `FaturamentoConsumer` no terminal |
| E-mail enviado | Logs do `NotificacoesConsumer` no terminal |
| Estoque baixado | Query no banco ou coluna "Estoque" na página Produtos |
| Itens salvos no banco | Query na tabela `ItemPedido` |
| Exportação funcionando | `GET /pedidos/:id/exportar?formato=json|xml` |
| GraphQL retornando dados | Query em `/graphql` ou página `/pedidos-graphql` |
| Filas ativas no RabbitMQ | Management UI em `http://localhost:15672` |

---

## Comandos Úteis

```bash
# Subir infraestrutura
docker-compose up -d

# Parar infraestrutura
docker-compose down

# Ver logs do PostgreSQL
docker logs projeto-final-postgres

# Ver logs do RabbitMQ
docker logs projeto-final-rabbitmq

# Acessar o banco via psql
docker exec -it projeto-final-postgres psql -U app_user -d app_db

# Listar todas as tabelas do banco
docker exec -it projeto-final-postgres psql -U app_user -d app_db -c "\dt"

# Iniciar backend (modo desenvolvimento, com hot reload)
npm run start:dev

# Iniciar frontend
cd frontend && npm run dev

# Build de produção do backend
npm run build

# Build de produção do frontend
cd frontend && npm run build
```
