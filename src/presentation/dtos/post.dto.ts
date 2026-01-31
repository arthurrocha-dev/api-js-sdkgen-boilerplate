export type GetPostResponseDto = {
    id: string;
    title: string;
    body: string;
    createdAt: Date;
    author: {
        name: string;
    };
};

export type CreatePostRequestDto = {
    title: string;
    body: string;
    authorName: string;
};

export type UpdatePostRequestDto = {
    title?: string;
    body?: string;
};

export type ListPostsResponseDto = {
    posts: Array<{
        id: string;
        title: string;
        body: string;
        createdAt: Date;
        authorName: string;
    }>;
    total: number;
};
