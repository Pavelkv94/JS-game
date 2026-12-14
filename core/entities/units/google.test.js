import { Position } from "../position";
import { GridSettings } from "../../settings/grid-settings";
import { Google } from "./google";
import { Player } from "./player";
import { ShogunNumberUtility } from "../../shogun-number-utility";

const sequence = (...values) => {
    let i = 0;
    return { getRandomIntegerNumber: () => values[Math.min(i++, values.length - 1)] };
};

const grid = (columns, rows) => {
    const settings = new GridSettings();
    settings.columnsCount = columns;
    settings.rowsCount = rows;
    return settings;
};

describe("Google.jump", () => {
    it("never lands on a player or stays in place", () => {
        const players = [new Position(0, 0), new Position(1, 1)];
        const google = new Google(new ShogunNumberUtility(), grid(3, 3));

        for (let i = 0; i < 500; i++) {
            const previous = google.position;
            google.jump(players);

            expect(players.some((p) => p.equals(google.position))).toBe(false);
            expect(google.position.equals(previous)).toBe(false);
        }
    });

    it("terminates even when the random source keeps returning the same cell", () => {
        // the old retry-based jump recursed forever here (stack overflow)
        const google = new Google(sequence(0), grid(2, 1));

        google.jump([]);
        expect(google.position.equals(new Position(0, 0))).toBe(true);

        google.jump([]);
        expect(google.position.equals(new Position(1, 0))).toBe(true);
    });

    it("stays in place when there is no free cell", () => {
        const google = new Google(sequence(0), grid(2, 1));
        google.jump([new Position(1, 0)]);

        google.jump([new Position(1, 0)]);

        expect(google.position.equals(new Position(0, 0))).toBe(true);
    });
});

describe("Player.placePlayerToGrid", () => {
    it("can use cell (0, 0) for the first player", () => {
        const player = new Player(sequence(0, 0), grid(3, 3));
        player.placePlayerToGrid(0, []);
        expect(player.position.equals(new Position(0, 0))).toBe(true);
    });

    it("skips occupied cells", () => {
        const player = new Player(sequence(0, 0, 0, 0, 2, 1), grid(3, 3));
        player.placePlayerToGrid(1, [new Position(0, 0)]);
        expect(player.position.equals(new Position(2, 1))).toBe(true);
    });

    it("throws instead of looping forever on a full grid", () => {
        const player = new Player(sequence(0), grid(1, 1));
        expect(() => player.placePlayerToGrid(1, [new Position(0, 0)])).toThrow("No free cell");
    });
});
