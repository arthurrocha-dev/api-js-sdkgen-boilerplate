
API backend construída com Clean Architecture, TypeScript e SDKgen.

## Arquitetura

Este projeto segue os princípios de **Clean Architecture** e **Código Limpo**, com o core da aplicação completamente desacoplado de bibliotecas externas.

### Estrutura de Diretórios

```
backend/
├── src/
│   ├── domain/                 # Camada de Domínio (regras de negócio)
│   │   ├── entities/          # Entidades de negócio
│   │   │   └── user.entity.ts
│   │   └── errors/            # Erros de domínio customizados
│   │       └── domain.error.ts
│   │
│   ├── application/           # Camada de Aplicação (casos de uso)
│   │   ├── interfaces/        # Interfaces/Contratos (Ports)
│   │   │   └── user-repository.interface.ts
│   │   ├── use-cases/         # Casos de uso da aplicação
│   │   │   └── get-user-by-id-use-case.ts
│   │   └── services/          # Serviços de aplicação
│   │       └── user.service.ts
│   │
│   ├── infra/                 # Camada de Infraestrutura (implementações técnicas)
│   │   ├── database/          # Configuração de banco de dados
│   │   │   ├── mysql.ts       # Conexão Knex com MySQL
│   │   │   └── types/         # Tipos TypeScript do banco
│   │   │       └── user.table.ts
│   │   ├── repositories/      # Implementação dos repositórios
│   │   │   └── user.repository.ts
│   │   ├── migrations/        # Migrations do Knex
│   │   │   └── 20260131153640_create_users_table.ts
│   │   └── seeds/             # Seeds para popular banco
│   │       └── users.ts
│   │
│   ├── presentation/          # Camada de Apresentação (controllers)
│   │   └── controllers/       # Controllers HTTP
│   │       ├── base.controller.ts
│   │       └── users.controller.ts
│   │
│   ├── main/                  # Composição e inicialização
│   │   └── factories/         # Factories para injeção de dependências
│   │       ├── index.ts
│   │       └── users.factory.ts
│   │
│   ├── generated/             # Código gerado automaticamente pelo SDKgen
│   │   └── contract.ts        # Contrato da API gerado
│   │
│   ├── schemas/               # Definições de schema SDKgen
│   │   └── users.sdkgen       # Schema de usuários
│   │
│   ├── api.ts                 # Configuração central da API
│   └── server.ts              # Entry point da aplicação
│
├── docker-compose.yml         # Orquestração de containers (MySQL)
├── knexfile.ts               # Configuração do Knex (migrations/seeds)
├── tsconfig.json             # Configuração TypeScript
├── tsconfig.build.json       # Configuração para build
├── jest.config.js            # Configuração de testes
├── eslint.config.js          # Configuração ESLint
├── package.json              # Dependências e scripts
└── README.md                 # Este arquivo
```

### Princípios Arquiteturais

#### 1. Separação de Camadas

As camadas seguem a regra de dependência: **as camadas internas não conhecem as externas**.

```
Domain (núcleo) ← Application ← Infrastructure
                              ← Presentation
```

#### 2. Domain (Domínio)

**Responsabilidade:** Regras de negócio puras, independentes de frameworks

**Características:**
- Não tem dependências externas
- Contém entidades, value objects e erros de domínio
- As entidades são criadas através de factory methods (`create`, `restore`)
- Métodos de domínio validam regras de negócio

**Exemplo:**
```typescript
// domain/entities/post.entity.ts
export class Post {
    static create(props: Omit<PostProps, "createdAt">): Post {
        return new Post({ ...props, createdAt: new Date() });
    }

    update(data: { title?: string }): void {
        if (this.isDeleted) {
            throw new Error("Cannot update a deleted post");
        }
        // regra de negócio aplicada
    }
}
```

#### 3. Application (Aplicação)

**Responsabilidade:** Orquestração de casos de uso

**Características:**
- Define interfaces (contratos) que a infraestrutura deve implementar
- Usa injeção de dependência via construtor
- Cada use case representa uma operação completa do sistema
- Use cases retornam DTOs simples (plain objects)

**Exemplo:**
```typescript
// application/use-cases/get-user-by-id-use-case.ts
export class GetUserByIdUseCase {
    constructor(private readonly userRepository: IUserRepository) {}

    async execute(input: GetUserByIdInput): Promise<GetUserByIdOutput> {
        const user = await this.userRepository.findById(input.id);
        if (!user) throw new Error("User not found");
        return { id: user.id, email: user.email, name: user.name, ... };
    }
}
```

**Interfaces (.interface.ts):**
- Arquivos `.interface.ts` definem **interfaces/contratos**
- Seguem o padrão de **Hexagonal Architecture (Ports & Adapters)**
- A aplicação depende da interface, não da implementação
- Localizadas em `application/interfaces/`

#### 4. Infrastructure (Infraestrutura)

**Responsabilidade:** Implementação de detalhes técnicos

**Características:**
- Implementa as interfaces definidas em `application/interfaces`
- Contém código específico de frameworks (Knex, MySQL, etc)
- Adapta dados externos para o formato do domínio

**Exemplo:**
```typescript
// infrastructure/repositories/post.repository.ts
export class PostRepositoryImpl implements PostRepository {
    constructor(private readonly db: Knex) {}

    async findById(id: string): Promise<Post | null> {
        const record = await this.db<PostRecord>("posts").where({ id }).first();
        return record ? this.toDomain(record) : null;
    }

    private toDomain(record: PostRecord): Post {
        // converte do formato do banco para entidade de domínio
    }
}
```

