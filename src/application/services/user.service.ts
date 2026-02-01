import { IUserRepository } from "../interfaces/user-repository.interface";
import { GetUserByIdUseCase } from "../use-cases/get-user-by-id-use-case";

export class UserService {
    private readonly getUserByIdUseCase: GetUserByIdUseCase;

    constructor(userRepository: IUserRepository) {
        this.getUserByIdUseCase = new GetUserByIdUseCase(userRepository);
    }

    async getUserById(id: string) {
        return this.getUserByIdUseCase.execute({ id });
    }
}
