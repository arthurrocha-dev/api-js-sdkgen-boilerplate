import { Knex } from "knex";

import { api } from "../../api.js";
import { GetPostUseCase } from "../../application/use-cases/get-post.use-case.js";
import { PostRepositoryImpl } from "../../infra/repositories/post.repository.js";
import { PostController } from "../../presentation/api/post.controller.js";

export class PostFactory {
    static createController(db: Knex, apiInstance: typeof api): PostController {
        // Infraestrutura
        const postRepository = new PostRepositoryImpl(db);

        // Casos de uso
        const getPostUseCase = new GetPostUseCase(postRepository);

        // Controller (registra as rotas automaticamente)
        return new PostController(getPostUseCase, apiInstance);
    }
}
