import { bakeMoth, drawMoth, drawShell, MOTH_ANCHOR, type MothLook, type RoomShell, type Sheet } from '@cottage/art';

export type BakeRequest =
  /** Every pose in every direction */
  | { id: number; kind: 'moth'; look: MothLook }
  /** One moth that faces the viewer */
  | { id: number; kind: 'portrait'; look: MothLook }
  | { id: number; kind: 'shell'; shell: RoomShell };

/** A drawing that does not share a palette */
export interface FlatImage {
  width: number;
  height: number;
  /** The pixel that belongs on the position of whatever is drawn */
  origin: { x: number; y: number };
  data: Uint32Array;
}

export type BakeResponse =
  | { id: number; result: Sheet | FlatImage }
  | { id: number; error: string };

const bake = (request: BakeRequest): { result: Sheet | FlatImage; buffer: ArrayBufferLike } => {
  if (request.kind === 'moth') {
    const result = bakeMoth(request.look);

    return { result, buffer: result.pixels.buffer };
  }

  const { width, height, data, origin } = request.kind === 'portrait'
    ? Object.assign(drawMoth(request.look, 0), { origin: MOTH_ANCHOR })
    : drawShell(request.shell);

  return { result: { width, height, origin, data }, buffer: data.buffer };
};

const scope = globalThis as unknown as {
  addEventListener: (type: 'message', listener: (event: MessageEvent<BakeRequest>) => void) => void;
  postMessage: (message: BakeResponse, transfer?: Transferable[]) => void;
};

scope.addEventListener('message', ({ data: request }) => {
  try {
    const { result, buffer } = bake(request);

    scope.postMessage({ id: request.id, result }, [buffer as ArrayBuffer]);
  } catch (error) {
    scope.postMessage({ id: request.id, error: String(error) });
  }
});
