export function validateBridge(
  blocks,
  hypsometer,
  {
    sourceConnectionId = "west-terminal",
    targetConnectionId = "east-terminal",
    sourceElevationId = "west-deck",
    targetElevationId = "upper-east-shelf",
  } = {},
) {
  if (!Array.isArray(blocks) || blocks.length < 2) {
    return { valid: false, reason: "two-blocks-required" };
  }

  const sourceBlock = blocks.find((block) => block.connectionId === sourceConnectionId);
  const targetBlock = blocks.find((block) => block.connectionId === targetConnectionId);
  if (!sourceBlock || !targetBlock) {
    return { valid: false, reason: "blocks-not-snapped" };
  }
  if (!sourceBlock.compatibleWith(targetBlock)) {
    return { valid: false, reason: "same-polarity" };
  }
  if (
    !hypsometer ||
    typeof hypsometer.hasSuccessfulMeasurement !== "function" ||
    !hypsometer.hasSuccessfulMeasurement(sourceElevationId, targetElevationId)
  ) {
    return { valid: false, reason: "measurement-required" };
  }
  return { valid: true, reason: "bridge-validated" };
}
