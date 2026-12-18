/**
 * StoryManager — proximity-based narrative engine for Pulse City.
 *
 * Story beats fire when the player walks within a radius of a world-space
 * position.  Each beat has a text payload (spoken via self-voicing and shown
 * as a caption) and an optional side-effect callback.
 *
 * Usage:
 *   const story = new StoryManager({ speak, announce });
 *   story.addBeat('intro', { x: 0, z: 20 }, 15, 'The city breathes tonight.');
 *   // in render loop:
 *   story.update(playerMesh.getAbsolutePosition());
 */

export class StoryManager {
  #beats       = [];
  #triggered   = new Set();
  #speak;
  #announce;

  /**
   * @param {{ speak: Function, announce: Function }} opts
   *   speak(text, opts?)   — SpeechManager.speak bound to its instance
   *   announce(text, urg?) — announce bridge from main.js
   */
  constructor({ speak, announce }) {
    this.#speak    = speak;
    this.#announce = announce;
  }

  /**
   * Register a story beat.
   *
   * @param {string}   id       Unique key — prevents re-fire when once=true.
   * @param {{x,z}}    pos      World-space XZ trigger position (Y ignored).
   * @param {number}   radius   Trigger radius in Babylon units (metres).
   * @param {string}   text     Narration text — spoken and shown as caption.
   * @param {object}   [opts]
   * @param {boolean}  [opts.once=true]        Fire only on first entry.
   * @param {string}   [opts.urgency='polite'] 'polite' | 'assertive'
   * @param {Function} [opts.onFire]           Extra callback after narration.
   */
  addBeat(id, pos, radius, text, opts = {}) {
    const { once = true, urgency = 'polite', onFire } = opts;
    this.#beats.push({ id, pos, radius, text, once, urgency, onFire });
  }

  /**
   * Call every render frame with the player's current world position.
   * Uses XZ distance only — altitude does not affect story triggers.
   * @param {{ x: number, z: number }} playerPos
   */
  update(playerPos) {
    for (const beat of this.#beats) {
      if (beat.once && this.#triggered.has(beat.id)) continue;
      const dx = playerPos.x - beat.pos.x;
      const dz = playerPos.z - beat.pos.z;
      if (dx * dx + dz * dz <= beat.radius * beat.radius) {
        this.#triggered.add(beat.id);
        this.#speak(beat.text, { interrupt: false });
        this.#announce(beat.text, beat.urgency);
        if (beat.onFire) beat.onFire();
      }
    }
  }

  /** Whether a beat with this id has already fired. */
  hasTriggered(id) {
    return this.#triggered.has(id);
  }

  dispose() {
    this.#beats     = [];
    this.#triggered.clear();
  }
}
