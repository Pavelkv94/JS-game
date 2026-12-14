import { Position } from "../position.js";
import { Unit } from "./unit.js";

export class Player extends Unit {
    #numberUtility;
    #gridSettings;

    constructor(numberUtility, gridSettings) {
        super();
        this.#numberUtility = numberUtility;
        this.#gridSettings = gridSettings;
    }

    placePlayerToGrid(index, playersPositions) {
        const { columnsCount, rowsCount } = this.#gridSettings;
        if (playersPositions.length >= columnsCount * rowsCount) {
            throw new Error("No free cell left on the grid to place a player");
        }

        let playerPosition;
        do {
            playerPosition = new Position(
                this.#numberUtility.getRandomIntegerNumber(0, columnsCount),
                this.#numberUtility.getRandomIntegerNumber(0, rowsCount)
            );
        } while (playersPositions.some((coords) => coords.equals(playerPosition)));

        this.position = playerPosition;
    }
}
