# Order Report Refactoring

## Installation

### Prérequis

- Node.js version 20.x
- Yarn version 1.22.x

### Commandes

```bash
yarn install
```

## Exécution

### Exécuter le code refactoré

```bash
yarn start
```

### Exécuter les tests

```bash
yarn test
```

### Comparer avec le legacy (validation)

```bash
yarn test
```

## Choix de Refactoring

### Problèmes Identifiés dans le Legacy

1. **God Function** : La fonction `run()` faisait tout — parsing, calculs, formatage et I/O dans une seule fonction de 200+ lignes.
   - Impact : Impossible à tester unitairement, difficile à lire et à maintenir.

2. **Duplication de code** : Le même pattern `readFileSync + split('\n') + filter` répété 5 fois pour chaque CSV.
   - Impact : Un bug dans le parsing devait être corrigé 5 fois.

3. **Magic numbers** : Constantes non nommées (`0.2`, `50`, `200`, `0.03`) dispersées dans le code.
   - Impact : Impossible de comprendre leur signification sans contexte.

4. **Types `any`** : Toutes les entités typées comme `any`.
   - Impact : Pas de sécurité de type, erreurs silencieuses au runtime.

5. **Mélange des responsabilités** : Calculs, formatage et I/O dans la même boucle.
   - Impact : Impossible d'isoler et tester la logique métier.

### Solutions Apportées

1. **Extraction du parsing CSV** : Création de `src/io/csvReader.ts` avec une fonction `readCsvLines()` partagée et une fonction dédiée par entité (`parseCustomers`, `parseOrders`, `parseProducts`, `parseShippingZone`, `parsePromotions`).
   - Justification : DRY — une seule implémentation du parsing, facile à modifier.

2. **Modèles typés** : Création de `src/types.ts` avec des interfaces pour `Customer`, `Order`, `Product`, `ShippingZone`, `Promotion`.
   - Justification : Sécurité de type, documentation implicite, détection d'erreurs à la compilation.

3. **Fonctions pures de calcul** : Extraction de toute la logique métier dans `src/core/calculator.ts`.
   - Justification : Fonctions testables unitairement, sans effets de bord.

4. **Séparation du formatage** : Création de `src/core/reportBuilder.ts` dédié à la construction du rapport.
   - Justification : Le formatage peut évoluer indépendamment de la logique métier.

5. **Isolation des I/O** : `src/io/fileWriter.ts` contient uniquement `console.log` et `fs.writeFileSync`.
   - Justification : Les effets de bord sont aux extrémités du flux, la logique centrale est pure.

### Architecture Choisie

```
src/
  io/
    csvReader.ts      — lecture et parsing des 5 fichiers CSV
    fileWriter.ts     — écriture console et fichier JSON
  core/
    calculator.ts     — toute la logique métier (calculs purs)
    reportBuilder.ts  — construction des lignes du rapport
  app/
    main.ts           — orchestration du flux complet
  types.ts            — interfaces et modèles de données
  index.ts            — point d'entrée, appelle main()
```

Flux de données : `index.ts` → `main.ts` → `csvReader` (données) → `calculator` (calculs) → `reportBuilder` (formatage) → `fileWriter` (I/O)

### Exemples Concrets

**Exemple 1 : Extraction du parsing CSV**

- Problème : `fs.readFileSync + split('\n') + filter` dupliqué 5 fois
- Solution : Fonction `readCsvLines(filePath)` partagée, appelée par chaque parser

**Exemple 2 : Remplacement des magic numbers**

- Problème : `morningBonus = lineTotal * 0.03` — que signifie `0.03` ?
- Solution : Constante nommée `MORNING_BONUS_RATE = 0.03` dans `calculator.ts`

**Exemple 3 : Séparation I/O / logique**

- Problème : `console.log` et `fs.writeFileSync` au milieu des calculs
- Solution : `buildReport()` retourne une string pure, `main.ts` passe le résultat à `fileWriter`

## Limites et Améliorations Futures

### Ce qui n'a pas été fait (par manque de temps)

- [ ] Tests unitaires pour chaque fonction pure de `calculator.ts`
- [ ] Tests unitaires pour `reportBuilder.ts`
- [ ] Gestion explicite des erreurs dans le parsing (remplacer les `catch` silencieux)

### Compromis Assumés

- **`promoDiscount` non calculé** : champ initialisé à `0.0` mais jamais mis à jour — comportement intentionnellement préservé du legacy (dead code).
- **Types `string` au lieu de unions littérales** pour `level` et `promotion.type` — les assertions de type auraient été plus propres mais n'affectent pas le comportement.

### Pistes d'Amélioration Future

- Extraire `getCurrencyRate` dans un module `src/core/currencyConverter.ts`
- Remplacer les `catch` silencieux par une gestion d'erreurs explicite avec logs
