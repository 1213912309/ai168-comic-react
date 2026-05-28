import { create } from "zustand";
import { persist } from "zustand/middleware";
import { id as genId } from "@/lib/id";
import { apiFetch } from "@/lib/api-fetch";

export type Protocol = "openai" | "gemini" | "seedance" | "ucloud-seedance" | "kling" | "wan" | "dashscope" | "ollama";
export type Capability = "text" | "image" | "video";

export interface Model {
  id: string;
  name: string;
  checked: boolean;
}

export interface Provider {
  id: string;
  name: string;
  protocol: Protocol;
  capability: Capability;
  baseUrl: string;
  apiKey: string;
  secretKey?: string;
  models: Model[];
}

export interface ModelRef {
  providerId: string;
  modelId: string;
}

export interface ModelConfig {
  text: { protocol: Protocol; baseUrl: string; apiKey: string; secretKey?: string; modelId: string } | null;
  image: { protocol: Protocol; baseUrl: string; apiKey: string; secretKey?: string; modelId: string } | null;
  video: { protocol: Protocol; baseUrl: string; apiKey: string; secretKey?: string; modelId: string } | null;
}

interface ModelStore {
  providers: Provider[];
  defaultTextModel: ModelRef | null;
  defaultImageModel: ModelRef | null;
  defaultVideoModel: ModelRef | null;
  initialized: boolean;

  loadFromServer: () => Promise<void>;
  saveToServer: () => Promise<void>;
  addProvider: (provider: Omit<Provider, "id" | "models">) => string;
  updateProvider: (id: string, updates: Partial<Omit<Provider, "id">>) => void;
  removeProvider: (id: string) => void;
  setModels: (providerId: string, models: Model[]) => void;
  toggleModel: (providerId: string, modelId: string) => void;
  addManualModel: (providerId: string, modelId: string) => void;
  removeModel: (providerId: string, modelId: string) => void;
  setDefaultTextModel: (ref: ModelRef | null) => void;
  setDefaultImageModel: (ref: ModelRef | null) => void;
  setDefaultVideoModel: (ref: ModelRef | null) => void;
  getModelConfig: () => ModelConfig;
}

export const useModelStore = create<ModelStore>()(
  persist(
    (set, get) => ({
      providers: [],
      defaultTextModel: null,
      defaultImageModel: null,
      defaultVideoModel: null,
      initialized: false,

      loadFromServer: async () => {
        try {
          const res = await apiFetch("/api/settings/models");
          const data = await res.json();
          set({
            providers: data.providers || [],
            defaultTextModel: data.defaultTextModel || null,
            defaultImageModel: data.defaultImageModel || null,
            defaultVideoModel: data.defaultVideoModel || null,
            initialized: true,
          });
        } catch {
          set({ initialized: true });
        }
      },

      saveToServer: async () => {
        const s = get();
        try {
          await apiFetch("/api/settings/models", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              providers: s.providers,
              defaultTextModel: s.defaultTextModel,
              defaultImageModel: s.defaultImageModel,
              defaultVideoModel: s.defaultVideoModel,
            }),
          });
        } catch { /* silent */ }
      },

      addProvider: (provider) => {
        const id = genId();
        set((state) => ({
          providers: [...state.providers, { ...provider, id, models: [] }],
        }));
        get().saveToServer();
        return id;
      },

      updateProvider: (id, updates) => {
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        }));
        get().saveToServer();
      },

      removeProvider: (id) => {
        set((state) => ({
          providers: state.providers.filter((p) => p.id !== id),
          defaultTextModel:
            state.defaultTextModel?.providerId === id ? null : state.defaultTextModel,
          defaultImageModel:
            state.defaultImageModel?.providerId === id ? null : state.defaultImageModel,
          defaultVideoModel:
            state.defaultVideoModel?.providerId === id ? null : state.defaultVideoModel,
        }));
        get().saveToServer();
      },

      setModels: (providerId, models) => {
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === providerId ? { ...p, models } : p
          ),
        }));
        get().saveToServer();
      },

      toggleModel: (providerId, modelId) => {
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === providerId
              ? {
                  ...p,
                  models: p.models.map((m) =>
                    m.id === modelId ? { ...m, checked: !m.checked } : m
                  ),
                }
              : p
          ),
        }));
        get().saveToServer();
      },

      addManualModel: (providerId, modelId) => {
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === providerId
              ? {
                  ...p,
                  models: [
                    ...p.models,
                    { id: modelId, name: modelId, checked: true },
                  ],
                }
              : p
          ),
        }));
        get().saveToServer();
      },

      removeModel: (providerId, modelId) => {
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === providerId
              ? { ...p, models: p.models.filter((m) => m.id !== modelId) }
              : p
          ),
        }));
        get().saveToServer();
      },

      setDefaultTextModel: (ref) => { set({ defaultTextModel: ref }); get().saveToServer(); },
      setDefaultImageModel: (ref) => { set({ defaultImageModel: ref }); get().saveToServer(); },
      setDefaultVideoModel: (ref) => { set({ defaultVideoModel: ref }); get().saveToServer(); },

      getModelConfig: () => {
        const state = get();
        function resolve(ref: ModelRef | null) {
          if (!ref) return null;
          const provider = state.providers.find((p) => p.id === ref.providerId);
          if (!provider) return null;
          return {
            protocol: provider.protocol,
            baseUrl: provider.baseUrl,
            apiKey: provider.apiKey,
            secretKey: provider.secretKey,
            modelId: ref.modelId,
          };
        }
        return {
          text: resolve(state.defaultTextModel),
          image: resolve(state.defaultImageModel),
          video: resolve(state.defaultVideoModel),
        };
      },
    }),
    {
      name: "model-store",
      version: 2,
      migrate: (persistedState: unknown, fromVersion: number) => {
        // Called only when stored data has an explicit version number that differs from 2.
        // For data with no version field (legacy), the merge function below handles migration.
        if (fromVersion < 2) {
          const state = persistedState as Record<string, unknown>;
          const providers = (state.providers as Array<Record<string, unknown>>) ?? [];
          return {
            ...state,
            providers: providers.map((p) => {
              const caps = (p.capabilities as string[]) ?? [];
              return { ...p, capability: caps[0] ?? "text" };
            }),
          };
        }
        return persistedState;
      },
      merge: (persistedState: unknown, currentState) => {
        // Handles legacy stored data that has no version field (Zustand skips migrate in that case).
        const ps = persistedState as Record<string, unknown>;
        const providers = (ps?.providers as Array<Record<string, unknown>>) ?? [];
        const migrated = providers.map((p) => {
          if (typeof p.capability === "string") return p; // already migrated
          const caps = (p.capabilities as string[]) ?? [];
          return { ...p, capability: caps[0] ?? "text" };
        });
        return { ...currentState, ...ps, providers: migrated as unknown as Provider[] };
      },
    }
  )
);
