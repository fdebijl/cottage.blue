import { bakeMoth, drawShell, type MothLook, type RoomShell, type Sheet } from '@cottage/art';

export type BakeRequest =
  | { id: number; kind: 'moth'; look: MothLook }
  | { id: number; kind: 'shell'; shell: RoomShell };

/** A drawing that does not share a palette */
export interface FlatImage {
  width: number;
  height: number;
  /** Position of the back corner of the floor */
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

  const { width, height, origin, data } = drawShell(request.shell);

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
