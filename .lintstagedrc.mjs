export default {
    "*.{ts,tsx}": [
        "prettier --write",
        "eslint --fix",
        () => "tsc --noEmit" // Roda typecheck em todo o projeto
    ]
};
