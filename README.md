# We Finance API

API backend do projeto We Finance construída com Clean Architecture, TypeScript e SDKgen.

## Arquitetura

Este projeto segue os princípios de **Clean Architecture** e **Código Limpo**, com o core da aplicação completamente desacoplado de bibliotecas externas.

### Estrutura de Diretórios

```
src/
├── domain/              # Camada de Domínio (regras de negócio)
│   ├── entities/        # Entidades de negócio
│   ├── value-objects/   # Objetos de valor
│   └── errors/          # Erros de domínio
├── application/         # Camada de Aplicação (casos de uso)
│   ├── use-cases/       # Casos de uso da aplicação
│   └── ports/           # Interfaces (contratos)
├── infra/               # Camada de Infraestrutura (detalhes de implementação)
│   ├── database/        # Configuração de banco de dados
│   ├── repositories/    # Implementação dos repositórios
│   └── services/        # Serviços externos
├── presentation/        # Camada de Apresentação (controllers, API)
│   ├── api/             # Controllers da API
│   └── dtos/            # Data Transfer Objects
├── shared/              # Código compartilhado
│   ├── types/           # Types compartilhados
│   └── utils/           # Utilitários
├── main/                # Composição e inicialização
│   └── factories/       # Factories para injeção de dependências
├── api.ts               # Configuração da API e registro de controllers
└── server.ts            # Entry point da aplicação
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
- Define interfaces (ports) que a infraestrutura deve implementar
- Usa injeção de dependência via construtor
- Cada use case representa uma operação completa do sistema
- Use cases retornam DTOs simples (plain objects)

**Exemplo:**
```typescript
// application/use-cases/get-post.use-case.ts
export class GetPostUseCase {
    constructor(private readonly postRepository: PostRepository) {}

    async execute(input: GetPostInput): Promise<GetPostOutput> {
        const post = await this.postRepository.findById(input.id);
        if (!post) throw new EntityNotFoundError("Post", input.id);
        return { id: post.id, title: post.title, ... };
    }
}
```

**Ports (.port.ts):**
- Arquivos `.port.ts` definem **interfaces/contratos**
- Seguem o padrão de **Hexagonal Architecture (Ports & Adapters)**
- A aplicação depende da interface, não da implementação

#### 4. Infrastructure (Infraestrutura)

**Responsabilidade:** Implementação de detalhes técnicos

**Características:**
- Implementa as interfaces definidas em `application/ports`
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

- Interface em `application/ports/{entidade}-repository.port.ts`
- Implementação em `infrastructure/repositories/{entidade}.repository.ts`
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

## Como Adicionar Nova Funcionalidade

### Exemplo: Criar funcionalidade de "Products"

1. **Criar schema SDKgen:**
```bash
pnpm sdkgen:create products
```

2. **Criar entidade de domínio:**
```typescript
// src/domain/entities/product.entity.ts
export class Product {
    static create(props: ProductProps): Product { }
    static restore(props: ProductProps): Product { }
}
```

3. **Criar port (interface) do repositório:**
```typescript
// src/application/ports/product-repository.port.ts
export interface ProductRepository {
    findById(id: string): Promise<Product | null>;
}
```

4. **Criar use case:**
```typescript
// src/application/use-cases/get-product.use-case.ts
export class GetProductUseCase {
    constructor(private readonly productRepository: ProductRepository) {}
    async execute(input: GetProductInput): Promise<GetProductOutput> { }
}
```

5. **Implementar repositório:**
```typescript
// src/infra/repositories/product.repository.ts
export class ProductRepositoryImpl implements ProductRepository {
    constructor(private readonly db: Knex) {}
    async findById(id: string): Promise<Product | null> { }
}
```

6. **Criar controller:**
```typescript
// src/presentation/api/product.controller.ts
export class ProductController {
    constructor(
        private readonly getProductUseCase: GetProductUseCase,
        private readonly apiInstance: typeof api
    ) {
        this.registerRoutes();
    }

    private registerRoutes(): void {
        this.apiInstance.fn.getProduct = async (_ctx, { id }) => {
            return await this.getProduct(id);
        };
    }

    private async getProduct(id: string) { }
}
```

7. **Criar factory:**
```typescript
// src/main/factories/product.factory.ts
export class ProductFactory {
    static createController(db: Knex, apiInstance: typeof api): ProductController {
        const repository = new ProductRepositoryImpl(db);
        const useCase = new GetProductUseCase(repository);
        return new ProductController(useCase, apiInstance);
    }
}
```

8. **Registrar no api.ts:**
```typescript
// src/api.ts
import { ProductFactory } from "./main/factories/product.factory.js";

// Adicionar ao registro de controllers
ProductFactory.createController(mysql, api);
```

## Convenções de Nomenclatura

- **Entities:** `{nome}.entity.ts` (ex: `post.entity.ts`)
- **Use Cases:** `{verbo}-{entidade}.use-case.ts` (ex: `get-post.use-case.ts`)
- **Ports:** `{entidade}-repository.port.ts` (ex: `post-repository.port.ts`)
- **Repositories:** `{entidade}.repository.ts` (ex: `post.repository.ts`)
- **Controllers:** `{entidade}.controller.ts` (ex: `post.controller.ts`)
- **Factories:** `{entidade}.factory.ts` (ex: `post.factory.ts`)
- **Errors:** `{tipo}.error.ts` (ex: `domain.error.ts`)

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
