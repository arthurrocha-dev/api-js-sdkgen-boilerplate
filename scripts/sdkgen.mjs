import { spawn } from "child_process";
import fs from "fs";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const API_FILE = path.join(__dirname, "../src/api.sdkgen");
const OUTPUT_DIR = path.join(__dirname, "../src/generated");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "contract.ts");

const bold = "\x1b[1m";
const reset = "\x1b[0m";
const yellow = "\x1b[93m";
const green = "\x1b[92m";
const red = "\x1b[91m";
const gray = "\x1b[90m";
const blueNeon = "\x1b[96m";

function generateFinalMessage(params) {
    const statusColor = getStatusColor(params.status);
    const totalWidth = OUTPUT_FILE.length + params.status.length + 8;
    const statusText = ` ${params.status} `;
    const paddingSize = Math.max(0, Math.floor((totalWidth - statusText.length) / 2));
    const left = "=".repeat(paddingSize);
    const right = "=".repeat(totalWidth - paddingSize - statusText.length);
    const titleLineText = `${left}${statusText}${right}`;
    const line = "=".repeat(totalWidth);

    console.log();
    console.log(`${bold}${statusColor}${line}${reset}`);
    console.log(`${bold}${statusColor}${titleLineText}${reset}`);
    console.log(`${bold}${statusColor}${line}${reset}`);

    console.log(`${statusColor}# ${gray}File:${reset} ${statusColor}${OUTPUT_FILE}${reset}`);
    console.log(`${statusColor}# ${gray}Status:${reset} ${statusColor}${params.status}${reset}`);
    console.log(`${statusColor}# ${gray}Schemas Processados:${reset} ${statusColor}${params.schemas.length}${reset}`);
    console.log(`${statusColor}# ${gray}Output File Size:${reset} ${statusColor}${params.sizeInKB.toFixed(2)} KB${reset}`);
    console.log(`${statusColor}# ${gray}Errors:${reset} ${statusColor}${params.errorCount} errors${reset}`);

    console.log(`${bold}${statusColor}${line}${reset}`);
    console.log();
}

function getStatusColor(status) {
    if (status === "SUCCESS") return green;
    if (status === "FAIL") return red;
    return yellow;
}

function printSDKGENStylized() {
    const letters = {
        S: ["   ███████  ", "  ██        ", "  ██        ", "   ██████   ", "        ██  ", "        ██  ", "   ███████  "],
        D: ["  ██████    ", "  ██   ██   ", "  ██    ██  ", "  ██    ██  ", "  ██   ██   ", "  ██   ██   ", "  ██████    "],
        K: ["  ██   ██   ", "  ██  ██    ", "  ██ ██     ", "  ████      ", "  ██ ██     ", "  ██  ██    ", "  ██   ██   "],
        G: ["   ██████   ", "  ██        ", "  ██        ", "  ██  ███   ", "  ██    ██  ", "  ██    ██  ", "   █████    "],
        E: ["  ███████   ", "  ██        ", "  ██        ", "  █████     ", "  ██        ", "  ██        ", "  ███████   "],
        N: ["  ██    ██  ", "  ███   ██  ", "  ██ █  ██  ", "  ██  █ ██  ", "  ██   ███  ", "  ██    ██  ", "  ██    ██  "]
    };

    const word = "SDKGEN";

    for (let i = 0; i < 7; i++) {
        let line = "";
        let offset = 0; // para itálico
        for (const char of word) {
            line += " ".repeat(offset) + letters[char][i] + "  ";
        }

        console.log(`${blueNeon}${line}${reset}`);
    }
}

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    console.info(`${bold}${yellow}[info] Criado diretório: ${OUTPUT_DIR}${reset}`);
}

if (!fs.existsSync(API_FILE)) {
    console.error(`${bold}${red}[error] Arquivo não encontrado: ${API_FILE}${reset}`);
    process.exit(1);
}

// Ler o arquivo api.sdkgen e extrair os imports
const apiContent = fs.readFileSync(API_FILE, "utf-8");
const importRegex = /import\s+"\.\/schemas\/(.+)"/g;
const schemas = [];
let match;

while ((match = importRegex.exec(apiContent)) !== null) {
    schemas.push(match[1]);
}

printSDKGENStylized();

console.log(`\n${bold}Gerando API a partir de ${schemas.length} schema(s):${reset}\n`);

// Executar sdkgen e capturar erros
const sdkgen = spawn("npx", ["sdkgen", API_FILE, "-o", OUTPUT_FILE, "-t", "typescript_nodeserver"], {
    cwd: path.join(__dirname, ".."),
    stdio: ["inherit", "pipe", "pipe"]
});

let errorOutput = "";
let stdoutOutput = "";

sdkgen.stdout.on("data", (data) => {
    stdoutOutput += data.toString();
});

sdkgen.stderr.on("data", (data) => {
    errorOutput += data.toString();
    process.stderr.write(data);
});

sdkgen.on("close", (code) => {
    if (code === 0) {
        // Mostrar estrutura com OK
        schemas.forEach((schema, index) => {
            const isLast = index === schemas.length - 1;
            const prefix = isLast ? "└─" : "├─";
            console.log(`  ${gray}${prefix}${reset} ${green}[OK]${reset} ${schema}.sdkgen`);
        });

        const stats = fs.statSync(OUTPUT_FILE);
        const sizeInKB = Number(stats.size) / 1024;

        generateFinalMessage({
            status: "SUCCESS",
            schemas: schemas,
            sizeInKB: sizeInKB,
            color: gray,
            errorCount: 0
        });
    } else {
        console.log();

        // Tentar identificar qual arquivo causou o erro
        const failedSchemas = new Set();
        schemas.forEach((schema) => {
            if (errorOutput.includes(schema) || errorOutput.includes(`${schema}.sdkgen`)) {
                failedSchemas.add(schema);
            }
        });

        // Mostrar resultado de cada schema
        let errorCount = 0;
        schemas.forEach((schema, index) => {
            const isLast = index === schemas.length - 1;
            const prefix = isLast ? "└─" : "├─";

            if (failedSchemas.has(schema)) {
                console.log(`  ${gray}${prefix}${reset} ${red}[ERROR]${reset} ${schema}.sdkgen`);
                errorCount++;
            } else {
                console.log(`  ${gray}${prefix}${reset} ${green}[OK]${reset} ${schema}.sdkgen`);
            }
        });

        const stats = fs.statSync(OUTPUT_FILE);
        const sizeInKB = Number(stats.size) / 1024;

        generateFinalMessage({
            status: "FAIL",
            schemas: schemas,
            sizeInKB: sizeInKB,
            color: gray,
            errorCount: errorCount
        });

        process.exit(1);
    }
});
