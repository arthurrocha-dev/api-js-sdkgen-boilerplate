import { UserRepository } from "../ports/user-repository.port";

export type GetUserByIdInput = {
    id: string;
};

export type GetUserByIdOutput = {
    id: string;
    email: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
};

export class GetUserByIdUseCase {
    constructor(private readonly usersRepository: UserRepository) {}

    async execute(input: GetUserByIdInput): Promise<GetUserByIdOutput> {
        const { id } = input;
        return {
            id,
            email: "",
            name: "",
            createdAt: new Date(),
            updatedAt: new Date(),
            deletedAt: null
        };
    }
}
