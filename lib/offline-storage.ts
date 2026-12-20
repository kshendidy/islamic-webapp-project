export type OfflineResourceSnapshot = {
  resource_group: string;
  resource_id: number;
  records: unknown[];
  etag?: string;
};

export type OfflineMutation = {
  type: string;
  resource_group: string;
  resource_id: number;
  record_type?: string | null;
  record_key?: string | null;
  data?: unknown;
};

type StoredSnapshot = OfflineResourceSnapshot & {
  key: string;
  updatedAt: number;
};

type StoredValue = {
  key: string;
  value: unknown;
};

const DATABASE_NAME = "islamic-webapp-offline";
const DATABASE_VERSION = 1;
const RESOURCE_STORE = "resources";
const VALUE_STORE = "values";

export const OFFLINE_AUDIO_CACHE = "islamic-webapp-offline-audio-v1";

export class OfflineStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OfflineStorageError";
  }
}

export class OfflineResourceMissingError extends OfflineStorageError {
  constructor(resourceGroup: string, resourceId: number) {
    super(`Offline resource ${resourceGroup}:${resourceId} is missing.`);
    this.name = "OfflineResourceMissingError";
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(
      new OfflineStorageError("This browser does not support offline storage."),
    );
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(RESOURCE_STORE)) {
        database.createObjectStore(RESOURCE_STORE, { keyPath: "key" });
      }
      if (!database.objectStoreNames.contains(VALUE_STORE)) {
        database.createObjectStore(VALUE_STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new OfflineStorageError("Could not open offline storage."));
    request.onblocked = () =>
      reject(new OfflineStorageError("Offline storage is blocked by another tab."));
  });
}

function getResourceKey(resourceGroup: string, resourceId: number) {
  return `${resourceGroup}:${resourceId}`;
}

export async function getOfflineSnapshot(
  resourceGroup: string,
  resourceId: number,
): Promise<OfflineResourceSnapshot | null> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(RESOURCE_STORE, "readonly");
    const request = transaction
      .objectStore(RESOURCE_STORE)
      .get(getResourceKey(resourceGroup, resourceId));
    request.onsuccess = () => {
      const result = request.result as StoredSnapshot | undefined;
      resolve(
        result
          ? {
              resource_group: result.resource_group,
              resource_id: result.resource_id,
              records: result.records,
              etag: result.etag,
            }
          : null,
      );
    };
    request.onerror = () => reject(new OfflineStorageError("Could not read offline data."));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(new OfflineStorageError("Could not read offline data."));
    };
  });
}

export async function saveOfflineSnapshot(snapshot: OfflineResourceSnapshot) {
  if (!Array.isArray(snapshot.records)) {
    throw new OfflineStorageError("The offline snapshot has an unexpected format.");
  }
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(RESOURCE_STORE, "readwrite");
    transaction.objectStore(RESOURCE_STORE).put({
      ...snapshot,
      key: getResourceKey(snapshot.resource_group, snapshot.resource_id),
      updatedAt: Date.now(),
    } satisfies StoredSnapshot);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(new OfflineStorageError("Could not save offline content. Check available storage."));
    };
    transaction.onabort = () => {
      database.close();
      reject(new OfflineStorageError("Could not save offline content. Check available storage."));
    };
  });
}

export async function deleteOfflineSnapshot(
  resourceGroup: string,
  resourceId: number,
) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(RESOURCE_STORE, "readwrite");
    transaction.objectStore(RESOURCE_STORE).delete(
      getResourceKey(resourceGroup, resourceId),
    );
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(new OfflineStorageError("Could not remove offline content."));
    };
    transaction.onabort = () => {
      database.close();
      reject(new OfflineStorageError("Could not remove offline content."));
    };
  });
}