#### 5. Presentation (Apresentação)

**Responsabilidade:** Interface com o mundo externo (API REST, GraphQL, etc)

**Características:**
- Controllers conhecem o SDKgen e **auto-registram suas rotas**
- Orquestram chamadas aos use cases
- Tratam erros e transformam respostas para DTOs
- Recebem a instância da API no construtor e registram endpoints

**Exemplo:**
```typescript
// presentation/api/post.controller.ts
export class PostController {
    constructor(
        private readonly getPostUseCase: GetPostUseCase,
        private readonly apiInstance: typeof api
    ) {
        this.registerRoutes();
    }

    private registerRoutes(): void {
        this.apiInstance.fn.getPost = async (_ctx, { id }) => {
            return await this.getPost(id);
        };
    }

    private async getPost(id: string) {
        const result = await this.getPostUseCase.execute({ id });
        return { ...result, author: { name: result.authorName } };
    }
}
```

**Exceção arquitetural:**
- Controllers conhecem o SDKgen para ter melhor contrato com a API
- Isso cria acoplamento mas melhora a experiência de desenvolvimento
- Rotas são registradas automaticamente no construtor

#### 6. API (Configuração Central)

**Responsabilidade:** Centralizar configuração da API e registro de controllers

**Características:**
- Arquivo `api.ts` exporta instância única do SDKgen
- Registra todos os controllers em um único lugar
- Mantém `server.ts` limpo e focado apenas em inicialização
- Facilita visualizar quais controllers estão ativos

**Exemplo:**
```typescript
// src/api.ts
import { ApiConfig } from "./generated/api.js";
import { mysql } from "./infra/database/mysql.js";
import { PostFactory } from "./main/factories/post.factory.js";
import { UserFactory } from "./main/factories/user.factory.js";

export const api = new ApiConfig();

// Registrar todos os controllers
PostFactory.createController(mysql, api);
UserFactory.createController(mysql, api);
// ... adicione novos controllers aqui
```

#### 7. Main (Composição)

**Responsabilidade:** Montar todas as dependências

**Características:**
- Factories criam instâncias com todas as dependências
- Única camada que conhece todas as outras
- Ponto de entrada da aplicação

**Exemplo:**
```typescript
// main/factories/post.factory.ts
export class PostFactory {
    static createController(db: Knex, apiInstance: typeof api): PostController {
        const postRepository = new PostRepositoryImpl(db);
        const getPostUseCase = new GetPostUseCase(postRepository);
        return new PostController(getPostUseCase, apiInstance);
    }
}

// api.ts - Centraliza configuração da API e registro de controllers
import { ApiConfig } from "./generated/api.js";
import { mysql } from "./infra/database/mysql.js";
import { PostFactory } from "./main/factories/post.factory.js";

export const api = new ApiConfig();

// Registrar todos os controllers
PostFactory.createController(mysql, api);

// server.ts - Apenas inicia o servidor
import { SdkgenHttpServer } from "@sdkgen/node-runtime";
import { api } from "./api.js";

const server = new SdkgenHttpServer(api, {});
server.listen(PORT);
```

### Fluxo de Dados

```
Request (SDKgen)
    ↓
Controller (Presentation)
    ↓
Use Case (Application)
    ↓
Repository Interface (Port)
    ↓
Repository Implementation (Infrastructure)
    ↓
Database
```

## 🔄 Fluxo Detalhado de Requisição

Esta seção explica como uma requisição HTTP percorre todas as camadas da aplicação até retornar ao cliente.

### Exemplo Prático: GET /users/{id}

