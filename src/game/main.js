/**
 * @fileoverview Entry bootstrapper for Dynamo Hypsometer.
 */
(function (global) {
  "use strict";

  function boot() {
    if (!global.DynamoHypsometer || !global.DynamoHypsometer.DynamoHypsometerGame) {
      return;
    }
    global.DynamoHypsometer.instance = new global.DynamoHypsometer.DynamoHypsometerGame();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
