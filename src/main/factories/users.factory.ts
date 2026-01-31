import { api } from "@/api.js";
import { UserService } from "@/application/services/user.service.js";
import { UserRepositoryImpl } from "@/infra/repositories/user.repository.example.js";
import { UsersController } from "@/presentation/controllers/users.controller.js";
import { Knex } from "knex";

export class UsersFactory {
    static createUsersController(db: Knex, apiInstance: typeof api): UsersController {
        const userRepository = new UserRepositoryImpl(db);
        const userService = new UserService(userRepository);

        return new UsersController(userService, apiInstance);
    }
}
