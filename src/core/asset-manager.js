export class AssetManager {
  constructor() {
    this.images = new Map();
    this.audio = new Map();
    this.disposed = false;
  }

  loadImage(url) {
    this.ensureActive();
    if (!url) {
      throw new TypeError("An image URL is required.");
    }
    const cachedImage = this.images.get(url);
    if (cachedImage) {
      return cachedImage;
    }

    const image = new Image();
    const promise = new Promise((resolve, reject) => {
      image.addEventListener("load", () => resolve(image), { once: true });
      image.addEventListener(
        "error",
        () => {
          this.images.delete(url);
          reject(new Error(`Unable to load image asset: ${url}`));
        },
        { once: true },
      );
      image.src = url;
    });
    this.images.set(url, promise);
    return promise;
  }

  loadAudio(url) {
    this.ensureActive();
    if (!url) {
      throw new TypeError("An audio URL is required.");
    }
    const cachedAudio = this.audio.get(url);
    if (cachedAudio) {
      return cachedAudio.promise;
    }

    const audio = new Audio();
    audio.preload = "auto";
    const entry = { audio, promise: null };
    entry.promise = new Promise((resolve, reject) => {
      audio.addEventListener("loadedmetadata", () => resolve(audio), { once: true });
      audio.addEventListener(
        "error",
        () => {
          this.audio.delete(url);
          reject(new Error(`Unable to load audio asset: ${url}`));
        },
        { once: true },
      );
      audio.src = url;
      audio.load();
    });
    this.audio.set(url, entry);
    return entry.promise;
  }

  ensureActive() {
    if (this.disposed) {
      throw new Error("A disposed asset manager cannot load assets.");
    }
  }

  dispose() {
    if (this.disposed) {
      return;
    }

    for (const { audio } of this.audio.values()) {
      audio.pause();
    }
    this.images.clear();
    this.audio.clear();
    this.disposed = true;
  }
}
