import { IUserRepository } from "../interfaces/user-repository.interface";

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
    constructor(private readonly usersRepository: IUserRepository) {}

    async execute(input: GetUserByIdInput): Promise<GetUserByIdOutput> {
        const { id } = input;

        const data = await this.usersRepository.findById(id);

        if (!data) {
            throw "User not found!";
        }

        return {
            id: data.id,
            email: data.email,
            name: data.name,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
            deletedAt: data.deletedAt ?? null
        };
    }
}
