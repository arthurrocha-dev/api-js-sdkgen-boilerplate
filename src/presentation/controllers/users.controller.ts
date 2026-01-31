import { api } from "@/api.js";
import { UserService } from "@/application/services/user.service.js";
import { EntityNotFoundError } from "@/domain/errors/domain.error.js";
import { BaseController } from "./base.controller.js";

export class UsersController extends BaseController {
    constructor(
        private readonly userService: UserService,
        apiInstance: typeof api
    ) {
        super(apiInstance);
    }

    protected registerRoutes(): void {
        this.apiInstance.fn.getUser = async (_ctx, { id }) => {
            return await this.getUser(id);
        };
    }

    private async getUser(id: string) {
        try {
            const result = await this.userService.getUserById(id);

            return {
                id: result.id,
                email: result.email,
                name: result.name,
                createdAt: result.createdAt,
                updatedAt: result.updatedAt,
                deletedAt: result.deletedAt
            };
        } catch (error) {
            if (error instanceof EntityNotFoundError) {
                throw new Error(`User not found: ${id}`);
            }

            throw error;
        }
    }
}
