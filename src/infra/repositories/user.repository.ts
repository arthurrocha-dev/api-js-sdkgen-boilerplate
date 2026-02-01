import type { Knex } from "knex";

import { IUserRepository } from "@/application/interfaces/user-repository.interface";
import { User, UserProps } from "@/domain/entities/user.entity.js";
import type { DBUser } from "@/infra/database/types/user.table.js";

export class UserRepository implements IUserRepository {
    private readonly tableName = "users";

    constructor(private readonly db: Knex) {}

    async findById(id: string): Promise<User | null> {
        const row = await this.db<DBUser>(this.tableName).where({ id }).first();

        return row ? this.toDomain(row) : null;
    }

    async findByEmail(email: string): Promise<User | null> {
        const row = await this.db<DBUser>(this.tableName).where({ email }).whereNull("deleted_at").first();

        return row ? this.toDomain(row) : null;
    }

    async findAll(): Promise<User[]> {
        const rows = await this.db<DBUser>(this.tableName).whereNull("deleted_at").orderBy("created_at", "desc");
        return rows.map((row) => this.toDomain(row));
    }

    async save(user: User): Promise<void> {
        const record = this.toRecord(user);
        await this.db<DBUser>(this.tableName).insert(record);
    }

    async update(user: User): Promise<void> {
        const record = this.toRecord(user);
        await this.db<DBUser>(this.tableName).where({ id: user.id }).update(record);
    }

    async delete(id: string): Promise<void> {
        await this.db<DBUser>(this.tableName).where({ id }).update({
            deleted_at: this.db.fn.now()
        });
    }

    async hardDelete(id: string): Promise<void> {
        await this.db<DBUser>(this.tableName).where({ id }).delete();
    }

    private toDomain(record: DBUser): User {
        const props: UserProps = {
            id: record.id,
            email: record.email,
            name: record.name,
            createdAt: record.created_at,
            updatedAt: record.updated_at,
            ...(record.password && { password: record.password }),
            ...(record.deleted_at && { deletedAt: record.deleted_at })
        };

        return User.restore(props);
    }

    private toRecord(user: User): DBUser {
        const props = user.toObject();

        return {
            id: props.id,
            email: props.email,
            name: props.name,
            created_at: props.createdAt,
            updated_at: props.updatedAt,
            deleted_at: props.deletedAt ?? null,
            ...(props.password && { password: props.password })
        };
    }
}
