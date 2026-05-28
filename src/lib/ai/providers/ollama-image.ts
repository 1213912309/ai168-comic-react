import type { AIProvider, TextOptions, ImageOptions } from "../types";
import fs from "node:fs";
import path from "node:path";
import { id as genId } from "@/lib/id";

export class OllamaImageProvider implements AIProvider {
  private baseUrl: string;
  private defaultModel: string;
  private uploadDir: string;

  constructor(params?: { baseUrl?: string; model?: string; uploadDir?: string }) {
    this.baseUrl = (params?.baseUrl || process.env.OLLAMA_BASE_URL || "http://localhost:11434").replace(/\/+$/, "");
    this.defaultModel = params?.model || process.env.OLLAMA_MODEL || "dall-e-3";
    this.uploadDir = params?.uploadDir || process.env.UPLOAD_DIR || "./uploads";
  }

  async generateText(prompt: string, options?: TextOptions): Promise<string> {
    const model = options?.model || this.defaultModel;
    const body: Record<string, unknown> = {
      model,
      prompt,
      stream: false,
    };
    if (options?.systemPrompt) {
      body.system = options.systemPrompt;
    }

    const res = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Ollama generate error: ${res.status} ${res.statusText}`);

    const json = await res.json();
    return json.response || "";
  }

  async generateImage(prompt: string, options?: ImageOptions): Promise<string> {
    const model = options?.model || this.defaultModel;
    const size = options?.size || "1024x1024";
    const [width, height] = size.split("x").map(Number);

    const res = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: {
          width: width || 1024,
          height: height || 1024,
        },
      }),
    });
    if (!res.ok) throw new Error(`Ollama image generate error: ${res.status} ${res.statusText}`);

    const json = await res.json();
    // Ollama returns { images: string[] } (base64) or { image: string } (base64)
    const images = json.images || (json.image ? [json.image] : null);
    if (!images || images.length === 0) throw new Error("No image data returned from Ollama");

    const buffer = Buffer.from(images[0], "base64");

    const filename = `${genId()}.png`;
    const dir = path.join(this.uploadDir, "frames");
    fs.mkdirSync(dir, { recursive: true });
    const filepath = path.join(dir, filename);
    fs.writeFileSync(filepath, buffer);

    return filepath;
  }
}
