import { Position } from "./entities/position";
import { Game } from "./game";
import { GameStatuses } from "./settings/game-statuses";
import { ShogunNumberUtility } from "./shogun-number-utility";

const areEqualPositions = (pos1, pos2) => {
    if (!pos1 || !pos2) return false; // Add null checks
    return pos1.x === pos2.x && pos1.y === pos2.y;
};

// Games start a setInterval; fake timers make the interval tests deterministic
// and finishing every started game keeps intervals from leaking between tests.
const startedGames = [];
const createGame = (numberUtility) => {
    const game = new Game(numberUtility);
    startedGames.push(game);
    return game;
};

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    startedGames.splice(0).forEach((game) => {
        if (game.status === GameStatuses.IN_PROGRESS) game.finish();
    });
    jest.useRealTimers();
});

describe("Game", () => {
    it("should be initialized with SETTINGS status", () => {
        const numberUtility = new ShogunNumberUtility();
        const game = createGame(numberUtility);
        expect(game.status).toBe(GameStatuses.SETTINGS);
    });

    it("game should start with IN_PROGRESS status", async () => {
        const numberUtility = new ShogunNumberUtility();
        const game = createGame(numberUtility);
        await game.start();
        expect(game.status).toBe(GameStatuses.IN_PROGRESS);
    });

    it("game should set google position", async () => {
        const numberUtility = new ShogunNumberUtility();
        for (let i = 0; i < 100; i++) {
            const game = createGame(numberUtility);
            expect(game.google).toBeNull();
            await game.start();

            expect(game.google.position.x).toBeGreaterThanOrEqual(0);
            expect(game.google.position.x).toBeLessThan(game.settings.gridSettings.columnsCount);
            expect(game.google.position.y).toBeGreaterThanOrEqual(0);
            expect(game.google.position.y).toBeLessThan(game.settings.gridSettings.rowsCount);
        }
    });

    it("google should jump with interval", async () => {
        const numberUtility = new ShogunNumberUtility();
        const game = createGame(numberUtility);
        game.settings.googleJumpInterval = 10;

        await game.start();

        // google wins after pointsToWin jumps, so stay one jump below that
        for (let i = 0; i < game.settings.pointsToWin - 1; i++) {
            const prevGooglePosition = game.google.position;
            jest.advanceTimersByTime(game.settings.googleJumpInterval);
            expect(areEqualPositions(game.google.position, prevGooglePosition)).toBe(false);
        }
    });

    it("players should move and not be in the same position", async () => {
        const numberUtility = new ShogunNumberUtility();

        for (let i = 0; i < 100; i++) {
            const game = createGame(numberUtility);
            await game.start();

            expect(game.players).toHaveLength(game.settings.playersCount);
            expect(areEqualPositions(game.players[0].position, game.players[1].position)).toBe(false);
        }
    });

    it("google should not jump to the same position as players", async () => {
        const numberUtility = new ShogunNumberUtility();
        const game = createGame(numberUtility);
        await game.start();
        for (let i = 0; i < game.settings.pointsToWin - 1; i++) {
            jest.advanceTimersByTime(game.settings.googleJumpInterval);
            expect(areEqualPositions(game.google.position, game.players[0].position)).toBe(false);
            expect(areEqualPositions(game.google.position, game.players[1].position)).toBe(false);
        }
    });

    it("game should finish when google points to lose", async () => {
        const numberUtility = new ShogunNumberUtility();
        const game = createGame(numberUtility);
        game.settings.googleJumpInterval = 10;

        await game.start();
        jest.advanceTimersByTime(game.settings.googleJumpInterval * (game.settings.pointsToWin - 1));
        expect(game.status).toBe(GameStatuses.IN_PROGRESS);

        jest.advanceTimersByTime(game.settings.googleJumpInterval);
        expect(game.status).toBe(GameStatuses.LOSE);
        expect(game.google).toBeNull();
        expect(game.players).toHaveLength(0);
    });

    it("player should be move in correct directions", async () => {
        //const numberUtil = new ShogunNumberUtility()

        const fakeNumberUtility = {
            *numberGenerator() {
                yield 2;
                yield 2;
                yield 1;
                yield 1;
                yield 0;
                yield 0;
                while (true) {
                    yield 0;
                }
            },
            iterator: null,
            getRandomIntegerNumber(from, to) {
                if (!this.iterator) {
                    this.iterator = this.numberGenerator();
                }
                return this.iterator.next().value;
            },
        };

        const game = createGame(fakeNumberUtility);
        game.settings.gridSettings.columnsCount = 3;
        game.settings.gridSettings.rowsCount = 3;
        // game.settings.playersCount = 1;

        game.start();

        // [  ][  ][  ]
        // [  ][p2][  ]
        // [  ][  ][p1]
        expect(game.players[0].position.x).toEqual(2);
        expect(game.players[0].position.y).toEqual(2);

        expect(game.players[1].position.x).toEqual(1);
        expect(game.players[1].position.y).toEqual(1);

        game.movePlayer(1, "RIGHT");
        expect(game.players[0].position.x).toEqual(2);
        expect(game.players[0].position.y).toEqual(2);
        game.movePlayer(1, "DOWN");
        expect(game.players[0].position.x).toEqual(2);
        expect(game.players[0].position.y).toEqual(2);
        game.movePlayer(1, "UP");
        // [  ][  ][  ]
        // [  ][p2][p1]
        // [  ][  ][  ]
        expect(game.players[0].position.x).toEqual(2);
        expect(game.players[0].position.y).toEqual(1);
        game.movePlayer(1, "UP");
        // [  ][  ][p1]
        // [  ][p2][  ]
        // [  ][  ][  ]
        expect(game.players[0].position.x).toEqual(2);
        expect(game.players[0].position.y).toEqual(0);
        game.movePlayer(1, "LEFT");
        // [  ][p1][  ]
        // [  ][  ][  ]
        // [  ][  ][  ]
        expect(game.players[0].position.x).toEqual(1);
        expect(game.players[0].position.y).toEqual(0);
        game.movePlayer(1, "UP");
        // [  ][p1][  ]
        // [  ][p2][  ]
        // [  ][  ][  ]
        expect(game.players[0].position.x).toEqual(1);
        expect(game.players[0].position.y).toEqual(0);
        game.movePlayer(1, "LEFT");
        // [p1][  ][  ]
        // [  ][p2][  ]
        // [  ][  ][  ]
        expect(game.players[0].position.x).toEqual(0);
        expect(game.players[0].position.y).toEqual(0);
        game.movePlayer(1, "DOWN");
        // [  ][  ][  ]
        // [p1][p2][  ]
        // [  ][  ][  ]
        expect(game.players[0].position.x).toEqual(0);
        expect(game.players[0].position.y).toEqual(1);
        game.movePlayer(1, "RIGHT");
        // [  ][  ][  ]
        // [p1][p2][  ]
        // [  ][  ][  ]

        expect(game.players[0].position.x).toEqual(0);
        expect(game.players[0].position.y).toEqual(1);

        expect(game.players[1].position.x).toEqual(1);
        expect(game.players[1].position.y).toEqual(1);

        game.movePlayer(2, "RIGHT");
        // [  ][  ][  ]
        // [p1][  ][p2]
        // [  ][  ][  ]
        expect(game.players[1].position.x).toEqual(2);
        expect(game.players[1].position.y).toEqual(1);
    });
});

