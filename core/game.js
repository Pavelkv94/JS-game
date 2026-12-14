import { Google } from "./entities/units/google.js";
import { Player } from "./entities/units/player.js";
import { Position } from "./entities/position.js";
import { GameStatuses } from "./settings/game-statuses.js";
import { MOVE_DIRECTIONS } from "./settings/move-directions.js";
import { Settings } from "./settings/settings.js";

export class Game {
    #settings;
    #players = [];
    #google = null;
    #googleJumpIntervalId;
    #numberUtility;
    #status = GameStatuses.SETTINGS;
    #result = null;

    //dependency injection
    constructor(somethingSimilarToNumberUtility) {
        this.#numberUtility = somethingSimilarToNumberUtility;
        this.#settings = new Settings();
    }

    #observers = [];

    //low coupling
    subscribe(observerFunction) {
        this.#observers.push(observerFunction);
    }

    #notify() {
        //добавить к jump и move player
        this.#observers.forEach((o) => o());
    }

    async start() {
        this.#setStatusInProgress();

        this.#setInitialPlayersPositions();

        this.#google = new Google(this.#numberUtility, this.#settings.gridSettings);

        this.#google.jump(this.#playersPositions());

        //уведомляем
        this.#notify();

        this.#googleJumpIntervalId = setInterval(() => {
            // read positions on every tick: players move between jumps
            this.#google.jump(this.#playersPositions());
            this.#google.increasePoints();

            if (this.#google.points === this.#settings.pointsToWin) {
                this.finish();
                return; // finish() notifies observers
            }

            //уведомляем
            this.#notify();
        }, this.#settings.googleJumpInterval);
    }

    // Google collected enough points: the players lose
    async finish() {
        this.#setStatusLose();
        this.#endGame();
    }

    tryAgain() {
        this.#setStatusInSettings();
        this.#result = null;
        this.#notify();
    }

    #endGame() {
        clearInterval(this.#googleJumpIntervalId);
        // keep the final score for the result screen
        this.#result = {
            googlePoints: this.#google.points,
            playersPoints: this.#players.map((p) => p.points),
        };
        this.#google = null;
        this.#players = [];
        this.#notify();
    }

    #setInitialPlayersPositions() {
        this.#players = new Array(this.#settings.playersCount).fill(null).map(() => new Player(this.#numberUtility, this.#settings.gridSettings));

        this.#players.forEach((player, index) => {
            // only players placed so far occupy cells
            const positions = this.#players.slice(0, index).map((p) => p.position);
            player.placePlayerToGrid(index, positions);
        });
    }

    #playersPositions() {
        return this.#players.map((p) => p.position);
    }

    async movePlayer(playerNumber, moveDirection) {
        // key presses can arrive before the game starts or after it ends
        if (this.#status !== GameStatuses.IN_PROGRESS) {
            return;
        }

        const player = this.#players[playerNumber - 1];
        if (!player) {
            throw new Error(`Unknown player number: ${playerNumber}`);
        }

        const position = player.position;
        let newPosition;
        switch (moveDirection) {
            case MOVE_DIRECTIONS.UP: {
                newPosition = new Position(position.x, position.y - 1);
                break;
            }
            case MOVE_DIRECTIONS.DOWN: {
                newPosition = new Position(position.x, position.y + 1);
                break;
            }
            case MOVE_DIRECTIONS.LEFT: {
                newPosition = new Position(position.x - 1, position.y);
                break;
            }
            case MOVE_DIRECTIONS.RIGHT: {
                newPosition = new Position(position.x + 1, position.y);
                break;
            }
            default:
                throw new Error(`Unknown move direction: ${moveDirection}`);
        }

        if (
            newPosition.x >= this.#settings.gridSettings.columnsCount ||
            newPosition.x < 0 ||
            newPosition.y >= this.#settings.gridSettings.rowsCount ||
            newPosition.y < 0
        ) {
            return;
        }

        if (this.#players.some((el) => el.position.equals(newPosition))) {
            return; // Position is already occupied
        }

        player.position = newPosition;

        if (player.position.equals(this.#google.position)) {
            player.increasePoints();

            if (player.points === this.#settings.pointsToWin) {
                this.#setStatusWin();
                this.#endGame();
                return;
            }

            this.#google.jump(this.#playersPositions());
            this.#notify();
        }
    }

    get google() {
        return this.#google;
    }

    get settings() {
        return this.#settings;
    }

    get players() {
        return this.#players;
    }

    #setStatusInProgress() {
        if (this.#status !== GameStatuses.SETTINGS) {
            throw new Error("Game already started");
        }
        this.#status = GameStatuses.IN_PROGRESS;
    }

    #setStatusLose() {
        if (this.#status !== GameStatuses.IN_PROGRESS) {
            throw new Error("Game already finished");
        }
        this.#status = GameStatuses.LOSE;
    }

    #setStatusWin() {
        if (this.#status !== GameStatuses.IN_PROGRESS) {
            throw new Error("Game already finished");
        }
        this.#status = GameStatuses.WIN;
    }

    #setStatusInSettings() {
        if (this.#status !== GameStatuses.WIN && this.#status !== GameStatuses.LOSE) {
            throw new Error("Game already finished");
        }
        this.#status = GameStatuses.SETTINGS;
    }

    get status() {
        return this.#status;
    }

    /** Final score of the last finished game, or null while none is finished */
    get result() {
        return this.#result;
    }
}
