export class TitleScreenState {
  constructor(
    {
      startButton,
      levelSelectButton,
      menuActions,
      instructionsButton,
      controlsButton,
      screenMessage,
      titleScreen,
      levelScreen,
      audioSettingsButton,
      audioSettingsPanel,
      muteAudioButton,
      audioVolume,
      audioVolumeValue,
    },
    {
      onStartGame,
      onLevelSelect,
      onInstructions,
      onControls,
      audioSettings,
      onAudioSettingsChange,
    },
  ) {
    this.startButton = startButton;
    this.levelSelectButton = levelSelectButton;
    this.menuActions = menuActions;
    this.instructionsButton = instructionsButton;
    this.controlsButton = controlsButton;
    this.screenMessage = screenMessage;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.audioSettingsButton = audioSettingsButton;
    this.audioSettingsPanel = audioSettingsPanel;
    this.muteAudioButton = muteAudioButton;
    this.audioVolume = audioVolume;
    this.audioVolumeValue = audioVolumeValue;
    this.onStartGame = onStartGame;
    this.onOpenLevelSelect = onLevelSelect;
    this.onOpenInstructions = onInstructions;
    this.onOpenControls = onControls;
    this.audioSettings = audioSettings;
    this.onAudioSettingsChange = onAudioSettingsChange;
    this.active = false;
    this.returnFocusOnEnter = false;
    this.returnFocusTarget = null;
    this.onStart = () => this.startLevel("guided-starter");
    this.onLevelSelect = () => this.openLevelSelect();
    this.onOpenInstructionsClick = () => this.openInstructions();
    this.onOpenControlsClick = () => this.openControls();
    this.onToggleAudioSettings = () => this.toggleAudioSettings();
    this.onToggleMute = () => this.toggleMute();
    this.onVolumeChange = () => this.setVolume(Number(this.audioVolume.value));
  }

  enter() {
    this.titleScreen.hidden = false;
    this.levelScreen.hidden = true;
    this.menuActions.hidden = false;
    this.audioSettingsPanel.hidden = true;
    this.audioSettingsButton.setAttribute("aria-expanded", "false");
    this.screenMessage.textContent = "A NEW SIGNAL AWAITS";
    if (this.active) {
      return;
    }

    this.startButton.addEventListener("click", this.onStart);
    this.levelSelectButton.addEventListener("click", this.onLevelSelect);
    this.instructionsButton.addEventListener("click", this.onOpenInstructionsClick);
    this.controlsButton.addEventListener("click", this.onOpenControlsClick);
    this.audioSettingsButton.addEventListener("click", this.onToggleAudioSettings);
    this.muteAudioButton.addEventListener("click", this.onToggleMute);
    this.audioVolume.addEventListener("input", this.onVolumeChange);
    this.updateAudioSettings();
    this.active = true;
    if (this.returnFocusOnEnter) {
      (this.returnFocusTarget ?? this.startButton).focus();
      this.returnFocusOnEnter = false;
      this.returnFocusTarget = null;
    }
  }

  openLevelSelect() {
    this.rememberFocus(this.levelSelectButton);
    this.onOpenLevelSelect();
  }

  openControls() {
    this.rememberFocus(this.controlsButton);
    this.onOpenControls();
  }

  openInstructions() {
    this.rememberFocus(this.instructionsButton);
    this.onOpenInstructions();
  }

  startLevel(levelName) {
    this.rememberFocus(this.startButton);
    this.onStartGame(levelName);
  }

  rememberFocus(target) {
    this.returnFocusOnEnter = true;
    this.returnFocusTarget = target;
  }

  toggleAudioSettings() {
    const isExpanded = this.audioSettingsButton.getAttribute("aria-expanded") === "true";
    this.audioSettingsButton.setAttribute("aria-expanded", String(!isExpanded));
    this.audioSettingsPanel.hidden = isExpanded;
    this.screenMessage.textContent = isExpanded
      ? "A NEW SIGNAL AWAITS"
      : "AUDIO SETTINGS OPEN";
  }

  toggleMute() {
    this.audioSettings.muted = !this.audioSettings.muted;
    this.updateAudioSettings();
    this.onAudioSettingsChange();
  }

  setVolume(volume) {
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
      throw new RangeError("Audio volume must be between zero and one.");
    }
    this.audioSettings.volume = volume;
    this.updateAudioSettings();
    this.onAudioSettingsChange();
  }

  updateAudioSettings() {
    this.audioVolume.value = String(this.audioSettings.volume);
    this.audioVolumeValue.textContent = `${Math.round(this.audioSettings.volume * 100)}%`;
    this.muteAudioButton.textContent = this.audioSettings.muted ? "UNMUTE" : "MUTE";
    this.muteAudioButton.setAttribute("aria-pressed", String(this.audioSettings.muted));
  }

  render(renderer) {
    renderer.renderTitleBackground();
    renderer.renderWorld();
    renderer.renderForeground();
  }

  exit() {
    if (!this.active) {
      return;
    }

    this.startButton.removeEventListener("click", this.onStart);
    this.levelSelectButton.removeEventListener("click", this.onLevelSelect);
    this.instructionsButton.removeEventListener("click", this.onOpenInstructionsClick);
    this.controlsButton.removeEventListener("click", this.onOpenControlsClick);
    this.audioSettingsButton.removeEventListener("click", this.onToggleAudioSettings);
    this.muteAudioButton.removeEventListener("click", this.onToggleMute);
    this.audioVolume.removeEventListener("input", this.onVolumeChange);
    this.active = false;
  }
}
