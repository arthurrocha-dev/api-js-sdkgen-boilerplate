import type { api } from "@/api.js";

export abstract class BaseController {
    constructor(protected readonly apiInstance: typeof api) {
        this.registerRoutes();
    }
    protected abstract registerRoutes(): void;
}