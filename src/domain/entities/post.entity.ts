export type PostProps = {
    id: string;
    title: string;
    body: string;
    authorName: string;
    createdAt: Date;
    updatedAt?: Date | null;
    deletedAt?: Date | null;
};

export class Post {
    private props: PostProps;

    private constructor(props: PostProps) {
        this.props = props;
    }

    static create(props: Omit<PostProps, "createdAt">): Post {
        return new Post({
            ...props,
            createdAt: new Date()
        });
    }

    static restore(props: PostProps): Post {
        return new Post(props);
    }

    get id(): string {
        return this.props.id;
    }

    get title(): string {
        return this.props.title;
    }

    get body(): string {
        return this.props.body;
    }

    get authorName(): string {
        return this.props.authorName;
    }

    get createdAt(): Date {
        return this.props.createdAt;
    }

    get updatedAt(): Date | null | undefined {
        return this.props.updatedAt;
    }

    get deletedAt(): Date | null | undefined {
        return this.props.deletedAt;
    }

    get isDeleted(): boolean {
        return this.props.deletedAt !== undefined;
    }

    update(data: { title?: string; body?: string }): void {
        if (this.isDeleted) {
            throw new Error("Cannot update a deleted post");
        }

        if (data.title !== undefined) {
            this.props.title = data.title;
        }

        if (data.body !== undefined) {
            this.props.body = data.body;
        }

        this.props.updatedAt = new Date();
    }

    delete(): void {
        if (this.isDeleted) {
            throw new Error("Post is already deleted");
        }

        this.props.deletedAt = new Date();
    }

    toObject(): PostProps {
        return { ...this.props };
    }
}
