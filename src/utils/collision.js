function assertRectangle(rectangle, name) {
  if (
    !rectangle ||
    !Number.isFinite(rectangle.x) ||
    !Number.isFinite(rectangle.y) ||
    !Number.isFinite(rectangle.width) ||
    !Number.isFinite(rectangle.height) ||
    rectangle.width < 0 ||
    rectangle.height < 0
  ) {
    throw new TypeError(`${name} must have finite coordinates and non-negative dimensions.`);
  }
}

export function rectanglesOverlap(first, second) {
  assertRectangle(first, "First rectangle");
  assertRectangle(second, "Second rectangle");
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

export function horizontalOverlap(first, second) {
  return first.x < second.x + second.width && first.x + first.width > second.x;
}

export function toCollisionRectangle(platform) {
  const rectangle = {
    x: platform?.x,
    y: platform?.y,
    width: platform?.width,
    height: platform?.height ?? platform?.depth,
  };
  assertRectangle(rectangle, "Platform");
  return rectangle;
}
