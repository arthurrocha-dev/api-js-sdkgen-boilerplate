import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Post } from "../../domain/entities/post.entity.js";
import { EntityNotFoundError } from "../../domain/errors/domain.error.js";
import type { PostRepository } from "../ports/post-repository.port.js";
import { GetPostUseCase } from "./get-post.use-case.js";

describe("GetPostUseCase", () => {
    let useCase: GetPostUseCase;
    let mockPostRepository: jest.Mocked<PostRepository>;

    beforeEach(() => {
        mockPostRepository = {
            findById: jest.fn<PostRepository["findById"]>(),
            findAll: jest.fn<PostRepository["findAll"]>(),
            save: jest.fn<PostRepository["save"]>(),
            update: jest.fn<PostRepository["update"]>(),
            delete: jest.fn<PostRepository["delete"]>()
        };
        useCase = new GetPostUseCase(mockPostRepository);
    });

    describe("execute", () => {
        it("should return post when found and not deleted", async () => {
            const mockPost = Post.create({
                id: "123e4567-e89b-12d3-a456-426614174000",
                title: "Test Title",
                body: "Test Body",
                authorName: "John Doe"
            });

            mockPostRepository.findById.mockResolvedValue(mockPost);

            const result = await useCase.execute({ id: "123e4567-e89b-12d3-a456-426614174000" });

            expect(result).toEqual({
                id: "123e4567-e89b-12d3-a456-426614174000",
                title: "Test Title",
                body: "Test Body",
                authorName: "John Doe",
                createdAt: expect.any(Date)
            });
            expect(mockPostRepository.findById).toHaveBeenCalledWith("123e4567-e89b-12d3-a456-426614174000");
        });

        it("should throw EntityNotFoundError when post not found", async () => {
            mockPostRepository.findById.mockResolvedValue(null);

            await expect(useCase.execute({ id: "nonexistent-id" })).rejects.toThrow(EntityNotFoundError);

            expect(mockPostRepository.findById).toHaveBeenCalledWith("nonexistent-id");
        });

        it("should throw EntityNotFoundError when post is deleted", async () => {
            const deletedPost = Post.create({
                id: "123e4567-e89b-12d3-a456-426614174000",
                title: "Deleted Post",
                body: "This post was deleted",
                authorName: "John Doe",
                deletedAt: new Date()
            });

            mockPostRepository.findById.mockResolvedValue(deletedPost);

            await expect(useCase.execute({ id: "123e4567-e89b-12d3-a456-426614174000" })).rejects.toThrow(EntityNotFoundError);
        });
    });
});
