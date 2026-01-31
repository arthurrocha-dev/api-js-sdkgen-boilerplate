export class DomainError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "DomainError";
    }
}

export class EntityNotFoundError extends DomainError {
    constructor(entityName: string, id: string) {
        super(`${entityName} with id ${id} not found`);
        this.name = "EntityNotFoundError";
    }
}

export class InvalidEntityError extends DomainError {
    constructor(message: string) {
        super(message);
        this.name = "InvalidEntityError";
    }
}
