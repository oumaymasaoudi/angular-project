#!/usr/bin/env node

// Importe execFileSync pour lancer des commandes terminal de facon synchrone
// (chaque etape doit finir avant de passer a la suivante).
const { execFileSync } = require("child_process");
// fs: verifie si le dossier projet existe deja.
const fs = require("fs");
// path: construit des chemins fiables selon l'OS.
const path = require("path");

// Argument 1: nom du projet Angular.
const projectName = process.argv[2];
// Argument 2: visibilite GitHub (par defaut: private).
const visibility = process.argv[3] || "private"; // private | public
// Nom de projet: minuscules/chiffres/tirets uniquement.
const VALID_PROJECT_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Controle minimum: l'utilisateur doit fournir un nom de projet.
if (!projectName) {
    console.log("Usage: node create-angular-project.js <nom-du-projet> [private|public]");
    process.exit(1);
}

// On limite la visibilite a deux choix explicites.
if (!["private", "public"].includes(visibility)) {
    console.log("Erreur: visibility doit être 'private' ou 'public'.");
    process.exit(1);
}

// Validation defensive: evite les noms ambigus/casses dans les commandes.
if (!VALID_PROJECT_NAME.test(projectName)) {
    console.log("Erreur: nom de projet invalide.");
    console.log("Utilise seulement des lettres minuscules, chiffres et tirets (ex: mon-projet-1).");
    process.exit(1);
}

// Affiche proprement la commande executee dans les logs.
function formatCmd(command, args = []) {
    return [command, ...args].join(" ");
}

// Sur Windows, certaines commandes npm passent via des wrappers .cmd.
function resolveExecutable(command) {
    if (process.platform !== "win32") {
        return command;
    }

    // npm/npx sont generalement exposes en .cmd sous Windows.
    if (["npm", "npx"].includes(command)) {
        return `${command}.cmd`;
    }

    return command;
}

// Lance une commande en mode synchrone avec affichage des logs en direct.
function run(command, args = [], options = {}) {
    const executable = resolveExecutable(command);
    console.log(`\n> ${formatCmd(executable, args)}`);
    try {
        execFileSync(executable, args, {
            // "inherit": on voit la sortie de la commande en temps reel.
            stdio: "inherit",
            ...options,
        });
    } catch (error) {
        // Fallback Windows: certains environnements echouent en spawn direct sur .cmd.
        if (
            process.platform === "win32" &&
            executable.endsWith(".cmd") &&
            (error.code === "EINVAL" || error.code === "ENOENT")
        ) {
            const quotedArgs = args.map((arg) =>
                /[\s"]/u.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg
            );
            // Construction d'une ligne de commande "safe" pour cmd.exe.
            const cmdLine = `${executable} ${quotedArgs.join(" ")}`.trim();
            execFileSync("cmd.exe", ["/d", "/s", "/c", cmdLine], {
                stdio: "inherit",
                ...options,
            });
            return;
        }
        throw error;
    }
}

// Verifie si une commande existe dans l'environnement (PATH).
function exists(command) {
    try {
        // where (Windows) / which (macOS/Linux): meme objectif, commandes differentes.
        const checkCommand = process.platform === "win32" ? "where" : "which";
        const checkArgs =
            process.platform === "win32"
                ? [resolveExecutable(command)]
                : [command];
        execFileSync(checkCommand, checkArgs, { stdio: "ignore" });
        return true;
    } catch {
        return false;
    }
}

function checkRequiredTools() {
    // Outils minimaux requis pour creer, versionner et publier le projet.
    const tools = ["node", "npm", "npx", "git", "gh"];
    const missing = tools.filter((tool) => !exists(tool));

    if (missing.length > 0) {
        console.log("Erreur: outils manquants :", missing.join(", "));
        console.log("Installe-les avant de lancer le script.");
        process.exit(1);
    }
}

// Verifie que Git est correctement configure (auteur des commits).
function ensureGitConfig() {
    let gitName = "";
    let gitEmail = "";

    try {
        gitName = execFileSync("git", ["config", "--global", "user.name"], {
            encoding: "utf8",
        }).trim();
    } catch { }

    try {
        gitEmail = execFileSync("git", ["config", "--global", "user.email"], {
            encoding: "utf8",
        }).trim();
    } catch { }

    // On n'ecrit pas automatiquement la config globale de l'utilisateur.
    // Le script donne les commandes a executer manuellement.
    if (!gitName || !gitEmail) {
        console.log("Erreur: configuration git incomplète.");
        console.log("Configure d'abord:");
        console.log('  git config --global user.name "Ton Nom"');
        console.log('  git config --global user.email "ton.email@example.com"');
        process.exit(1);
    }
}

// Verifie que GitHub CLI est connecte avant de creer le depot distant.
function ensureGithubAuth() {
    try {
        execFileSync("gh", ["auth", "status"], { stdio: "ignore" });
        console.log("GitHub CLI déjà connecté.");
    } catch {
        console.log("GitHub CLI non connecté. Lancement de gh auth login...");
        run("gh", ["auth", "login"]);
    }
}

// Cree un projet Angular neuf dans le dossier courant.
function createAngularProject() {
    const projectPath = path.join(process.cwd(), projectName);

    // Evite d'ecraser un projet deja existant.
    if (fs.existsSync(projectPath)) {
        console.log(`Erreur: le dossier '${projectName}' existe déjà.`);
        process.exit(1);
    }

    // npx rend l'appel Angular CLI plus fiable entre Windows/macOS/Linux.
    run("npx", ["--yes", "@angular/cli@latest", "new", projectName, "--routing", "--style=scss", "--skip-git", "--defaults"]);
    process.chdir(projectPath);
}

function initGitAndGithub() {
    // Initialisation locale, creation du repo distant, puis publication.
    // 1) Initialiser le depot local
    run("git", ["init"]);
    // 2) Forcer la branche principale a "main"
    run("git", ["branch", "-M", "main"]);
    // 3) Ajouter tous les fichiers generes
    run("git", ["add", "."]);
    // 4) Premier commit
    run("git", ["commit", "-m", "Initial commit"]);
    // 5) Creer le depot GitHub et ajouter origin
    run("gh", ["repo", "create", projectName, `--${visibility}`, "--source=.", "--remote=origin", "--description", `Angular app: ${projectName}`]);
    // 6) Pousser main vers le depot distant
    run("git", ["push", "-u", "origin", "main"]);
}

try {
    // Pipeline principal: verifier -> creer -> publier.
    checkRequiredTools();
    ensureGitConfig();
    ensureGithubAuth();
    createAngularProject();
    initGitAndGithub();

    console.log(`\nProjet '${projectName}' créé avec succès.`);
} catch (error) {
    // Point unique de gestion d'erreur pour afficher un message propre.
    console.error("\nErreur pendant l'exécution du script.");
    if (error && error.message) {
        console.error(error.message);
    }
    process.exit(1);
}