```
┌─────────────────────────────────────────────────────────────────┐
│                         Cliente HTTP                            │
│                    GET /users/123                               │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│ 1. SDKgen HTTP Server (server.ts)                              │
│    Responsabilidade: Receber requisição HTTP                   │
│                                                                 │
│    • Escuta na porta 8000                                      │
│    • Parseia headers, body, query params                       │
│    • Identifica rota: GET /users/{id} → fn.getUser             │
│    • Extrai parâmetro: id = "123"                              │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. API Config (api.ts)                                          │
│    Responsabilidade: Configuração central da API               │
│                                                                 │
│    • Mantém instância única do ApiConfig                       │
│    • Registra todos os controllers                             │
│    • Mapeia fn.getUser → UsersController.getUser               │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. Factory (users.factory.ts)                                   │
│    Responsabilidade: Injeção de Dependências                   │
│                                                                 │
│    const userRepository = new UserRepository(db);              │
│    const userService = new UserService(userRepository);        │
│    new UsersController(userService, api);                      │
│                                                                 │
│    • Cria todas as instâncias na ordem correta                 │
│    • Injeta dependências via construtor                        │
│    • Garante Dependency Inversion Principle                    │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. PRESENTATION - Controller (users.controller.ts)             │
│    Responsabilidade: Ponte entre HTTP e Lógica de Negócio     │
│                                                                 │
│    private async getUser(id: string) {                         │
│        const user = await this.userService.getUserById(id);    │
│        return { id: user.id, email: user.email, ... };         │
│    }                                                            │
│                                                                 │
│    ✓ Valida parâmetros de entrada                              │
│    ✓ Chama UserService.getUserById(id)                         │
│    ✓ Trata erros (EntityNotFoundError → HTTP 404)              │
│    ✓ Formata resposta como JSON (DTO)                          │
│    ✗ NÃO contém lógica de negócio                              │
│    ✗ NÃO acessa banco de dados diretamente                     │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│ 5. APPLICATION - Service (user.service.ts)                     │
│    Responsabilidade: Orquestração de Casos de Uso              │
│                                                                 │
│    async getUserById(id: string) {                             │
│        return this.getUserByIdUseCase.execute({ id });         │
│    }                                                            │
│                                                                 │
│    ✓ Orquestra múltiplos casos de uso                          │
│    ✓ Aplica validações de alto nível                           │
│    ✓ Coordena transações complexas (quando necessário)         │
│    ✗ NÃO conhece HTTP                                          │
│    ✗ NÃO conhece banco de dados                                │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│ 6. APPLICATION - Use Case (get-user-by-id-use-case.ts)        │
│    Responsabilidade: Lógica de Negócio Específica             │
│                                                                 │
│    async execute(input: GetUserByIdInput) {                    │
│        const user = await this.userRepository.findById(id);    │
│        if (!user) throw new EntityNotFoundError();             │
│        if (user.isDeleted) throw new EntityNotFoundError();    │
│        return { id: user.id, email: user.email, ... };         │
│    }                                                            │
│                                                                 │
│    ✓ Implementa regra: "buscar usuário por ID"                 │
│    ✓ Aplica regras: usuário deve existir e não estar deletado  │
│    ✓ Retorna dados formatados (Output)                         │
│    ✗ NÃO conhece implementação do repositório                  │
│    ✗ NÃO conhece SQL ou detalhes de infraestrutura             │
└────────────────────────┬────────────────────────────────────────┘
                         ↓ usa (via interface)
┌─────────────────────────────────────────────────────────────────┐
│ 7. APPLICATION - Interface (user-repository.interface.ts)      │
│    Responsabilidade: Contrato/Abstração                        │
│                                                                 │
│    export interface IUserRepository {                          │
│        findById(id: string): Promise<User | null>;             │
│        findByEmail(email: string): Promise<User | null>;       │
│        save(user: User): Promise<void>;                        │
│    }                                                            │
│                                                                 │
│    ✓ Define o contrato que o repositório DEVE implementar      │
│    ✓ Permite Dependency Inversion (depende de abstração)       │
│    ✓ Facilita testes (mock da interface)                       │
│    ✓ Permite trocar implementação sem afetar use cases         │
└────────────────────────┬────────────────────────────────────────┘
                         ↓ implementada por
┌─────────────────────────────────────────────────────────────────┐
│ 8. INFRASTRUCTURE - Repository (user.repository.ts)            │
│    Responsabilidade: Acesso ao Banco de Dados                  │
│                                                                 │
│    async findById(id: string): Promise<User | null> {          │
│        const row = await this.db("users")                      │
│            .where({ id }).first();                             │
│        return row ? this.toDomain(row) : null;                 │
│    }                                                            │
│                                                                 │
│    private toDomain(record: DBUser): User {                    │
│        return User.restore({                                   │
│            id: record.id,                                      │
│            email: record.email,                                │
│            password: record.password,                          │
│            ...                                                 │
│        });                                                     │
│    }                                                            │
│                                                                 │
│    ✓ Executa queries SQL via Knex                              │
│    ✓ Converte DB → Domain (toDomain)                           │
│    ✓ Converte Domain → DB (toRecord)                           │
│    ✓ Isola a camada de domínio dos detalhes do banco           │
└────────────────────────┬────────────────────────────────────────┘
                         ↓ executa SQL
┌─────────────────────────────────────────────────────────────────┐
│ 9. DATABASE - MySQL (mysql.ts)                                 │
│    Responsabilidade: Armazenamento de Dados                    │
│                                                                 │
│    SELECT * FROM users WHERE id = '123'                        │
│                                                                 │
│    Retorna:                                                    │
│    {                                                            │
│        id: "123",                                              │
│        email: "user@example.com",                              │
│        password: "$2a$10$...",                                 │
│        name: "John Doe",                                       │
│        created_at: "2024-01-01 10:00:00",                      │
│        updated_at: "2024-01-01 10:00:00",                      │
│        deleted_at: null                                        │
│    }                                                            │
└────────────────────────┬────────────────────────────────────────┘
                         ↓ retorna dados
┌─────────────────────────────────────────────────────────────────┐
│ 10. DOMAIN - Entity (user.entity.ts)                           │
│     Responsabilidade: Regras de Negócio Puras                  │
│                                                                 │
│     static restore(data: UserProps): User {                    │
│         return new User(data); // chama construtor privado     │
│     }                                                           │
│                                                                 │
│     private constructor(props: UserProps) {                    │
│         this.validate(); // valida automaticamente             │
│     }                                                           │
│                                                                 │
│     private validate(): void {                                 │
│         if (!this.email.includes("@"))                         │
│             throw new Error("Invalid email format");           │
│         if (this.name.length < 2)                              │
│             throw new Error("Name too short");                 │
│     }                                                           │
│                                                                 │
│     ✓ Valida dados automaticamente                             │
│     ✓ Aplica regras de negócio puras                           │
│     ✓ Totalmente isolada de infraestrutura                     │
│     ✗ NÃO conhece HTTP, DB, frameworks                         │
└────────────────────────┬────────────────────────────────────────┘
                         ↓ retorna pela pilha
┌─────────────────────────────────────────────────────────────────┐
│              Resposta retorna pela pilha inversa                │
│                                                                 │
│  Entity → Repository → Use Case → Service → Controller         │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│              Controller → SDKgen → HTTP Response                │
│                                                                 │
│  HTTP 200 OK                                                    │
│  Content-Type: application/json                                │
│                                                                 │
│  {                                                              │
│      "id": "123",                                              │
│      "email": "user@example.com",                              │
│      "name": "John Doe",                                       │
│      "createdAt": "2024-01-01T10:00:00.000Z",                  │
│      "updatedAt": "2024-01-01T10:00:00.000Z",                  │
│      "deletedAt": null                                         │
│  }                                                              │
└────────────────────────┬────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│                      Cliente recebe JSON                        │
└─────────────────────────────────────────────────────────────────┘
```