export async function applyOfflineMutation(mutation: OfflineMutation) {
  const isRowMutation =
    mutation.type === "ROW_CREATE" ||
    mutation.type === "ROW_UPDATE" ||
    mutation.type === "ROW_DELETE";
  if (
    mutation.type !== "RESOURCE_DELETE" &&
    (!isRowMutation ||
      !mutation.record_type ||
      !mutation.record_key ||
      (mutation.type !== "ROW_DELETE" &&
        (typeof mutation.data !== "object" || mutation.data === null)))
  ) {
    throw new OfflineStorageError("The offline content update was invalid.");
  }

  const key = getResourceKey(mutation.resource_group, mutation.resource_id);
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(RESOURCE_STORE, "readwrite");
    const store = transaction.objectStore(RESOURCE_STORE);
    if (mutation.type === "RESOURCE_DELETE") {
      store.delete(key);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => {
        database.close();
        reject(new OfflineStorageError("Could not update offline content."));
      };
      transaction.onabort = () => {
        database.close();
        reject(new OfflineStorageError("Could not update offline content."));
      };
      return;
    }

    let missingResourceError: OfflineResourceMissingError | null = null;
    const request = store.get(key);
    request.onsuccess = () => {
      const snapshot = request.result as StoredSnapshot | undefined;
      if (!snapshot) {
        missingResourceError = new OfflineResourceMissingError(
          mutation.resource_group,
          mutation.resource_id,
        );
        transaction.abort();
        return;
      }

      if (
        (mutation.type === "ROW_CREATE" || mutation.type === "ROW_UPDATE") &&
        typeof mutation.data === "object" &&
        mutation.data !== null
      ) {
        const row = mutation.data as Record<string, unknown>;
        const nextRecord = {
          ...row,
          record_type: row.record_type ?? mutation.record_type,
        };
        const rowIndex = snapshot.records.findIndex((record) => {
          if (typeof record !== "object" || record === null) return false;
          const current = record as Record<string, unknown>;
          return (
            current.record_type === mutation.record_type &&
            String(current.id) === mutation.record_key
          );
        });
        if (rowIndex < 0) snapshot.records.push(nextRecord);
        else snapshot.records[rowIndex] = nextRecord;
        store.put({ ...snapshot, updatedAt: Date.now() });
      } else if (
        mutation.type === "ROW_DELETE" &&
        mutation.record_type &&
        mutation.record_key
      ) {
        snapshot.records = snapshot.records.filter((record) => {
          if (typeof record !== "object" || record === null) return true;
          const current = record as Record<string, unknown>;
          return !(
            current.record_type === mutation.record_type &&
            String(current.id) === mutation.record_key
          );
        });
        store.put({ ...snapshot, updatedAt: Date.now() });
      } else if (mutation.type === "RESOURCE_DELETE") {
        store.delete(key);
      }
    };
    request.onerror = () => transaction.abort();
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(new OfflineStorageError("Could not update offline content."));
    };
    transaction.onabort = () => {
      database.close();
      reject(
        missingResourceError ??
          new OfflineStorageError("Could not update offline content."),
      );
    };
  });
}

export async function getOfflineValue<T>(key: string): Promise<T | null> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(VALUE_STORE, "readonly");
    const request = transaction.objectStore(VALUE_STORE).get(key);
    request.onsuccess = () => {
      const result = request.result as StoredValue | undefined;
      resolve(result ? (result.value as T) : null);
    };
    request.onerror = () => reject(new OfflineStorageError("Could not read offline settings."));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(new OfflineStorageError("Could not read offline settings."));
    };
  });
}

export async function setOfflineValue(key: string, value: unknown) {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(VALUE_STORE, "readwrite");
    transaction.objectStore(VALUE_STORE).put({ key, value } satisfies StoredValue);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(new OfflineStorageError("Could not save offline settings."));
    };
    transaction.onabort = () => {
      database.close();
      reject(new OfflineStorageError("Could not save offline settings."));
    };
  });
}

export async function clearOfflineData() {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(
      [RESOURCE_STORE, VALUE_STORE],
      "readwrite",
    );
    transaction.objectStore(RESOURCE_STORE).clear();
    transaction.objectStore(VALUE_STORE).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new OfflineStorageError("Could not remove offline data."));
    transaction.onabort = () => reject(new OfflineStorageError("Could not remove offline data."));
  });
  database.close();
  if ("caches" in globalThis) {
    await caches.delete(OFFLINE_AUDIO_CACHE);
  }
}
