export interface DBUser {
    id: string;
    email: string;
    password_hash: string;
    name: string;
    created_at: Date;
    updated_at: Date;
    deleted_at: Date | null;
}

export type UserInsert = Omit<DBUser, "created_at" | "updated_at">;

export type UserUpdate = Partial<Omit<DBUser, "id" | "created_at">> & {
    updated_at: Date;
};
