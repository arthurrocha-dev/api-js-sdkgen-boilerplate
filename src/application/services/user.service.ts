import { GetUserByIdUseCase } from "../use-cases/get-user-by-id-use-case.js";
import { UserRepository } from "../ports/user-repository.port.js";

export class UserService {
    private readonly getUserByIdUseCase: GetUserByIdUseCase;

    constructor(userRepository: UserRepository) {
        this.getUserByIdUseCase = new GetUserByIdUseCase(userRepository);
    }

    async getUserById(id: string) {
        return this.getUserByIdUseCase.execute({ id });
    }
}
