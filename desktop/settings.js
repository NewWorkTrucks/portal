const { app } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

/**
 * @typedef {Object} Settings
 * @property {import("electron").Rectangle} [windowBounds]
 * @property {boolean} isNotificationsEnabled
 * @property {boolean} hasSetLoginItem
 */

/** @type {Settings} */
const DEFAULT_SETTINGS = { isNotificationsEnabled: true, hasSetLoginItem: false };

function getSettingsFilePath() {
  return path.join(app.getPath("userData"), "settings.json");
}

/** @returns {Settings} */
function readSettings() {
  try {
    const storedSettings = JSON.parse(fs.readFileSync(getSettingsFilePath(), "utf8"));
    return { ...DEFAULT_SETTINGS, ...storedSettings };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** @param {Partial<Settings>} partialSettings */
function writeSettings(partialSettings) {
  const nextSettings = { ...readSettings(), ...partialSettings };
  fs.mkdirSync(app.getPath("userData"), { recursive: true });
  fs.writeFileSync(getSettingsFilePath(), JSON.stringify(nextSettings, null, 2));
}

module.exports = { readSettings, writeSettings };
