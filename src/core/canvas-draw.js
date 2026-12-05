function assertFinite(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

function assertPoint(point, index) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new TypeError(`Polygon point ${index} must have finite x and y coordinates.`);
  }
}

export class CanvasDraw {
  constructor(context) {
    if (!context) {
      throw new TypeError("CanvasDraw requires a rendering context.");
    }
    this.context = context;
  }

  rectangle(x, y, width, height, { fill, stroke, lineWidth = 1 } = {}) {
    assertFinite(x, "x");
    assertFinite(y, "y");
    assertFinite(width, "width");
    assertFinite(height, "height");
    this.context.save();
    try {
      this.context.lineWidth = lineWidth;
      if (fill) {
        this.context.fillStyle = fill;
        this.context.fillRect(x, y, width, height);
      }
      if (stroke) {
        this.context.strokeStyle = stroke;
        this.context.strokeRect(x, y, width, height);
      }
    } finally {
      this.context.restore();
    }
  }

  circle(
    x,
    y,
    radius,
    { fill, stroke, lineWidth = 1, startAngle = 0, endAngle = Math.PI * 2 } = {},
  ) {
    assertFinite(x, "x");
    assertFinite(y, "y");
    assertFinite(radius, "radius");
    if (radius < 0) {
      throw new RangeError("Circle radius cannot be negative.");
    }
    this.context.save();
    try {
      this.context.beginPath();
      this.context.arc(x, y, radius, startAngle, endAngle);
      this.context.lineWidth = lineWidth;
      if (fill) {
        this.context.fillStyle = fill;
        this.context.fill();
      }
      if (stroke) {
        this.context.strokeStyle = stroke;
        this.context.stroke();
      }
    } finally {
      this.context.restore();
    }
  }

  line(x1, y1, x2, y2, { color = "#ffffff", lineWidth = 1, lineCap = "butt" } = {}) {
    assertFinite(x1, "x1");
    assertFinite(y1, "y1");
    assertFinite(x2, "x2");
    assertFinite(y2, "y2");
    this.context.save();
    try {
      this.context.beginPath();
      this.context.moveTo(x1, y1);
      this.context.lineTo(x2, y2);
      this.context.strokeStyle = color;
      this.context.lineWidth = lineWidth;
      this.context.lineCap = lineCap;
      this.context.stroke();
    } finally {
      this.context.restore();
    }
  }

  polygon(points, { fill, stroke, lineWidth = 1, closePath = true } = {}) {
    if (!Array.isArray(points) || points.length < 3) {
      throw new TypeError("A polygon requires at least three points.");
    }
    points.forEach(assertPoint);
    this.context.save();
    try {
      this.context.beginPath();
      this.context.moveTo(points[0].x, points[0].y);
      for (const point of points.slice(1)) {
        this.context.lineTo(point.x, point.y);
      }
      if (closePath) {
        this.context.closePath();
      }
      this.context.lineWidth = lineWidth;
      if (fill) {
        this.context.fillStyle = fill;
        this.context.fill();
      }
      if (stroke) {
        this.context.strokeStyle = stroke;
        this.context.stroke();
      }
    } finally {
      this.context.restore();
    }
  }

  text(
    value,
    x,
    y,
    { color = "#ffffff", font = "16px sans-serif", align = "left", baseline = "alphabetic", maxWidth } = {},
  ) {
    assertFinite(x, "x");
    assertFinite(y, "y");
    this.context.save();
    try {
      this.context.fillStyle = color;
      this.context.font = font;
      this.context.textAlign = align;
      this.context.textBaseline = baseline;
      if (maxWidth === undefined) {
        this.context.fillText(String(value), x, y);
      } else {
        assertFinite(maxWidth, "maxWidth");
        this.context.fillText(String(value), x, y, maxWidth);
      }
    } finally {
      this.context.restore();
    }
  }

  sprite(image, x, y, width, height, source) {
    if (!image || typeof image !== "object") {
      throw new TypeError("Sprite rendering requires an image, canvas, or bitmap.");
    }
    assertFinite(x, "x");
    assertFinite(y, "y");
    assertFinite(width, "width");
    assertFinite(height, "height");

    if (source) {
      const { x: sourceX, y: sourceY, width: sourceWidth, height: sourceHeight } = source;
      assertFinite(sourceX, "source.x");
      assertFinite(sourceY, "source.y");
      assertFinite(sourceWidth, "source.width");
      assertFinite(sourceHeight, "source.height");
      this.context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        x,
        y,
        width,
        height,
      );
      return;
    }
    this.context.drawImage(image, x, y, width, height);
  }
}
