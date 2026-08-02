import fs from "fs";
import path from "path";
import zlib from "zlib";
import * as schema from "./schema";

let pool: any = null;
let db: any = null;

const DB_GZ_PATH = path.join(process.cwd(), "data_db.json.gz");
const BACKUP_GZ_PATH = path.join(process.cwd(), "data_db_backup.json.gz");

const loadStoresFromFile = (): Map<string, any[]> => {
  const stores = new Map<string, any[]>();

  const tryLoadPath = (filePath: string): boolean => {
    try {
      if (fs.existsSync(filePath)) {
        const gzBuffer = fs.readFileSync(filePath);
        if (gzBuffer.length > 0) {
          let decompressed = "";
          try {
            decompressed = zlib.gunzipSync(gzBuffer).toString("utf-8");
          } catch {
            decompressed = gzBuffer.toString("utf-8");
          }
          if (decompressed.trim().startsWith("{")) {
            const parsed = JSON.parse(decompressed);
            let matchCount = 0;
            for (const [k, v] of Object.entries(parsed)) {
              if (Array.isArray(v)) {
                stores.set(k, v);
                if (k === "matches") matchCount = v.length;
              }
            }
            if (stores.size > 0) {
              console.log(`[AI Studio DB] Loaded persistent store from ${filePath} (${matchCount} matches)`);
              return true;
            }
          }
        }
      }
    } catch (err) {
      console.warn(`[AI Studio DB] Could not read db file ${filePath}:`, err);
    }
    return false;
  };

  const loadedPrimary = tryLoadPath(DB_GZ_PATH);
  const primaryMatchCount = stores.get("matches")?.length ?? 0;

  if (!loadedPrimary || primaryMatchCount === 0) {
    console.log("[AI Studio DB] Primary DB incomplete or empty, attempting backup snapshot...");
    tryLoadPath(BACKUP_GZ_PATH);
  }

  return stores;
};

const globalStores: Map<string, any[]> = (globalThis as any).__ai_studio_db_stores__ || loadStoresFromFile();
(globalThis as any).__ai_studio_db_stores__ = globalStores;

let saveTimer: NodeJS.Timeout | null = null;
const saveStoresToFile = () => {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    forceSaveDb();
  }, 500);
};

export function getGlobalStores(): Map<string, any[]> {
  return globalStores;
}

