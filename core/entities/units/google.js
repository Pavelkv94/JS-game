import { Position } from "../position.js";
import { Unit } from "./unit.js";

export class Google extends Unit {
    #numberUtility;
    #gridSettings;

    constructor(numberUtility, gridSettings) {
        super();
        this.#numberUtility = numberUtility;
        this.#gridSettings = gridSettings;
    }

    // Jump to a random cell that is neither occupied by a player nor the current one.
    // Choosing from the list of free cells (instead of retrying random coordinates)
    // always terminates, even on a nearly full grid.
    jump(busyPositions) {
        const freeCells = [];
        for (let y = 0; y < this.#gridSettings.rowsCount; y++) {
            for (let x = 0; x < this.#gridSettings.columnsCount; x++) {
                const cell = new Position(x, y);
                const isBusy = busyPositions.some((position) => position.equals(cell));
                if (!isBusy && !cell.equals(this.position)) {
                    freeCells.push(cell);
                }
            }
        }

        if (freeCells.length === 0) {
            return; // nowhere to go: stay in place
        }

        this.position = freeCells[this.#numberUtility.getRandomIntegerNumber(0, freeCells.length)];
    }
}
