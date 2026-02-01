import "dotenv/config";
import type { Knex } from "knex";

const config: { [key: string]: Knex.Config } = {
    development: {
        client: "mysql2",
        connection: {
            host: process.env.MYSQL_HOST ?? "",
            port: parseInt(process.env.MYSQL_PORT ?? "3306"),
            user: process.env.MYSQL_USER ?? "",
            password: process.env.MYSQL_PASSWORD ?? "",
            database: process.env.MYSQL_DATABASE ?? "",

            ssl: false
        },
        migrations: {
            tableName: "migrations",
            directory: "./src/infra/migrations",
            extension: "ts"
        },
        seeds: {
            directory: "./src/infra/seeds",
            extension: "ts"
        }
    },

    production: {
        client: "mysql2",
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
            directory: "./src/infra/migrations",
            extension: "ts"
        },
        seeds: {
            directory: "./src/infra/seeds",
            extension: "ts"
        }
    }
};

export default config;