### Responsabilidade de Cada Camada

| Camada | Responsabilidade | Conhece | Não Conhece |
|--------|------------------|---------|-------------|
| **Presentation** (Controller) | HTTP, validação de entrada, formatação | Services, DTOs, HTTP | Banco de dados, SQL |
| **Application** (Service) | Orquestração de casos de uso | Use Cases, Domain | HTTP, SQL, frameworks |
| **Application** (Use Case) | Lógica de negócio específica | Domain, Repository (interface) | HTTP, SQL, implementação do repo |
| **Application** (Interface) | Contrato/Abstração | Domain entities | Implementação concreta |
| **Domain** (Entity) | Regras de negócio puras, validações | Apenas a si mesmo | HTTP, DB, frameworks, infraestrutura |
| **Infrastructure** (Repository) | Acesso a dados, conversão DB ↔ Domain | Domain, SQL, Knex | Lógica de negócio, HTTP |
| **Infrastructure** (Database) | Armazenamento físico de dados | SQL, MySQL | Domain, lógica de negócio |

### Pontos Importantes

#### 1. Dependency Inversion Principle (DIP)
- Use Cases dependem da **interface** `IUserRepository`
- **NÃO** dependem da implementação `UserRepository`
- Isso permite:
  - Trocar MySQL por PostgreSQL sem afetar use cases
  - Criar mocks facilmente para testes
  - Manter camadas desacopladas

#### 2. Fluxo de Dados
```typescript
// ❌ ERRADO: Controller chama Repository diretamente
class UsersController {
    constructor(private repo: UserRepository) {} // acoplamento!
    async getUser(id: string) {
        return await this.repo.findById(id); // pula regras de negócio!
    }
}

// ✅ CORRETO: Controller → Service → Use Case → Repository (interface)
class UsersController {
    constructor(private service: UserService) {}
    async getUser(id: string) {
        return await this.service.getUserById(id); // passa por todas camadas
    }
}
```

#### 3. Conversão de Dados
```typescript
// Repository converte: DB ↔ Domain
class UserRepository {
    // DB → Domain
    private toDomain(record: DBUser): User {
        return User.restore({
            id: record.id,
            email: record.email,
            password: record.password,  // DB usa "password"
            createdAt: record.created_at, // snake_case → camelCase
            ...
        });
    }

    // Domain → DB
    private toRecord(user: User): DBUser {
        return {
            id: user.id,
            email: user.email,
            password: user.passwordHash,
            created_at: user.createdAt,  // camelCase → snake_case
            ...
        };
    }
}
```

### Benefícios desta Arquitetura

✅ **Testabilidade**
- Cada camada testada isoladamente
- Mocks fáceis de criar usando interfaces
- Testes rápidos (não precisam de banco)

✅ **Manutenibilidade**
- Mudanças em uma camada não afetam outras
- Código organizado e previsível
- Fácil localizar onde fazer alterações

✅ **Escalabilidade**
- Adicionar novos recursos sem quebrar existentes
- Reutilizar use cases em diferentes controllers

✅ **Flexibilidade**
- Trocar MySQL por PostgreSQL: só muda Repository
- Trocar SDKgen por Express: só muda Controller
- Adicionar GraphQL: criar novo Controller, reutilizar Use Cases

✅ **Clareza**
- Cada camada tem responsabilidade única (SRP)
- Fluxo de dados previsível e consistente
- Fácil para novos desenvolvedores entenderem

## Diretrizes de Código

### 1. Entities (Entidades)

- Use factory methods (`create`, `restore`) em vez de construtor público
- `create`: para novas entidades
- `restore`: para reconstruir entidade do banco
- Todas as propriedades privadas, acesso via getters
- Métodos de negócio na própria entidade

```typescript
export class Post {
    private constructor(props: PostProps) { }

    static create(props: Omit<PostProps, "createdAt">): Post {
        return new Post({ ...props, createdAt: new Date() });
    }

    static restore(props: PostProps): Post {
        return new Post(props);
    }
}
```

### 2. Use Cases

- Um arquivo por caso de uso
- Nome do arquivo: `{verbo}-{entidade}.use-case.ts`
- Define tipos `Input` e `Output` no mesmo arquivo
- Injeção de dependências via construtor
- Método `execute` sempre assíncrono

```typescript
export type GetPostInput = { id: string };
export type GetPostOutput = { id: string; title: string };

export class GetPostUseCase {
    constructor(private readonly postRepository: PostRepository) {}

    async execute(input: GetPostInput): Promise<GetPostOutput> {
        // implementação
    }
}
```

### 3. Repositories

- Interface em `application/interfaces/{entidade}-repository.interface.ts`
- Implementação em `infra/repositories/{entidade}.repository.ts`
- Métodos assíncronos retornam entidades de domínio
- Mappers privados: `toDomain()` e `toRecord()`

### 4. Controllers

- Um controller por entidade
- Recebem instância da API do SDKgen no construtor
- Auto-registram suas rotas no método `registerRoutes()`
- Métodos privados implementam a lógica de cada endpoint
- Tratam erros específicos e transformam respostas em DTOs
- Não contém lógica de negócio

