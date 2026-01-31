import bcrypt from "bcryptjs";
import { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
    await knex("users").del();

    const passwordHash = await bcrypt.hash("password123", 10);

    await knex("users").insert([
        {
            email: "admin@wefinance.com",
            password_hash: passwordHash,
            name: "Admin User",
            created_at: knex.fn.now(),
            updated_at: knex.fn.now(),
            deleted_at: null
        },
        {
            email: "john.doe@example.com",
            password_hash: passwordHash,
            name: "John Doe",
            created_at: knex.fn.now(),
            updated_at: knex.fn.now(),
            deleted_at: null
        },
        {
            email: "jane.smith@example.com",
            password_hash: passwordHash,
            name: "Jane Smith",
            created_at: knex.fn.now(),
            updated_at: knex.fn.now(),
            deleted_at: null
        },
        {
            email: "bob.wilson@example.com",
            password_hash: passwordHash,
            name: "Bob Wilson",
            created_at: knex.fn.now(),
            updated_at: knex.fn.now(),
            deleted_at: null
        }
    ]);

    console.info("✅ Seeds de usuários criados com sucesso!");
    console.info("📧 Email: admin@wefinance.com | Senha: password123");
}
