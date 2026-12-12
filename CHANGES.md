# Zmeny po 2. kole (R2)

Zdroje: testovanie použiteľnosti R2 (tester 1) a kvalitatívna kontrola podľa labu 7.

## 1. Stránka /about (licencia, kontakt, súkromie)

- **Čo:** Odkazy v pätičke Licence, Contact a Privacy viedli na 404. Pribudla stránka `/about` s jedným `<h1>` a tromi sekciami (`#licence`, `#contact`, `#privacy`). Text o súkromí popisuje len to, čo aplikácia naozaj robí: čo je v D1, čo je v localStorage, ako to zmazať a aké dáta spracúva Cloudflare.
- **Prečo:** kontrola podľa labu 7 (nefunkčné odkazy, chýbajúce informácie o súkromí).
- **Súbory:** `src/routes/about/+page.svelte` (nový), `src/app.html` (odstránené `/>` pri meta značkách, aby validátor nehlásil poznámky).

## 2. Kontrast v tmavej a svetlej téme (WCAG 2.2 AA)

- **Čo:** Pomocný text v tmavej téme má farbu `#9aa3b2` namiesto `#7b8495`. Okraje formulárových prvkov sú tmavšie: `#8a93a6` vo svetlej a `#687187` v tmavej téme. V riadkoch odpovedí, ktoré majú sivé pozadie, sa lokálne používa `#7d8699`, lebo `#8a93a6` tam dával len 2,82 : 1.
- **Prečo:** kontrola podľa labu 7, WCAG 1.4.3 (text) a 1.4.11 (okraje ovládacích prvkov):

  | Prvok | Pôvodne | Teraz |
  |---|---|---|
  | pomocný text na `--ql-selected-bg` (tmavá) | 3,5 : 1 | 5,19 : 1 |
  | pomocný text na `--ql-surface` (tmavá) | 4,28 : 1 | 6,33 : 1 |
  | okraj poľa, svetlá téma (na bielej) | 1,47 : 1 | 3,09 : 1 |
  | okraj poľa v riadku odpovede (svetlá) | 1,34 : 1 | 3,34 : 1 |
  | okraj poľa, tmavá téma (pozadie / plocha) | 1,38 / 1,24 : 1 | 3,68 / 3,30 : 1 |

- **Súbory:** `src/app.css`, `src/lib/components/QuestionForm.svelte`.

## 3. Typ otázky ako viditeľný prepínač

- **Čo:** Čip a malý odkaz „Change type“ nahradila skupina šiestich prepínačov priamo nad znením otázky, s krátkym popisom zvoleného typu. Ak by zmena typu vynechala už zadané údaje (napr. z výberu na Matching), aplikácia sa najprv opýta v potvrdzovacom dialógu. Samostatná obrazovka „Change question type“ a jej položka v omrvinkovej navigácii zanikli.
- **Prečo:** testovanie R2, tester 1 – odkaz si nevšimol a otázku s tromi správnymi odpoveďami nechal ako single choice.
- **Súbory:** `src/lib/components/QuestionForm.svelte`, `src/lib/components/QuizEditor.svelte`, `src/lib/editor.ts` (`typeChangeLoss`), `src/app.d.ts`.

## 4. Zreteľnejšie odpovede v editore

- **Čo:** Nad odpoveďami je popis „Add the correct answer and some wrong options…“. Polia odpovedí vyzerajú ako vstupné polia (okraj, podfarbený riadok) a majú placeholder „Type an option…“. Malý rádiový krúžok nahradilo tlačidlo „Mark as correct“ / „✓ Correct“ (`aria-pressed`, aspoň 44 px). Správnu odpoveď okrem zelenej farby označuje aj ikona ✓ a text „Correct“.
- **Prečo:** testovanie R2, tester 1 – nerozpoznal polia „Answer 1/2“ ako vstupné polia a myslel si, že sa zadávajú len správne odpovede.
- **Súbory:** `src/lib/components/QuestionForm.svelte`, `src/app.css` (`--ql-on-success`).

## 5. Zrozumiteľnejšia hláška pre prázdnu odpoveď

- **Čo:** Namiesto „Answer N is empty. Fill it in or remove it.“ hláška vysvetľuje, že otázka potrebuje aspoň dve možnosti – správnu a aspoň jednu nesprávnu (pri multiple choice len „at least two options“). Chyba sa zobrazí aj priamo pod prázdnym poľom (`aria-invalid`, `aria-describedby`).
- **Prečo:** testovanie R2, tester 1.
- **Súbory:** `src/lib/editor.ts`, `src/lib/components/QuestionForm.svelte`.

## 6. Zmena poradia odpovedí

- **Čo:** Každá odpoveď pri single a multiple choice má šípky ↑ a ↓ (prvá hore a posledná dole sú vypnuté, aspoň 44 px). Označenie správnosti aj vysvetlenie „Why is this wrong?“ sa presúvajú spolu s odpoveďou a fokus zostáva na presunutej odpovedi.
- **Prečo:** testovanie R2, tester 1.
- **Súbory:** `src/lib/components/QuestionForm.svelte`.

## Zmeny v dokumentácii

- `docs/specification.md`, F1: „The creator can add, edit, reorder and delete questions **and the answer options within a question**, …“
