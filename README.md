# Catch the Google

A small browser game written in plain JavaScript (ES modules, no framework) while learning OOP and layered architecture at IT-INCUBATOR.

## Rules

- Two players and "Google" are placed on a 4×4 grid, each on its own cell.
- Every 3 seconds Google jumps to a random free cell and earns a point.
- A player who steps onto Google's cell catches it: the player earns a point and Google jumps away.
- The first side to reach **50 points** wins. After the game the result screen shows the score and a **Play again** button.

Player 1 moves with the arrow keys.

## Run

The UI loads ES modules from `core/`, so serve the repository root over HTTP. Opening the file from disk does not work.

```bash
npx serve .
# then open http://localhost:3000/ui/
```

Any static server works, for example `python3 -m http.server`, then open `/ui/index.html`.

## Tests

```bash
yarn install
yarn test
```

Jest with Babel and fake timers for the jump interval. CI runs the suite on Node 22 and 24.

## Architecture

```
core/                 game model, no DOM access
  game.js             Game: status machine, players, Google, jump interval, observers
  entities/           Position (value object), Unit → Player / Google
  settings/           grid size, points to win, jump interval, statuses, directions
  shogun-number-utility.js   random numbers, injected into Game (easy to fake in tests)
ui/                   MVC on top of the model
  view.js             renders settings / grid / result screens, listens to keys
  controller.js       wires view events to the model and re-renders on changes
```

Concepts practised:
- dependency injection (the number utility);
- the observer pattern (`game.subscribe`);
- entity vs value objects (`Position.equals`);
- GRASP information expert;
- a status state machine (`SETTINGS → IN_PROGRESS → WIN | LOSE → SETTINGS`).