### 5. Factories

- Centralizam a criação de dependências
- Método estático `createController(db, apiInstance)` retorna instância pronta
- Garantem que dependências sejam injetadas corretamente
- Recebem a instância da API para passar ao controller

## Tecnologias

- **TypeScript** - Linguagem principal
- **SDKgen** - Framework de API type-safe
- **Knex.js** - Query builder SQL
- **MySQL** - Banco de dados
- **ESLint + Prettier** - Linting e formatação
- **tsx** - Execução TypeScript

## Scripts Disponíveis

```bash
# Desenvolvimento
pnpm dev              # Roda servidor em modo watch

# Produção
pnpm start            # Inicia servidor

# Testes
pnpm test             # Roda todos os testes
pnpm test:watch       # Roda testes em modo watch
pnpm test:coverage    # Gera relatório de cobertura
pnpm test:ci          # Roda testes em modo CI

# SDKgen
pnpm sdkgen           # Gera API a partir dos schemas
pnpm sdkgen:create    # Cria novo schema e adiciona ao api.sdkgen

# Qualidade de código
pnpm lint             # Verifica código
pnpm lint:fix         # Corrige problemas automaticamente
pnpm format           # Formata código
pnpm format:check     # Verifica formatação

# Migrations
pnpm migrate:make     # Cria nova migration
pnpm migrate:latest   # Executa migrations pendentes
pnpm migrate:rollback # Reverte última migration
pnpm migrate:status   # Status das migrations

# Seeds
pnpm seed:make        # Cria novo seed
pnpm seed:run         # Executa seeds
```

## Testes

Este projeto utiliza **Jest** para testes unitários e de integração.

### Tipos de Testes

#### 1. Testes Unitários

Testam componentes isoladamente usando **mocks** para simular dependências. Não requerem conexão com banco de dados.

**Exemplo:**
```typescript
// src/application/use-cases/get-user-by-id-use-case.test.ts
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { User } from "../../domain/entities/user.entity.js";
import type { IUserRepository } from "../interfaces/user-repository.interface.js";
import { GetUserByIdUseCase } from "./get-user-by-id-use-case.js";

describe("GetUserByIdUseCase", () => {
    let useCase: GetUserByIdUseCase;
    let mockUserRepository: jest.Mocked<IUserRepository>;

    beforeEach(() => {
        // Criar mock completo do repositório
        mockUserRepository = {
            findById: jest.fn<IUserRepository["findById"]>(),
            findByEmail: jest.fn<IUserRepository["findByEmail"]>(),
            findAll: jest.fn<IUserRepository["findAll"]>(),
            save: jest.fn<IUserRepository["save"]>(),
            update: jest.fn<IUserRepository["update"]>(),
            delete: jest.fn<IUserRepository["delete"]>()
        };
        useCase = new GetUserByIdUseCase(mockUserRepository);
    });

    it("should return user when found", async () => {
        // Criar entidade mockada usando factory method
        const mockUser = User.create({
            id: "123",
            email: "test@example.com",
            password: "hashedpassword",
            name: "John Doe"
        });

        // Configurar comportamento do mock
        mockUserRepository.findById.mockResolvedValue(mockUser);

        // Executar use case
        const result = await useCase.execute({ id: "123" });

        // Verificar resultado
        expect(result).toEqual({
            id: "123",
            email: "test@example.com",
            name: "John Doe",
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
            deletedAt: null
        });
        expect(mockUserRepository.findById).toHaveBeenCalledWith("123");
    });

    it("should throw error when user not found", async () => {
        mockUserRepository.findById.mockResolvedValue(null);

        await expect(
            useCase.execute({ id: "nonexistent" })
        ).rejects.toThrow(EntityNotFoundError);
    });
});
```

#### 2. Testes de Integração

Testam a integração entre componentes reais, incluindo acesso ao banco de dados. Requerem um banco de dados de teste configurado.

**Exemplo:**
```typescript
// src/infra/repositories/post.repository.test.ts
import { describe, expect, it, beforeAll, afterAll } from "@jest/globals";
import { PostRepositoryImpl } from "./post.repository.js";
import { Post } from "../../domain/entities/post.entity.js";
import { mysql } from "../database/mysql.js";

describe("PostRepositoryImpl", () => {
    let repository: PostRepositoryImpl;

    beforeAll(async () => {
        repository = new PostRepositoryImpl(mysql);
        // Setup do banco de teste
        await mysql.migrate.latest();
    });

    afterAll(async () => {
        // Cleanup
        await mysql.destroy();
    });

    it("should save and retrieve a post", async () => {
        const post = Post.create({
            id: "test-id",
            title: "Integration Test",
            body: "Testing repository",
            authorName: "Tester"
        });

        await repository.save(post);
        const retrieved = await repository.findById("test-id");

        expect(retrieved).not.toBeNull();
        expect(retrieved?.title).toBe("Integration Test");
    });
});
```

### Convenções de Testes

#### Nomenclatura
- Arquivos de teste: `{nome}.test.ts` (mesmo diretório do arquivo testado)
- Use cases: `{verbo}-{entidade}.use-case.test.ts`
- Repositories: `{entidade}.repository.test.ts`
- Entities: `{entidade}.entity.test.ts`

