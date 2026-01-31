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
// src/application/use-cases/get-post.use-case.test.ts
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Post } from "../../domain/entities/post.entity.js";
import { EntityNotFoundError } from "../../domain/errors/domain.error.js";
import type { PostRepository } from "../ports/post-repository.port.js";
import { GetPostUseCase } from "./get-post.use-case.js";

describe("GetPostUseCase", () => {
    let useCase: GetPostUseCase;
    let mockPostRepository: jest.Mocked<PostRepository>;

    beforeEach(() => {
        // Criar mock completo do repositório
        mockPostRepository = {
            findById: jest.fn<PostRepository["findById"]>(),
            findAll: jest.fn<PostRepository["findAll"]>(),
            save: jest.fn<PostRepository["save"]>(),
            update: jest.fn<PostRepository["update"]>(),
            delete: jest.fn<PostRepository["delete"]>()
        };
        useCase = new GetPostUseCase(mockPostRepository);
    });

    it("should return post when found and not deleted", async () => {
        // Criar entidade mockada usando factory method
        const mockPost = Post.create({
            id: "123",
            title: "Test",
            body: "Content",
            authorName: "John"
        });

        // Configurar comportamento do mock
        mockPostRepository.findById.mockResolvedValue(mockPost);

        // Executar use case
        const result = await useCase.execute({ id: "123" });

        // Verificar resultado
        expect(result).toEqual({
            id: "123",
            title: "Test",
            body: "Content",
            authorName: "John",
            createdAt: expect.any(Date)
        });
        expect(mockPostRepository.findById).toHaveBeenCalledWith("123");
    });

    it("should throw EntityNotFoundError when post not found", async () => {
        mockPostRepository.findById.mockResolvedValue(null);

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
