interface Point {
  readonly clientX: number;
  readonly clientY: number;
}

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** A click on a `<dialog>` targets the dialog itself both on its padding and on the backdrop. */
export function isOutsideBox(point: Point, box: Box): boolean {
  return (
    point.clientX < box.left ||
    point.clientX > box.right ||
    point.clientY < box.top ||
    point.clientY > box.bottom
  );
}
