export interface UserProps {
    id: string;
    email: string;
    passwordHash: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}

export class User {
    private constructor(private readonly props: UserProps) {
        this.validate();
    }

    static create(data: Omit<UserProps, "createdAt" | "updatedAt">): User {
        return new User({
            ...data,
            createdAt: new Date(),
            updatedAt: new Date()
        });
    }

    static restore(data: UserProps): User {
        return new User(data);
    }

    private validate(): void {
        if (!this.props.email || !this.props.email.includes("@")) {
            throw new Error("Invalid email format");
        }

        if (!this.props.name || this.props.name.length < 2) {
            throw new Error("Name must have at least 2 characters");
        }

        if (!this.props.passwordHash) {
            throw new Error("Password hash is required");
        }
    }

    get id(): string {
        return this.props.id;
    }

    get email(): string {
        return this.props.email;
    }

    get passwordHash(): string {
        return this.props.passwordHash;
    }

    get name(): string {
        return this.props.name;
    }

    get createdAt(): Date {
        return this.props.createdAt;
    }

    get updatedAt(): Date {
        return this.props.updatedAt;
    }

    get deletedAt(): Date | undefined {
        return this.props.deletedAt;
    }

    get isDeleted(): boolean {
        return !!this.props.deletedAt;
    }


    update(data: { name?: string; email?: string; passwordHash?: string }): void {
        if (this.isDeleted) {
            throw new Error("Cannot update a deleted user");
        }

        if (data.name !== undefined) {
            if (data.name.length < 2) {
                throw new Error("Name must have at least 2 characters");
            }
            this.props.name = data.name;
        }

        if (data.email !== undefined) {
            if (!data.email.includes("@")) {
                throw new Error("Invalid email format");
            }
            this.props.email = data.email;
        }

        if (data.passwordHash !== undefined) {
            if (!data.passwordHash) {
                throw new Error("Password hash is required");
            }
            this.props.passwordHash = data.passwordHash;
        }

        this.props.updatedAt = new Date();
    }

    delete(): void {
        if (this.isDeleted) {
            throw new Error("User is already deleted");
        }

        this.props.deletedAt = new Date();
    }

    toObject(): UserProps {
        return { ...this.props };
    }
}