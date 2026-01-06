/* eslint-disable @typescript-eslint/no-require-imports */
const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
import type { BrowserWindow as BrowserWindowType } from "electron";
import * as path from "path";
import * as fs from "fs";
import { initDatabase, closeDatabase } from "./database";
import { setupIpcHandlers } from "./ipc-handlers";

let mainWindow: BrowserWindowType | null = null;
let windowCreated = false;

// Evitar múltiplas instâncias abrindo janelas em paralelo
const gotLock = app.requestSingleInstanceLock?.();
if (gotLock === false) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// Variáveis para os caminhos (inicializadas após app.whenReady)
let APP_PATHS: {
  appData: string;
  data: string;
  attachments: string;
  backups: string;
  templates: string;
  database: string;
};

const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];

function createWindow() {
  if (windowCreated) return;
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    icon: path.join(__dirname, "../resources/icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
    titleBarStyle: "default",
    show: false,
  });
  mainWindow = win;
  windowCreated = true;

  // Mostrar quando estiver pronto para evitar flash branco
  win.once("ready-to-show", () => {
    win.show();
  });

  // Abrir links externos no navegador padrão
  win.webContents.setWindowOpenHandler(({ url }: { url: string }) => {
    shell.openExternal(url);
    return { action: "deny" as const };
  });

  if (!app.isPackaged) {
    const devUrl =
      VITE_DEV_SERVER_URL && VITE_DEV_SERVER_URL.trim().length > 0
        ? VITE_DEV_SERVER_URL
        : "http://localhost:5173/";
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.on("closed", () => {
    mainWindow = null;
    windowCreated = false;
  });
}

app.once("ready", async () => {
  // Inicializar diretórios da aplicação
  const APP_DATA = app.getPath("userData");
  const DATA_DIR = path.join(APP_DATA, "data");
  const ATTACHMENTS_DIR = path.join(APP_DATA, "attachments");
  const BACKUPS_DIR = path.join(APP_DATA, "backups");
  const TEMPLATES_DIR = path.join(APP_DATA, "templates");

  // Criar diretórios se não existirem
  [DATA_DIR, ATTACHMENTS_DIR, BACKUPS_DIR, TEMPLATES_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  // Configurar caminhos
  APP_PATHS = {
    appData: APP_DATA,
    data: DATA_DIR,
    attachments: ATTACHMENTS_DIR,
    backups: BACKUPS_DIR,
    templates: TEMPLATES_DIR,
    database: path.join(DATA_DIR, "gestao-ativos.db"),
  };

  if (process.env.RESET_DB === "1") {
    try {
      await (
        await import("./database")
      ).resetDatabase(APP_PATHS, app.isPackaged);
    } catch {}
  }
  await initDatabase(APP_PATHS.database, app.isPackaged);

  // Configurar handlers IPC
  setupIpcHandlers(APP_PATHS);

  // Configurar handlers de diálogo e shell
  setupDialogHandlers();

  // Criar janela principal
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    closeDatabase();
    app.quit();
  }
});

app.on("before-quit", () => {
  closeDatabase();
});

function setupDialogHandlers() {
  // Handler para diálogo de arquivo
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle("dialog:openFile", async (_event: any, options: any) => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, options);
    return result.canceled ? null : result.filePaths;
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle("dialog:saveFile", async (_event: any, options: any) => {
    if (!mainWindow) return null;
    const result = await dialog.showSaveDialog(mainWindow, options);
    return result.canceled ? null : result.filePath;
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle("shell:openPath", async (_event: any, filePath: string) => {
    return shell.openPath(filePath);
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle(
    "shell:showItemInFolder",
    async (_event: any, filePath: string) => {
      shell.showItemInFolder(filePath);
    }
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle("app:getPath", (_event: any, name: string) => {
    return APP_PATHS[name as keyof typeof APP_PATHS] || null;
  });

  ipcMain.handle("app:getVersion", () => {
    return app.getVersion();
  });
}
