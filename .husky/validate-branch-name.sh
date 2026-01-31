#!/bin/sh

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Pegar o nome da branch atual
BRANCH_NAME=$(git rev-parse --abbrev-ref HEAD)

# Branches protegidas (não podem receber commits diretos)
PROTECTED_BRANCHES="^(master|main|develop|staging|release)$"

# Padrão aceito: tipo/descricao
PATTERN="^(feat|fix|docs|style|refactor|perf|test|chore|revert|ci|build)\/[a-z0-9._-]+$"

echo "============================================================"
echo "==================== pre-commit started ===================="
echo "============================================================"

# Verificar se está em branch protegida
if echo "$BRANCH_NAME" | grep -qE "$PROTECTED_BRANCHES"; then
    echo "${RED}[ERROR] Commits diretos não são permitidos na branch: $BRANCH_NAME${NC}"
    echo ""
    echo "Branches protegidas: ${YELLOW}main, master, develop, staging, release${NC}"
    echo ""
    echo "Crie uma branch de feature/fix seguindo o padrão:"
    echo " -> ${YELLOW}tipo/descricao${NC}"
    echo " -> ${YELLOW}tipo/<taskID>/descricao${NC}"
    echo ""
    echo "============================================================"
    exit 1
elif echo "$BRANCH_NAME" | grep -qE "$PATTERN"; then
    echo "${GREEN}[OK]${NC} Nome da branch válido: ${YELLOW}$BRANCH_NAME${NC}"
    echo ""
    echo "============================================================"
    exit 0
else
    echo "${RED}✗ Nome da branch inválido: $BRANCH_NAME${NC}"
    echo ""
    echo "O nome da branch deve seguir o padrão:"
    echo "  ${YELLOW}tipo/descricao${NC}"
    echo ""
    echo "Tipos aceitos:"
    echo "  - feat      (nova funcionalidade)"
    echo "  - fix       (correção de bug)"
    echo "  - docs      (documentação)"
    echo "  - style     (formatação)"
    echo "  - refactor  (refatoração)"
    echo "  - perf      (performance)"
    echo "  - test      (testes)"
    echo "  - chore     (tarefas diversas)"
    echo "  - ci        (CI/CD)"
    echo "  - build     (build)"
    echo ""
    echo "Exemplos válidos:"
    echo "  ${GREEN}feat/user-authentication${NC}"
    echo "  ${GREEN}fix/login-bug${NC}"
    echo "  ${GREEN}refactor/clean-code${NC}"
    echo ""
    echo "============================================================"
    exit 1
fi