describe("Game.movePlayer outside of a running game", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("ignores moves before the game starts", async () => {
        const game = new Game(new ShogunNumberUtility());
        await expect(game.movePlayer(1, "UP")).resolves.toBeUndefined();
        expect(game.status).toBe(GameStatuses.SETTINGS);
    });

    it("ignores moves after the game has finished", async () => {
        const game = new Game(new ShogunNumberUtility());
        await game.start();
        await game.finish();

        await expect(game.movePlayer(1, "LEFT")).resolves.toBeUndefined();
        expect(game.status).toBe(GameStatuses.LOSE);
    });

    it("rejects unknown players and directions while running", async () => {
        const game = new Game(new ShogunNumberUtility());
        await game.start();

        await expect(game.movePlayer(3, "UP")).rejects.toThrow("Unknown player number: 3");
        await expect(game.movePlayer(1, "SIDEWAYS")).rejects.toThrow("Unknown move direction: SIDEWAYS");

        await game.finish();
    });
});

describe("Game end", () => {
    // 3x1 grid: player1 at (0,0), player2 at (2,0), google can only be at (1,0)
    const lineUtility = () => {
        const values = [0, 0, 2, 0];
        return { getRandomIntegerNumber: () => (values.length ? values.shift() : 0) };
    };

    const createLineGame = () => {
        const game = new Game(lineUtility());
        game.settings.gridSettings.columnsCount = 3;
        game.settings.gridSettings.rowsCount = 1;
        return game;
    };

    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("players win when one of them catches google pointsToWin times", async () => {
        const game = createLineGame();
        game.settings.pointsToWin = 1;
        const observer = jest.fn();
        game.subscribe(observer);

        await game.start();
        expect(game.google.position.x).toBe(1);

        await game.movePlayer(1, "RIGHT");

        expect(game.status).toBe(GameStatuses.WIN);
        expect(game.result).toEqual({ googlePoints: 0, playersPoints: [1, 0] });
        expect(game.google).toBeNull();
        expect(observer).toHaveBeenCalledTimes(2); // start + end

        // the jump interval was cleared: google can't "win" afterwards
        jest.advanceTimersByTime(game.settings.googleJumpInterval * 10);
        expect(game.status).toBe(GameStatuses.WIN);
    });

    it("notifies observers when google wins and keeps the score", async () => {
        const game = createLineGame();
        game.settings.pointsToWin = 2;
        game.settings.googleJumpInterval = 10;
        const observer = jest.fn();
        game.subscribe(observer);

        await game.start();
        jest.advanceTimersByTime(20);

        expect(game.status).toBe(GameStatuses.LOSE);
        expect(game.result).toEqual({ googlePoints: 2, playersPoints: [0, 0] });
        // start, one jump, then the final jump that ends the game
        expect(observer).toHaveBeenCalledTimes(3);
    });

    it("tryAgain returns to the settings screen and clears the result", async () => {
        const game = createLineGame();
        game.settings.pointsToWin = 1;
        await game.start();
        await game.movePlayer(1, "RIGHT");

        game.tryAgain();

        expect(game.status).toBe(GameStatuses.SETTINGS);
        expect(game.result).toBeNull();
    });

    it("validates pointsToWin", () => {
        const game = new Game(lineUtility());
        expect(() => (game.settings.pointsToWin = 0)).toThrow("pointsToWin must be a positive integer");
    });
});
