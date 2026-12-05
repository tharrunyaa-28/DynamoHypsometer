export function validateBridge(
  blocks,
  hypsometer,
  {
    sourceConnectionId = "west-terminal",
    targetConnectionId = "east-terminal",
    sourceElevationId = "west-deck",
    targetElevationId = "upper-east-shelf",
    sourceConnection,
    targetConnection,
    elevationTolerance = 0.01,
    maximumSlopeRatio = 1.5,
  } = {},
) {
  const invalid = (reason) => ({ valid: false, reason });
  if (!Array.isArray(blocks) || blocks.length < 2) {
    return invalid("two-blocks-required");
  }

  const sourceBlock = blocks.find((block) => block.connectionId === sourceConnectionId);
  const targetBlock = blocks.find((block) => block.connectionId === targetConnectionId);
  if (!sourceBlock || !targetBlock) {
    return invalid("blocks-not-snapped");
  }
  if (!sourceBlock.compatibleWith(targetBlock)) {
    return invalid("same-polarity");
  }
  if (
    !hypsometer ||
    typeof hypsometer.hasSuccessfulMeasurement !== "function" ||
    typeof hypsometer.getSuccessfulMeasurement !== "function" ||
    typeof hypsometer.calculateElevation !== "function" ||
    !Number.isFinite(hypsometer.metersPerWorldUnit) ||
    !Number.isFinite(elevationTolerance) ||
    elevationTolerance < 0 ||
    !Number.isFinite(maximumSlopeRatio) ||
    maximumSlopeRatio <= 0
  ) {
    return invalid("measurement-required");
  }

  if (
    !sourceConnection ||
    !targetConnection ||
    sourceConnection.id !== sourceConnectionId ||
    targetConnection.id !== targetConnectionId ||
    sourceConnection.elevationId !== sourceElevationId ||
    targetConnection.elevationId !== targetElevationId ||
    !Number.isFinite(sourceConnection.x) ||
    !Number.isFinite(sourceConnection.y) ||
    !Number.isFinite(targetConnection.x) ||
    !Number.isFinite(targetConnection.y)
  ) {
    return invalid("invalid-connection-points");
  }

  const measurement = hypsometer.getSuccessfulMeasurement(sourceElevationId, targetElevationId);
  if (!measurement) {
    return invalid("measurement-required");
  }

  const sourceElevationMeters = hypsometer.calculateElevation(sourceElevationId);
  const targetElevationMeters = hypsometer.calculateElevation(targetElevationId);
  const differenceMeters = targetElevationMeters - sourceElevationMeters;
  if (
    !Number.isFinite(measurement.sourceElevationMeters) ||
    !Number.isFinite(measurement.targetElevationMeters) ||
    !Number.isFinite(measurement.differenceMeters) ||
    !Number.isFinite(sourceElevationMeters) ||
    !Number.isFinite(targetElevationMeters) ||
    !Number.isFinite(differenceMeters) ||
    Math.abs(measurement.sourceElevationMeters - sourceElevationMeters) > elevationTolerance ||
    Math.abs(measurement.targetElevationMeters - targetElevationMeters) > elevationTolerance ||
    Math.abs(measurement.differenceMeters - differenceMeters) > elevationTolerance
  ) {
    return invalid("measurement-mismatch");
  }

  const expectedScreenRise =
    -differenceMeters / hypsometer.metersPerWorldUnit;
  const actualScreenRise = targetConnection.y - sourceConnection.y;
  if (Math.abs(expectedScreenRise - actualScreenRise) > elevationTolerance / hypsometer.metersPerWorldUnit) {
    return invalid("elevation-incompatible");
  }

  const span = Math.hypot(
    targetConnection.x - sourceConnection.x,
    targetConnection.y - sourceConnection.y,
  );
  if (span <= 0 || targetConnection.x <= sourceConnection.x) {
    return invalid("invalid-bridge-span");
  }
  const horizontalSpan = targetConnection.x - sourceConnection.x;
  const slopeRatio = Math.abs(actualScreenRise) / horizontalSpan;
  if (slopeRatio > maximumSlopeRatio) {
    return invalid("slope-too-steep");
  }

  return {
    valid: true,
    reason: "bridge-validated",
    sourceConnection,
    targetConnection,
    measurement,
    sourceElevationMeters,
    targetElevationMeters,
    differenceMeters,
    span,
    horizontalSpan,
    slopeRatio,
  };
}
