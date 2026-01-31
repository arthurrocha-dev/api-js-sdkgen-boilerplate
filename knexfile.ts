import type { Knex } from "knex";

const config: { [key: string]: Knex.Config } = {
    development: {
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
    },

    production: {
        client: "mysql",
        connection: {
            host: process.env.MYSQL_HOST ?? "",
            port: parseInt(process.env.MYSQL_PORT ?? "3306"),
            user: process.env.MYSQL_USER ?? "",
            password: process.env.MYSQL_PASSWORD ?? "",
            database: process.env.MYSQL_DATABASE ?? ""
        },
        pool: {
            min: 2,
            max: 10
        },
        migrations: {
            tableName: "migrations",
            directory: "./src/infra/migrations"
        },
        seeds: {
            directory: "./src/infra/seeds"
        }
    }
};

export default config;
