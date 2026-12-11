import * as vscode from "vscode";
import type { OfficePanelProvider } from "./officePanel";
import { PixelGuyLook, pixelGuyLook, readLook } from "./pixelGuy";
import type { YourGuy } from "./yourGuy";

// The looks the Office keeps for workers whose host doesn't (the Claude Code bridge's, or an older host's), by agent id.
const LOOKS_KEY = "officeSim.guyLooks";
// Enough for every session someone keeps around; the oldest go first.
const KEPT = 200;

// Right-click a guy in the Office, Customize This Guy (or Reset This Guy's Look): your guy goes to the maker as ever;
// a host's agent goes to the host once it listens (onDidRequestCustomize), since it keeps his look; anyone else gets
// the maker here and keeps the look in globalState.
export class GuyLooks implements vscode.Disposable {
  private readonly requestEmitter = new vscode.EventEmitter<string>();
  readonly onDidRequestCustomize = this.requestEmitter.event;
  // Set once a host listens for customize requests.
  hostCustomizes = false;
  private looks: Map<string, PixelGuyLook>;

  constructor(private readonly office: OfficePanelProvider, private readonly yourGuy: YourGuy, private readonly state: vscode.Memento) {
    const saved = state.get<unknown>(LOOKS_KEY);
    this.looks = new Map();
    if (saved !== null && typeof saved === "object") {
      for (const [id, look] of Object.entries(saved as Record<string, unknown>)) {
        if (look !== null && typeof look === "object") {
          this.looks.set(id, readLook(look, pixelGuyLook(id)));
        }
      }
    }
    office.setCustomLooks(this.looks);
  }

  async customize(id: string): Promise<void> {
    if (id === "you") {
      await this.yourGuy.customize();
      return;
    }
    const agent = this.office.agentById(id);
    if (agent === undefined) {
      return;
    }
    if (this.hostCustomizes && this.office.hostOwnsAgents) {
      this.requestEmitter.fire(id);
      return;
    }
    const start = this.looks.get(id) ?? agent.look ?? pixelGuyLook(agent.seed);
    const look = await this.office.editLook(start, agent.title !== undefined && agent.title !== "" ? `Customize ${agent.title}` : "Customize this guy");
    if (look !== undefined) {
      this.looks.delete(id);
      this.looks.set(id, look);
      while (this.looks.size > KEPT) {
        this.looks.delete(this.looks.keys().next().value as string);
      }
      await this.save();
    }
  }

  // Back to the look his seed (or his host) gives him.
  async reset(id: string): Promise<void> {
    if (id === "you" || !this.looks.delete(id)) {
      return;
    }
    await this.save();
  }

  dispose(): void {
    this.requestEmitter.dispose();
  }

  private async save(): Promise<void> {
    this.office.setCustomLooks(this.looks);
    await this.state.update(LOOKS_KEY, Object.fromEntries(this.looks));
  }
}

// The guy a right-click in the Office was on: the webview's context menu passes { officeGuy: id }.
export function guyFromContext(context: unknown): string | undefined {
  const id = context !== null && typeof context === "object" ? (context as { officeGuy?: unknown }).officeGuy : undefined;
  return typeof id === "string" && id !== "" ? id : undefined;
}