#### Estrutura de Testes
```typescript
describe("NomeDaClasse", () => {
    // Setup compartilhado
    let instance: MyClass;
    let mockDependency: jest.Mocked<Dependency>;

    beforeEach(() => {
        // Inicializar antes de cada teste
        mockDependency = createMock();
        instance = new MyClass(mockDependency);
    });

    describe("methodName", () => {
        it("should do something when condition", async () => {
            // Arrange (preparar)
            mockDependency.someMethod.mockResolvedValue(value);

            // Act (executar)
            const result = await instance.methodName(input);

            // Assert (verificar)
            expect(result).toEqual(expected);
            expect(mockDependency.someMethod).toHaveBeenCalledWith(input);
        });

        it("should throw error when invalid input", async () => {
            await expect(
                instance.methodName(invalidInput)
            ).rejects.toThrow(ExpectedError);
        });
    });
});
```

### Criando Mocks

#### Mock de Repository (Interface)
```typescript
const mockRepository: jest.Mocked<PostRepository> = {
    findById: jest.fn<PostRepository["findById"]>(),
    findAll: jest.fn<PostRepository["findAll"]>(),
    save: jest.fn<PostRepository["save"]>(),
    update: jest.fn<PostRepository["update"]>(),
    delete: jest.fn<PostRepository["delete"]>()
};
```

#### Mock de Entidades
```typescript
// Usar factory methods create() ou restore()
const mockPost = Post.create({
    id: "123",
    title: "Test Post",
    body: "Test content",
    authorName: "John Doe"
});

// Para entidades com deletedAt
const deletedPost = Post.restore({
    id: "456",
    title: "Deleted",
    body: "Content",
    authorName: "Jane",
    createdAt: new Date(),
    deletedAt: new Date()  // Marca como deletado
});
```

#### Configurando Comportamento de Mocks
```typescript
// Retornar valor específico
mockRepository.findById.mockResolvedValue(mockPost);

// Retornar null
mockRepository.findById.mockResolvedValue(null);

// Lançar erro
mockRepository.save.mockRejectedValue(new Error("Database error"));

// Retornar valores diferentes em chamadas consecutivas
mockRepository.findAll
    .mockResolvedValueOnce([post1])
    .mockResolvedValueOnce([post1, post2]);
```

### Verificações Comuns

#### Verificar chamadas de mock
```typescript
// Verificar se foi chamado
expect(mockRepository.findById).toHaveBeenCalled();

// Verificar quantas vezes foi chamado
expect(mockRepository.findById).toHaveBeenCalledTimes(1);

// Verificar com quais parâmetros foi chamado
expect(mockRepository.findById).toHaveBeenCalledWith("123");

// Verificar que NÃO foi chamado
expect(mockRepository.save).not.toHaveBeenCalled();
```

#### Verificar valores
```typescript
// Igualdade exata
expect(result).toEqual({ id: "123", title: "Test" });

// Verificar tipo
expect(result.createdAt).toEqual(expect.any(Date));

// Verificar propriedade
expect(result).toHaveProperty("id", "123");

// Verificar que contém
expect(results).toContainEqual(mockPost);

// Verificar array
expect(results).toHaveLength(2);
```

#### Verificar erros
```typescript
// Verificar que lança erro
await expect(
    useCase.execute({ id: "invalid" })
).rejects.toThrow(EntityNotFoundError);

// Verificar mensagem de erro
await expect(
    useCase.execute({ id: "invalid" })
).rejects.toThrow("Post with id invalid not found");
```

### Rodando Testes

```bash
# Rodar todos os testes
pnpm test

# Rodar testes de um arquivo específico
pnpm test src/application/use-cases/get-post.use-case.test.ts

# Rodar testes em modo watch (re-executa ao salvar)
pnpm test:watch

# Gerar relatório de cobertura
pnpm test:coverage

# Rodar testes em modo CI (para integração contínua)
pnpm test:ci
```

### Cobertura de Testes

A cobertura de testes mede quanto do código está sendo testado:

```bash
pnpm test:coverage
```

Isso gera um relatório em `coverage/` com:
- **Statements:** Porcentagem de declarações executadas
- **Branches:** Porcentagem de ramificações (if/else) testadas
- **Functions:** Porcentagem de funções chamadas
- **Lines:** Porcentagem de linhas executadas

### Boas Práticas

1. **Teste apenas a unidade em questão**
   - Use mocks para dependências externas
   - Não teste implementações de dependências

2. **Um conceito por teste**
   - Cada `it()` deve testar apenas um comportamento
   - Nome descritivo: "should X when Y"

3. **Arrange, Act, Assert (AAA)**
   - **Arrange:** Preparar dados e mocks
   - **Act:** Executar o código testado
   - **Assert:** Verificar resultado

4. **Não teste detalhes de implementação**
   - Teste o comportamento público
   - Não acesse métodos/propriedades privadas

5. **Testes devem ser independentes**
   - Não compartilhar estado entre testes
   - Use `beforeEach()` para resetar estado

6. **Nomes descritivos**
   - `it("should return post when found and not deleted")`
   - `it("should throw EntityNotFoundError when post not found")`

7. **Use factory methods para criar entidades**
   - `Post.create()` para novos posts
   - `Post.restore()` para simular posts do banco

### Estrutura de Diretórios de Testes

```
src/
├── domain/
│   └── entities/
│       ├── post.entity.ts
│       └── post.entity.test.ts          # Testes da entidade
├── application/
│   └── use-cases/
│       ├── get-post.use-case.ts
│       └── get-post.use-case.test.ts    # Testes unitários
└── infra/
    └── repositories/
        ├── post.repository.ts
        └── post.repository.test.ts      # Testes de integração
```

### Exemplo Completo

