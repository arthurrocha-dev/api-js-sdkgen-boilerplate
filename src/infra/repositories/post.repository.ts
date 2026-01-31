import { Knex } from "knex";

import { PostRepository } from "../../application/ports/post-repository.port.js";
import { Post, PostProps } from "../../domain/entities/post.entity.js";

type PostRecord = {
    id: string;
    title: string;
    body: string;
    author_name: string;
    created_at: Date;
    updated_at: Date | null;
    deleted_at: Date | null;
};

export class PostRepositoryImpl implements PostRepository {
    private readonly tableName = "posts";

    constructor(private readonly db: Knex) {}

    async findById(id: string): Promise<Post | null> {
        const record = await this.db<PostRecord>(this.tableName).where({ id }).first();

        if (!record) {
            return null;
        }

        return this.toDomain(record);
    }

    async findAll(): Promise<Post[]> {
        const records = await this.db<PostRecord>(this.tableName).whereNull("deleted_at");

        return records.map((record) => this.toDomain(record));
    }

    async save(post: Post): Promise<void> {
        const record = this.toRecord(post);

        await this.db<PostRecord>(this.tableName).insert(record);
    }

    async update(post: Post): Promise<void> {
        const record = this.toRecord(post);

        await this.db<PostRecord>(this.tableName).where({ id: post.id }).update(record);
    }

    async delete(id: string): Promise<void> {
        await this.db<PostRecord>(this.tableName).where({ id }).update({
            deleted_at: new Date()
        });
    }

    private toDomain(record: PostRecord): Post {
        const props: PostProps = {
            id: record.id,
            title: record.title,
            body: record.body,
            authorName: record.author_name,
            createdAt: record.created_at,
            updatedAt: record.updated_at ?? null,
            deletedAt: record.deleted_at ?? null
        };

        return Post.restore(props);
    }

    private toRecord(post: Post): PostRecord {
        const props = post.toObject();

        return {
            id: props.id,
            title: props.title,
            body: props.body,
            author_name: props.authorName,
            created_at: props.createdAt,
            updated_at: props.updatedAt ?? null,
            deleted_at: props.deletedAt ?? null
        };
    }
}
