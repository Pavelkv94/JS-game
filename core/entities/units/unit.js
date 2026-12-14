export class Unit {
    #points = 0;
    #position = null;

    increasePoints() {
        this.#points++;
    }

    get points() {
        return this.#points;
    }

    get position() {
        return this.#position;
    }

    set position(value) {
        this.#position = value;
    }
}
