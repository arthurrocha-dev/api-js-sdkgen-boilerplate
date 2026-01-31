import knex from "knex";

export const mysql = knex({
    client: "mysql",
    connection: {
        host: process.env.MYSQL_HOST ?? "",
        port: parseInt(process.env.MYSQL_PORT ?? "3306"),
        user: process.env.MYSQL_USER ?? "",
        password: process.env.MYSQL_PASSWORD ?? "",
        database: process.env.MYSQL_DATABASE ?? ""
    },
    migrations: {
        tableName: "migrations",
        directory: "./src/infra/migrations"
    },
    seeds: {
        directory: "./src/infra/seeds"
    }
});
