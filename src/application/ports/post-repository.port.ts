import { Post } from "../../domain/entities/post.entity.js";

export interface PostRepository {
    findById(id: string): Promise<Post | null>;
    findAll(): Promise<Post[]>;
    save(post: Post): Promise<void>;
    update(post: Post): Promise<void>;
    delete(id: string): Promise<void>;
}
