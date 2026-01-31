import fs from "fs";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SCHEMAS_DIR = path.join(__dirname, "../src/schemas");
const API_FILE = path.join(__dirname, "../src/api.sdkgen");

const bold = "\x1b[1m";
const reset = "\x1b[0m";
const yellow = "\x1b[93m";
const green = "\x1b[92m";
const red = "\x1b[91m";

const schemaName = process.argv[2];

if (!schemaName) {
    console.error(`${bold}${red}[error] Nome do schema não fornecido${reset}`);
    console.log(`\n${bold}Uso:${reset} ${yellow}pnpm sdkgen:create <nome-do-schema> ${reset}`);
    console.log(`${bold}Exemplo:${reset} pnpm sdkgen:create products`);
    process.exit(1);
}

if (!/^[a-z][a-z0-9_-]*$/i.test(schemaName)) {
    console.error(`${bold}${red}[error] Nome do schema inválido${reset}`);
    console.log(`O nome deve começar com uma letra e conter apenas letras, números, hífens ou underscores.`);
    process.exit(1);
}

const schemaFilePath = path.join(SCHEMAS_DIR, `${schemaName}.sdkgen`);

if (fs.existsSync(schemaFilePath)) {
    console.error(`${bold}${red}[error] Schema já existe: ${schemaFilePath}${reset}`);
    process.exit(1);
}

if (!fs.existsSync(SCHEMAS_DIR)) {
    fs.mkdirSync(SCHEMAS_DIR, { recursive: true });
    console.log(`${bold}${yellow}[info] Criado diretório: ${SCHEMAS_DIR}${reset}`);
}

const schemaTemplate = `type ${schemaName.charAt(0).toUpperCase() + schemaName.slice(1)} {
    @description Unique identifier
    id: uuid
    @description Creation Date
    createdAt: datetime
    @description Deletion Date
    deletedAt: datetime?
}

@description Get ${schemaName} by ID
@rest GET /${schemaName}/{id}
fn get${schemaName.charAt(0).toUpperCase() + schemaName.slice(1)}(id: string): ${schemaName.charAt(0).toUpperCase() + schemaName.slice(1)}
`;

fs.writeFileSync(schemaFilePath, schemaTemplate, "utf-8");
console.log(`${green}✓${reset} ${bold}Criado:${reset} ${schemaFilePath}`);

const apiContent = fs.readFileSync(API_FILE, "utf-8");
const newImport = `import "./schemas/${schemaName}"`;

if (apiContent.includes(newImport)) {
    console.log(`${yellow}⚠${reset} ${bold}Import já existe em api.sdkgen${reset}`);
} else {
    const updatedContent = apiContent.trim() + `\n${newImport}\n`;
    fs.writeFileSync(API_FILE, updatedContent, "utf-8");
    console.log(`${green}✓${reset} ${bold}Adicionado import em api.sdkgen${reset}`);
}

console.log(`\n${bold}Próximos passos:${reset}`);
console.log(`  1. Edite o schema: ${schemaFilePath}`);
console.log(`  2. Execute: ${bold}pnpm sdkgen${reset} para gerar a API`);