```typescript
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Post } from "../../domain/entities/post.entity.js";
import { EntityNotFoundError } from "../../domain/errors/domain.error.js";
import type { PostRepository } from "../ports/post-repository.port.js";
import { GetPostUseCase } from "./get-post.use-case.js";

describe("GetPostUseCase", () => {
    let useCase: GetPostUseCase;
    let mockPostRepository: jest.Mocked<PostRepository>;

    beforeEach(() => {
        mockPostRepository = {
            findById: jest.fn<PostRepository["findById"]>(),
            findAll: jest.fn<PostRepository["findAll"]>(),
            save: jest.fn<PostRepository["save"]>(),
            update: jest.fn<PostRepository["update"]>(),
            delete: jest.fn<PostRepository["delete"]>()
        };
        useCase = new GetPostUseCase(mockPostRepository);
    });

    describe("execute", () => {
        it("should return post when found and not deleted", async () => {
            const mockPost = Post.create({
                id: "123e4567-e89b-12d3-a456-426614174000",
                title: "Test Title",
                body: "Test Body",
                authorName: "John Doe"
            });

            mockPostRepository.findById.mockResolvedValue(mockPost);

            const result = await useCase.execute({
                id: "123e4567-e89b-12d3-a456-426614174000"
            });

            expect(result).toEqual({
                id: "123e4567-e89b-12d3-a456-426614174000",
                title: "Test Title",
                body: "Test Body",
                authorName: "John Doe",
                createdAt: expect.any(Date)
            });
            expect(mockPostRepository.findById).toHaveBeenCalledWith(
                "123e4567-e89b-12d3-a456-426614174000"
            );
        });

        it("should throw EntityNotFoundError when post not found", async () => {
            mockPostRepository.findById.mockResolvedValue(null);

            await expect(
                useCase.execute({ id: "nonexistent-id" })
            ).rejects.toThrow(EntityNotFoundError);

            expect(mockPostRepository.findById).toHaveBeenCalledWith("nonexistent-id");
        });

        it("should throw EntityNotFoundError when post is deleted", async () => {
            const deletedPost = Post.restore({
                id: "123e4567-e89b-12d3-a456-426614174000",
                title: "Deleted Post",
                body: "This post was deleted",
                authorName: "John Doe",
                createdAt: new Date("2024-01-01"),
                deletedAt: new Date()
            });

            mockPostRepository.findById.mockResolvedValue(deletedPost);

            await expect(
                useCase.execute({ id: "123e4567-e89b-12d3-a456-426614174000" })
            ).rejects.toThrow(EntityNotFoundError);
        });
    });
});
```

## Como Adicionar Nova Funcionalidade

### Exemplo: Criar funcionalidade de "Products"

1. **Criar schema SDKgen:**
```bash
# Criar arquivo src/schemas/products.sdkgen manualmente
# ou usar script customizado
```

2. **Criar entidade de domínio:**
```typescript
// src/domain/entities/product.entity.ts
export interface ProductProps {
    id: string;
    name: string;
    price: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}

export class Product {
    private constructor(private readonly props: ProductProps) {
        this.validate();
    }

    static create(data: Omit<ProductProps, "createdAt" | "updatedAt">): Product {
        return new Product({
            ...data,
            createdAt: new Date(),
            updatedAt: new Date()
        });
    }

    static restore(data: ProductProps): Product {
        return new Product(data);
    }

    private validate(): void {
        if (!this.props.name || this.props.name.length < 2) {
            throw new Error("Product name must have at least 2 characters");
        }
        if (this.props.price <= 0) {
            throw new Error("Price must be greater than 0");
        }
    }

    get id(): string { return this.props.id; }
    get name(): string { return this.props.name; }
    get price(): number { return this.props.price; }
    // ... outros getters
}
```

3. **Criar interface do repositório:**
```typescript
// src/application/interfaces/product-repository.interface.ts
import { Product } from "@/domain/entities/product.entity";

export interface IProductRepository {
    findById(id: string): Promise<Product | null>;
    findAll(): Promise<Product[]>;
    save(product: Product): Promise<void>;
    update(product: Product): Promise<void>;
    delete(id: string): Promise<void>;
}
```

4. **Criar use case:**
```typescript
// src/application/use-cases/get-product-by-id-use-case.ts
import { IProductRepository } from "../interfaces/product-repository.interface";
import { Product } from "@/domain/entities/product.entity";

export type GetProductByIdInput = {
    id: string;
};

export type GetProductByIdOutput = {
    id: string;
    name: string;
    price: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
};

export class GetProductByIdUseCase {
    constructor(private readonly productRepository: IProductRepository) {}

    async execute(input: GetProductByIdInput): Promise<GetProductByIdOutput> {
        const product = await this.productRepository.findById(input.id);

        if (!product) {
            throw new Error("Product not found");
        }

        return {
            id: product.id,
            name: product.name,
            price: product.price,
            createdAt: product.createdAt,
            updatedAt: product.updatedAt,
            deletedAt: product.deletedAt ?? null
        };
    }
}
```

5. **Criar serviço:**
```typescript
// src/application/services/product.service.ts
import { IProductRepository } from "../interfaces/product-repository.interface";
import { GetProductByIdUseCase } from "../use-cases/get-product-by-id-use-case";

export class ProductService {
    private readonly getProductByIdUseCase: GetProductByIdUseCase;

    constructor(productRepository: IProductRepository) {
        this.getProductByIdUseCase = new GetProductByIdUseCase(productRepository);
    }

    async getProductById(id: string) {
        return this.getProductByIdUseCase.execute({ id });
    }
}
```

