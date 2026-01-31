export default {
    extends: ["@commitlint/config-conventional"],
    rules: {
        "type-enum": [
            2,
            "always",
            [
                "feat", // Nova funcionalidade
                "fix", // Correção de bug
                "docs", // Apenas documentação
                "style", // Formatação, ponto e vírgula, etc (sem mudança de código)
                "refactor", // Refatoração de código
                "perf", // Melhoria de performance
                "test", // Adição ou correção de testes
                "chore", // Alterações no processo de build ou ferramentas auxiliares
                "revert", // Reverter commit anterior
                "ci", // Mudanças em arquivos de CI
                "build" // Mudanças no sistema de build ou dependências externas
            ]
        ],
        "subject-case": [2, "never", ["upper-case"]]
    }
};
