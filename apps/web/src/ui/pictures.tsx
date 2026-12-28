import type { MothLook } from '@cottage/art';
import type { Finish, SurfaceKind } from '@cottage/core';
import { toImageData, type Picture, type Pictures } from '@cottage/render';
import { useEffect, useMemo, useRef, useState } from 'react';

interface PictureCanvasProps {
  picture: Picture | null;
  /** CSS pixels per pixel of the drawing */
  scale?: number;
}

/** Shows a drawing without smoothing. Leave the description to whatever is around it. */
const PictureCanvas = ({ picture, scale = 1 }: PictureCanvasProps) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (picture) {
      canvas.current?.getContext('2d')?.putImageData(toImageData(picture), 0, 0);
    }
  }, [picture]);

  return picture && (
    <canvas
      ref={canvas}
      width={picture.width}
      height={picture.height}
      style={{ width: picture.width * scale, height: picture.height * scale }}
      aria-hidden="true"
    />
  );
};

export const ItemPicture = ({ pictures, type, variant }: { pictures: Pictures; type: string; variant: string }) => {
  const [picture, setPicture] = useState<Picture | null>(null);

  useEffect(() => {
    let isCurrent = true;

    pictures.item(type, variant)
      .then((loaded) => isCurrent && setPicture(loaded))
      .catch(console.error);

    return () => {
      isCurrent = false;
    };
  }, [pictures, type, variant]);

  return <PictureCanvas picture={picture} />;
};

export const MothPicture = ({ pictures, look: { body, palette, hat, held } }: { pictures: Pictures; look: MothLook }) => {
  const [picture, setPicture] = useState<Picture | null>(null);

  useEffect(() => {
    let isCurrent = true;

    pictures.moth({ body, palette, hat, held })
      .then((drawn) => isCurrent && setPicture(drawn))
      .catch(console.error);

    return () => {
      isCurrent = false;
    };
  }, [pictures, body, palette, hat, held]);

  return <PictureCanvas picture={picture} />;
};

export const FinishPicture = ({ pictures, kind, type, variant }: { pictures: Pictures; kind: SurfaceKind } & Finish) => (
  <PictureCanvas picture={useMemo(() => pictures.finish(kind, { type, variant }), [pictures, kind, type, variant])} />
);
