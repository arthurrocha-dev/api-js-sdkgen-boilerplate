import knex from "knex";

export const mysql = knex({
    client: "mysql2",
    connection: {
        host: process.env.MYSQL_HOST ?? "localhost",
        port: parseInt(process.env.MYSQL_PORT ?? "3306"),
        user: process.env.MYSQL_USER ?? "we_finance_user",
        password: process.env.MYSQL_PASSWORD ?? "we_finance_password",
        database: process.env.MYSQL_DATABASE ?? "we_finance"
    },
    migrations: {
        tableName: "migrations",
        directory: "./src/infra/migrations"
    },
    seeds: {
        directory: "./src/infra/seeds"
    }
});
