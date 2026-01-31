/* eslint-disable */
import { BaseApiConfig, Context, Fatal } from "@sdkgen/node-runtime";
export { Fatal } from "@sdkgen/node-runtime";

export interface User {
    id: string
    email: string
    name: string
    createdAt: Date
    updatedAt: Date
    deletedAt: Date | null
}

export interface CreateUserRequest {
    name: string
    email: string
    password: string
}

export class ApiConfig<ExtraContextT> extends BaseApiConfig<ExtraContextT> {
    declare fn: {
        getUser: (ctx: Context & ExtraContextT, args: {id: string}) => Promise<User>
        createUser: (ctx: Context & ExtraContextT, args: {newProduct: CreateUserRequest}) => Promise<User>
    }

    astJson = {
        annotations: {
            "fn.getUser.id": [
                {
                    type: "description",
                    value: "User unique indentifier (uuid)"
                }
            ],
            "fn.getUser": [
                {
                    type: "description",
                    value: "List a user by ID"
                },
                {
                    type: "rest",
                    value: {
                        bodyVariable: null,
                        headers: [],
                        method: "GET",
                        path: "/users/{id}",
                        pathVariables: [
                            "id"
                        ],
                        queryVariables: []
                    }
                }
            ],
            "fn.createUser": [
                {
                    type: "rest",
                    value: {
                        bodyVariable: "newProduct",
                        headers: [],
                        method: "POST",
                        path: "/users",
                        pathVariables: [],
                        queryVariables: []
                    }
                }
            ]
        },
        errors: [
            "Fatal"
        ],
        functionTable: {
            getUser: {
                args: {
                    id: "uuid"
                },
                ret: "User"
            },
            createUser: {
                args: {
                    newProduct: "CreateUserRequest"
                },
                ret: "User"
            }
        },
        typeTable: {
            User: {
                id: "uuid",
                email: "string",
                name: "string",
                createdAt: "datetime",
                updatedAt: "datetime",
                deletedAt: "datetime?"
            },
            CreateUserRequest: {
                name: "string",
                email: "string",
                password: "string"
            }
        }
    } as const
}

export const api = new ApiConfig<{}>();
