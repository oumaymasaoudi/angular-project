# Angular Project Automation

Ce repository contient:

- un script Node.js pour automatiser la creation d'un projet Angular
- un exemple de projet Angular genere
- une base de documentation pour une presentation technique (jury / LinkedIn)

## Objectif

Automatiser, en une seule commande, le workflow suivant:

1. Creation d'un projet Angular
2. Initialisation Git locale
3. Creation d'un repository GitHub
4. Push de la branche `main`

## Contenu du repository

- `create-angular-project.js`: script principal d'automatisation
- `new-project/`: exemple de projet Angular genere
- `README.md`: documentation du projet

## Prerequis

- Node.js (avec `npm` et `npx`)
- Git
- GitHub CLI (`gh`)
- Authentification GitHub CLI:
  - `gh auth login`

## Utilisation

Depuis la racine du repository:

```bash
node create-angular-project.js <nom-du-projet> [private|public]
```

Exemples:

```bash
node create-angular-project.js mon-projet private
node create-angular-project.js app-demo public
```

## Ce que fait le script

- valide les arguments (`projectName`, visibilite)
- verifie la presence des outils requis
- verifie la configuration Git (`user.name`, `user.email`)
- verifie la connexion GitHub CLI
- cree un projet Angular avec `npx @angular/cli@latest`
- initialise Git et cree le premier commit
- cree le repository distant puis pousse `main`

## Compatibilite

- Windows
- macOS
- Linux

Le script inclut une gestion specifique Windows pour les executables `.cmd` (`npx.cmd`, `npm.cmd`) afin d'eviter les erreurs de type `ENOENT` / `EINVAL`.

## Demonstration rapide

```bash
node create-angular-project.js demo-jury private
```

Resultat attendu:

- dossier Angular cree
- repository GitHub cree
- code pousse sur `main`

## Bonnes pratiques

- utiliser un nom de projet simple: `a-z`, `0-9`, `-`
- ne pas lancer le script dans un dossier deja existant avec le meme nom
- verifier `gh auth status` avant la demo

## Roadmap

- ajout d'options CLI avancees (`--description`, `--skip-install`, `--org`)
- mode `--dry-run`
- tests automatises (unitaire + integration)
- publication en package npm

## Auteur

Projet realise par **oumaymasaoudi**.