import { EntityNotFoundError } from "../../domain/errors/domain.error.js";
import { PostRepository } from "../ports/post-repository.port.js";

export type GetPostInput = {
    id: string;
};

export type GetPostOutput = {
    id: string;
    title: string;
    body: string;
    authorName: string;
    createdAt: Date;
};

export class GetPostUseCase {
    constructor(private readonly postRepository: PostRepository) {}

    async execute(input: GetPostInput): Promise<GetPostOutput> {
        const post = await this.postRepository.findById(input.id);

        if (!post) {
            throw new EntityNotFoundError("Post", input.id);
        }

        if (post.isDeleted) {
            throw new EntityNotFoundError("Post", input.id);
        }

        return {
            id: post.id,
            title: post.title,
            body: post.body,
            authorName: post.authorName,
            createdAt: post.createdAt
        };
    }
}
