/**
 * Caché en memoria con marca de tiempo. Un solo valor por instancia:
 * suficiente para este caso de uso (un snapshot de vuelos y otro de buques).
 */
export class SnapshotCache {
  constructor(label) {
    this.label = label;
    this.data = [];
    this.updatedAt = null;
    this.lastError = null;
  }

  set(data) {
    this.data = data;
    this.updatedAt = new Date().toISOString();
    this.lastError = null;
  }

  setError(error) {
    this.lastError = error?.message ?? String(error);
  }

  toPayload() {
    return {
      updatedAt: this.updatedAt,
      count: this.data.length,
      items: this.data,
      error: this.lastError,
    };
  }
}
