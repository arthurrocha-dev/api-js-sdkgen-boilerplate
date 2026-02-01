import { api } from "@/api";
import { UserService } from "@/application/services/user.service";
import { UserRepository } from "@/infra/repositories/user.repository";
import { UsersController } from "@/presentation/controllers/users.controller";
import { Knex } from "knex";

export class UsersFactory {
    static createUsersController(db: Knex, apiInstance: typeof api): UsersController {
        const userRepository = new UserRepository(db);

        const userService = new UserService(userRepository);

        return new UsersController(userService, apiInstance);
    }
}
