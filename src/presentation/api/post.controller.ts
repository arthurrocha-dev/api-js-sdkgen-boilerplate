import { api } from "../../api.js";
import { GetPostUseCase } from "../../application/use-cases/get-post.use-case.js";
import { EntityNotFoundError } from "../../domain/errors/domain.error.js";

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
        try {
            const result = await this.getPostUseCase.execute({ id });

            return {
                id: result.id,
                title: result.title,
                body: result.body,
                createdAt: result.createdAt,
                author: {
                    name: result.authorName
                }
            };
        } catch (error) {
            if (error instanceof EntityNotFoundError) {
                throw new Error(`Post not found: ${id}`);
            }

            throw error;
        }
    }
}