export function forceSaveDb(): void {
  try {
    const obj: Record<string, any[]> = {};
    for (const [k, v] of globalStores.entries()) {
      obj[k] = v;
    }
    const jsonStr = JSON.stringify(obj);
    const gzBuffer = zlib.gzipSync(Buffer.from(jsonStr, "utf-8"));
    const tmpPath = DB_GZ_PATH + ".tmp";
    fs.writeFileSync(tmpPath, gzBuffer);
    fs.renameSync(tmpPath, DB_GZ_PATH);

    // Create / update backup snapshot if DB has healthy match count
    if (obj.matches && obj.matches.length > 1000) {
      try {
        fs.writeFileSync(BACKUP_GZ_PATH, gzBuffer);
      } catch {}
    }
  } catch (err) {
    console.warn("[AI Studio DB] Could not force save db store:", err);
  }
}

  const getTableName = (table: any): string => {
    if (typeof table === "string") return table;
    if (!table) return "default";
    return (
      table[Symbol.for("drizzle:Name")] ??
      table[Symbol.for("drizzle:BaseName")] ??
      table?._?.name ??
      table?.name ??
      "default"
    );
  };

  const getStore = (table: any): any[] => {
    const name = getTableName(table);
    if (!globalStores.has(name)) {
      globalStores.set(name, []);
    }
    return globalStores.get(name)!;
  };

  const findUniqueKey = (item: any) => {
    if (item.scrimId !== undefined) return { key: "scrimId", val: item.scrimId };
    if (item.scrim_id !== undefined) return { key: "scrimId", val: item.scrim_id };
    if (item.externalMatchId !== undefined) return { key: "externalMatchId", val: item.externalMatchId };
    if (item.external_match_id !== undefined) return { key: "externalMatchId", val: item.external_match_id };
    if (item.externalId !== undefined) return { key: "externalId", val: item.externalId };
    if (item.external_id !== undefined) return { key: "externalId", val: item.external_id };
    if (item.slug !== undefined) return { key: "slug", val: item.slug };
    if (item.id !== undefined) return { key: "id", val: item.id };
    return null;
  };

  const createQueryChain = (initialTargetTable: any = null) => {
    let currentTable = initialTargetTable;
    let limitVal: number | null = null;
    let pendingUpdates: any = null;
    let activeWhereClause: any = null;

    const getTargetStore = () => getStore(currentTable);

    const filterStoreByClause = (store: any[], clause: any) => {
      if (!clause) return store;

      const extractEqs = (c: any): Array<{ colName: string; val: any }> => {
        if (!c) return [];
        if (c.queryChunks) {
          let colName: string | null = null;
          let val: any = undefined;
          for (const chunk of c.queryChunks) {
            if (chunk && typeof chunk === "object") {
              if ("name" in chunk && chunk.name) {
                colName = chunk.name;
              } else if ("value" in chunk && !("queryChunks" in chunk) && (chunk.constructor?.name === "Param" || "brand" in chunk)) {
                val = chunk.value;
              }
            }
          }
          if (colName && val !== undefined) {
            return [{ colName, val }];
          }
          const res: Array<{ colName: string; val: any }> = [];
          for (const chunk of c.queryChunks) {
            if (chunk && typeof chunk === "object" && "queryChunks" in chunk) {
              res.push(...extractEqs(chunk));
            }
          }
          if (res.length > 0) return res;
        }
        if (c.right?.value !== undefined && c.left?.name) {
          return [{ colName: c.left.name, val: c.right.value }];
        }
        return [];
      };

      const eqs = extractEqs(clause);
      if (eqs.length === 0) return store;

      const toCamel = (str: string) => str.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

      return store.filter((item) => {
        for (const { colName, val } of eqs) {
          const camel = toCamel(colName);
          const v1 = item[camel];
          const v2 = item[colName];
          const matches = (v1 !== undefined && String(v1) === String(val)) || (v2 !== undefined && String(v2) === String(val));
          if (!matches) return false;
        }
        return true;
      });
    };

    const chain: any = {
      from: (table: any) => {
        currentTable = table;
        return chain;
      },
      where: (clause: any) => {
        activeWhereClause = clause;
        if (pendingUpdates) {
          const store = getTargetStore();
          let targetId: any = null;
          if (clause && typeof clause === "object") {
            targetId = clause?.right?.value ?? clause?.value ?? clause?.config?.param ?? clause?.left?.value;
          }
          if (targetId !== null && targetId !== undefined) {
            const item = store.find((r) => r.id === targetId || String(r.id) === String(targetId));
            if (item) {
              Object.assign(item, pendingUpdates, { updatedAt: new Date() });
            }
          } else {
            for (const item of store) {
              Object.assign(item, pendingUpdates, { updatedAt: new Date() });
            }
          }
          saveStoresToFile();
        }
        return chain;
      },
      orderBy: (...args: any[]) => chain,
      limit: (l: number) => {
        limitVal = l;
        return chain;
      },
      innerJoin: () => chain,
      leftJoin: () => chain,
      offset: () => chain,
      set: (updates: any) => {
        pendingUpdates = updates;
        return chain;
      },
      values: (val: any) => {
        const store = getTargetStore();
        const items = Array.isArray(val) ? val : [val];
        const insertedList: any[] = [];

        for (const inputItem of items) {
          const uKey = findUniqueKey(inputItem);
          let existingIndex = -1;
          if (uKey) {
            existingIndex = store.findIndex((r) => r[uKey.key] === uKey.val);
          }

          if (existingIndex >= 0) {
            const updated = {
              ...store[existingIndex],
              ...inputItem,
              updatedAt: new Date(),
            };
            store[existingIndex] = updated;
            insertedList.push(updated);
          } else {
            const inserted = {
              id: inputItem.id ?? store.length + 1,
              createdAt: new Date(),
              updatedAt: new Date(),
              ...inputItem,
            };
            store.push(inserted);
            insertedList.push(inserted);
          }
        }

        saveStoresToFile();

        const res = insertedList;
        return {
          returning: () => res,
          onConflictDoUpdate: ({ set }: any = {}) => {
            if (set) {
              for (const item of res) {
                Object.assign(item, set);
              }
              saveStoresToFile();
            }
            return {
              returning: () => res,
              then: (resolve: any) => resolve(res),
            };
          },
          then: (resolve: any) => resolve(res),
        };
      },
      returning: () => {
        let store = getTargetStore();
        if (activeWhereClause) {
          store = filterStoreByClause(store, activeWhereClause);
        }
        return limitVal ? store.slice(0, limitVal) : [...store];
      },
      onConflictDoUpdate: () => chain,
      then: (resolve: any) => {
        let store = getTargetStore();
        if (activeWhereClause) {
          store = filterStoreByClause(store, activeWhereClause);
        }
        if (limitVal) store = store.slice(0, limitVal);
        return resolve([...store]);
      },
    };
    return chain;
  };

  db = {
    execute: async (query: any) => {
      const scrimsStore = globalStores.get("scrims") ?? [];
      const rows = scrimsStore.map((s) => ({
        id: s.id,
        scrim_id: s.scrimId,
        time: s.time,
        mode: s.mode,
        map: s.map,
        duration: s.duration,
        scoreline: s.scoreline,
        winner_team_code: s.winnerTeamCode,
        is_tournament: s.isTournament,
        team1_code: s.team1Code,
        team1_name: s.team1Name,
        team2_code: s.team2Code,
        team2_name: s.team2Name,
        team1_players: s.team1Players,
        team2_players: s.team2Players,
        mvp_player: s.mvpPlayer,
        mvp_team: s.mvpTeam,
        created_at: s.createdAt,
      }));
      return { rows };
    },
    select: (args?: any) => createQueryChain(),
    selectDistinct: (args?: any) => createQueryChain(),
    insert: (table: any) => createQueryChain(table),
    update: (table: any) => createQueryChain(table),
    delete: (table: any) => createQueryChain(table),
    query: new Proxy({}, { get: () => createQueryChain() }),
  };

export { pool, db };
export * from "./schema";
