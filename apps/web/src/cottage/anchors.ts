import type { Insets, Stage } from '@cottage/render';

/** Distance from the edge of the screen, and from the head of a moth, in CSS pixels */
const MARGIN = 8;
const GAP = 4;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/**
 * Keeps parts of the page above the heads of moths. Whatever does not fit stays at the edge of the screen, so that
 * players on a phone also see what is said outside their view.
 */
export class Anchors {
  readonly #stage: Stage;
  readonly #elements = new Map<HTMLElement, string>();
  #insets: Insets = { right: 0, bottom: 0 };

  constructor(stage: Stage) {
    this.#stage = stage;
  }

  /** Returns a function that lets go of the element */
  add(element: HTMLElement, moth: string): () => void {
    this.#elements.set(element, moth);
    this.#place(element, moth);

    return () => this.#elements.delete(element);
  }

  setInsets(insets: Insets): void {
    this.#insets = insets;
    this.update();
  }

  update(): void {
    this.#elements.forEach((moth, element) => this.#place(element, moth));
  }

  #place(element: HTMLElement, moth: string): void {
    const head = this.#stage.headOf(moth);

    element.style.visibility = head ? 'visible' : 'hidden';

    if (head) {
      const { offsetWidth: width, offsetHeight: height } = element;
      const x = clamp(head.x - width / 2, MARGIN, window.innerWidth - this.#insets.right - width - MARGIN);
      const y = clamp(head.y - height - GAP, MARGIN, window.innerHeight - this.#insets.bottom - height - MARGIN);

      // Text on half a pixel is blurry
      element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }
}