6. **Implementar repositório:**
```typescript
// src/infra/repositories/product.repository.ts
import type { Knex } from "knex";
import { IProductRepository } from "@/application/interfaces/product-repository.interface";
import { Product, ProductProps } from "@/domain/entities/product.entity";

interface DBProduct {
    id: string;
    name: string;
    price: number;
    created_at: Date;
    updated_at: Date;
    deleted_at: Date | null;
}

export class ProductRepository implements IProductRepository {
    private readonly tableName = "products";

    constructor(private readonly db: Knex) {}

    async findById(id: string): Promise<Product | null> {
        const row = await this.db<DBProduct>(this.tableName)
            .where({ id })
            .first();

        return row ? this.toDomain(row) : null;
    }

    private toDomain(record: DBProduct): Product {
        const props: ProductProps = {
            id: record.id,
            name: record.name,
            price: record.price,
            createdAt: record.created_at,
            updatedAt: record.updated_at,
            ...(record.deleted_at && { deletedAt: record.deleted_at })
        };

        return Product.restore(props);
    }

    private toRecord(product: Product): DBProduct {
        return {
            id: product.id,
            name: product.name,
            price: product.price,
            created_at: product.createdAt,
            updated_at: product.updatedAt,
            deleted_at: product.deletedAt ?? null
        };
    }
}
```

7. **Criar controller:**
```typescript
// src/presentation/controllers/products.controller.ts
import { api } from "@/api";
import { ProductService } from "@/application/services/product.service";
import { BaseController } from "./base.controller";

export class ProductsController extends BaseController {
    constructor(
        private readonly productService: ProductService,
        apiInstance: typeof api
    ) {
        super(apiInstance);
    }

    protected registerRoutes(): void {
        this.apiInstance.fn.getProduct = async (_ctx, { id }) => {
            return await this.getProduct(id);
        };
    }

    private async getProduct(id: string) {
        try {
            const product = await this.productService.getProductById(id);

            return {
                id: product.id,
                name: product.name,
                price: product.price,
                createdAt: product.createdAt,
                updatedAt: product.updatedAt,
                deletedAt: product.deletedAt
            };
        } catch (error) {
            throw new Error(`Product not found: ${id}`);
        }
    }
}
```

8. **Criar factory:**
```typescript
// src/main/factories/products.factory.ts
import { api } from "@/api";
import { ProductService } from "@/application/services/product.service";
import { ProductRepository } from "@/infra/repositories/product.repository";
import { ProductsController } from "@/presentation/controllers/products.controller";
import { Knex } from "knex";

export class ProductsFactory {
    static createProductsController(db: Knex, apiInstance: typeof api): ProductsController {
        const productRepository = new ProductRepository(db);
        const productService = new ProductService(productRepository);

        return new ProductsController(productService, apiInstance);
    }
}
```

9. **Registrar no api.ts:**
```typescript
// src/api.ts
import { ApiConfig } from "./generated/contract.js";
import { mysql } from "./infra/database/mysql.js";
import { UsersFactory } from "./main/factories/users.factory.js";
import { ProductsFactory } from "./main/factories/products.factory.js";

export const api = new ApiConfig();

// Registrar controllers
UsersFactory.createUsersController(mysql, api);
ProductsFactory.createProductsController(mysql, api);  // ← Adicionar esta linha
```

10. **Criar migration do banco:**
```bash
npm run migrate:make create_products_table
```

```typescript
// src/infra/migrations/[timestamp]_create_products_table.ts
import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("products", (table) => {
        table.uuid("id").primary();
        table.string("name", 255).notNullable();
        table.decimal("price", 10, 2).notNullable();
        table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
        table.timestamp("deleted_at").nullable();
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTable("products");
}
```

## Convenções de Nomenclatura

- **Entities:** `{nome}.entity.ts` (ex: `user.entity.ts`)
- **Use Cases:** `{verbo}-{entidade}-use-case.ts` (ex: `get-user-by-id-use-case.ts`)
- **Interfaces:** `{entidade}-repository.interface.ts` (ex: `user-repository.interface.ts`)
- **Repositories:** `{entidade}.repository.ts` (ex: `user.repository.ts`)
- **Controllers:** `{entidade}.controller.ts` (ex: `users.controller.ts`)
- **Factories:** `{entidade}.factory.ts` (ex: `users.factory.ts`)
- **Services:** `{entidade}.service.ts` (ex: `user.service.ts`)
- **Errors:** `{tipo}.error.ts` (ex: `domain.error.ts`)
- **Schemas SDKgen:** `{entidade}.sdkgen` (ex: `users.sdkgen`)

## Regras de Dependência

✅ **Permitido:**
- Domain → Nada (completamente isolado)
- Application → Domain
- Infrastructure → Domain, Application
- Presentation → Domain, Application
- Main → Todas as camadas

❌ **Proibido:**
- Domain → Qualquer outra camada
- Application → Infrastructure, Presentation
- Infrastructure → Presentation
- Presentation → Infrastructure

## Benefícios da Arquitetura

1. **Testabilidade:** Fácil mockar dependências usando interfaces
2. **Manutenibilidade:** Mudanças isoladas em camadas específicas
3. **Independência de Framework:** Core do negócio não depende de libs
4. **Substituição:** Trocar banco/framework sem afetar regras de negócio
5. **Clareza:** Separação clara de responsabilidades

## Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
PORT=8000
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=secret
MYSQL_DATABASE=we_finance
```
