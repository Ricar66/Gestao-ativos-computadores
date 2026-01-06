import { ipcMain, shell, app } from "electron";
import { query, run, get, saveDatabase } from "./database";
import { v4 as uuidv4 } from "uuid";
import * as fs from "fs";
import * as path from "path";
import archiver from "archiver";
import extract from "extract-zip";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

// PapaParse precisa ser importado via require para funcionar corretamente com CJS
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Papa = require("papaparse");

interface AppPaths {
  appData: string;
  data: string;
  attachments: string;
  backups: string;
  templates: string;
  database: string;
}

export function setupIpcHandlers(paths: AppPaths) {
  // ==================== DATABASE ====================
  ipcMain.handle(
    "db:query",
    (_event: Electron.IpcMainInvokeEvent, sql: string, params?: unknown[]) => {
      return query(sql, params || []);
    }
  );

  ipcMain.handle(
    "db:run",
    (_event: Electron.IpcMainInvokeEvent, sql: string, params?: unknown[]) => {
      return run(sql, params || []);
    }
  );

  ipcMain.handle(
    "db:get",
    (_event: Electron.IpcMainInvokeEvent, sql: string, params?: unknown[]) => {
      return get(sql, params || []);
    }
  );

  ipcMain.handle(
    "db:transaction",
    (
      _event: Electron.IpcMainInvokeEvent,
      queries: Array<{ sql: string; params?: unknown[] }>
    ) => {
      const results: unknown[] = [];
      for (const q of queries) {
        results.push(run(q.sql, q.params || []));
      }
      saveDatabase();
      return results;
    }
  );

  // ==================== ATIVOS ====================
  ipcMain.handle("ativos:getAll", () => {
    return query(`
      SELECT
        a.*,
        c.nome as colaborador_nome,
        c.cpf as colaborador_cpf,
        f.codigo as filial_codigo,
        f.descricao as filial_descricao,
        cc.codigo as cc_codigo,
        cc.descricao as cc_descricao
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
      ORDER BY a.updated_at DESC
    `);
  });

  ipcMain.handle(
    "ativos:getById",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      return get(
        `
      SELECT
        a.*,
        c.nome as colaborador_nome,
        c.cpf as colaborador_cpf,
        f.codigo as filial_codigo,
        f.descricao as filial_descricao,
        cc.codigo as cc_codigo,
        cc.descricao as cc_descricao
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
      WHERE a.id = ?
    `,
        [id]
      );
    }
  );

  ipcMain.handle(
    "ativos:create",
    (_event: Electron.IpcMainInvokeEvent, data: Record<string, unknown>) => {
      const id = uuidv4();
      const now = new Date().toISOString();

      run(
        `
      INSERT INTO ativos (
        id, tipo, marca, modelo, numero_serie, patrimonio, ano, acessorios,
        status, colaborador_id, filial_id, centro_custo_id, data_aquisicao,
        valor_aquisicao, nota_fiscal, garantia_ate, observacoes, termo_assinado,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `,
        [
          id,
          data.tipo,
          data.marca,
          data.modelo,
          data.numero_serie,
          data.patrimonio,
          data.ano,
          data.acessorios,
          data.status || "em_estoque",
          data.colaborador_id || null,
          data.filial_id || null,
          data.centro_custo_id || null,
          data.data_aquisicao || null,
          data.valor_aquisicao || null,
          data.nota_fiscal || null,
          data.garantia_ate || null,
          data.observacoes || null,
          data.termo_assinado || 0,
          now,
          now,
        ]
      );

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "ativos:update",
    (
      _event: Electron.IpcMainInvokeEvent,
      id: string,
      data: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      const fields = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => `${k} = ?`)
        .join(", ");

      const values = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => data[k]);

      run(
        `
      UPDATE ativos SET ${fields}, updated_at = ? WHERE id = ?
    `,
        [...values, now, id]
      );

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "ativos:delete",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      run("DELETE FROM ativos WHERE id = ?", [id]);
    }
  );

  ipcMain.handle(
    "ativos:search",
    (_event: Electron.IpcMainInvokeEvent, filters: Record<string, unknown>) => {
      let sql = `
      SELECT
        a.*,
        c.nome as colaborador_nome,
        c.cpf as colaborador_cpf,
        f.codigo as filial_codigo,
        f.descricao as filial_descricao,
        cc.codigo as cc_codigo,
        cc.descricao as cc_descricao
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
      WHERE 1=1
    `;
      const params: unknown[] = [];

      if (filters.termo) {
        sql += ` AND (a.numero_serie LIKE ? OR a.patrimonio LIKE ? OR a.modelo LIKE ? OR a.marca LIKE ?)`;
        const term = `%${filters.termo}%`;
        params.push(term, term, term, term);
      }

      if (filters.status) {
        sql += ` AND a.status = ?`;
        params.push(filters.status);
      }

      if (filters.tipo) {
        sql += ` AND a.tipo = ?`;
        params.push(filters.tipo);
      }

      if (filters.marca) {
        sql += ` AND a.marca = ?`;
        params.push(filters.marca);
      }

      if (filters.filial_id) {
        sql += ` AND a.filial_id = ?`;
        params.push(filters.filial_id);
      }

      if (filters.colaborador_id) {
        sql += ` AND a.colaborador_id = ?`;
        params.push(filters.colaborador_id);
      }

      sql += ` ORDER BY a.updated_at DESC`;

      if (filters.limit) {
        sql += ` LIMIT ?`;
        params.push(filters.limit);
      }

      return query(sql, params);
    }
  );

  ipcMain.handle("ativos:getStats", () => {
    const total = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos"
    );
    const porStatus = query(`
      SELECT status, COUNT(*) as count FROM ativos GROUP BY status
    `);
    const porTipo = query(`
      SELECT tipo, COUNT(*) as count FROM ativos GROUP BY tipo ORDER BY count DESC
    `);
    const porMarca = query(`
      SELECT marca, COUNT(*) as count FROM ativos WHERE marca IS NOT NULL GROUP BY marca ORDER BY count DESC LIMIT 10
    `);
    const porFilial = query(`
      SELECT f.descricao as filial, COUNT(*) as count
      FROM ativos a
      LEFT JOIN filiais f ON a.filial_id = f.id
      WHERE f.descricao IS NOT NULL
      GROUP BY f.descricao
      ORDER BY count DESC
    `);
    const porAno = query(`
      SELECT ano, COUNT(*) as count FROM ativos WHERE ano IS NOT NULL GROUP BY ano ORDER BY ano DESC
    `);

    return {
      total: total?.count || 0,
      porStatus,
      porTipo,
      porMarca,
      porFilial,
      porAno,
    };
  });

  // ==================== COLABORADORES ====================
  ipcMain.handle("colaboradores:getAll", () => {
    return query(`
      SELECT
        c.*,
        f.codigo as filial_codigo,
        f.descricao as filial_descricao,
        cc.codigo as cc_codigo,
        cc.descricao as cc_descricao,
        g.nome as gestor_nome,
        (SELECT COUNT(*) FROM ativos WHERE colaborador_id = c.id AND status = 'em_uso') as qtd_ativos
      FROM colaboradores c
      LEFT JOIN filiais f ON c.filial_id = f.id
      LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
      LEFT JOIN colaboradores g ON c.gestor_id = g.id
      ORDER BY c.nome
    `);
  });

  ipcMain.handle(
    "colaboradores:getById",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      const colaborador = get(
        `
      SELECT
        c.*,
        f.codigo as filial_codigo,
        f.descricao as filial_descricao,
        cc.codigo as cc_codigo,
        cc.descricao as cc_descricao,
        g.nome as gestor_nome
      FROM colaboradores c
      LEFT JOIN filiais f ON c.filial_id = f.id
      LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
      LEFT JOIN colaboradores g ON c.gestor_id = g.id
      WHERE c.id = ?
    `,
        [id]
      );

      if (colaborador) {
        const ativos = query(
          `
        SELECT * FROM ativos WHERE colaborador_id = ? ORDER BY tipo
      `,
          [id]
        );
        return { ...colaborador, ativos };
      }

      return colaborador;
    }
  );

  ipcMain.handle(
    "colaboradores:update",
    (
      _event: Electron.IpcMainInvokeEvent,
      id: string,
      data: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      const fields = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => `${k} = ?`)
        .join(", ");

      const values = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => data[k]);

      run(
        `
      UPDATE colaboradores SET ${fields}, updated_at = ? WHERE id = ?
    `,
        [...values, now, id]
      );

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "colaboradores:delete",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      // Verificar se tem ativos vinculados
      const ativos = get<{ count: number }>(
        "SELECT COUNT(*) as count FROM ativos WHERE colaborador_id = ?",
        [id]
      );
      if (ativos && ativos.count > 0) {
        throw new Error(
          `Não é possível excluir. Colaborador possui ${ativos.count} ativo(s) vinculado(s).`
        );
      }
      run("DELETE FROM colaboradores WHERE id = ?", [id]);
    }
  );

  ipcMain.handle(
    "colaboradores:search",
    (_event: Electron.IpcMainInvokeEvent, filters: Record<string, unknown>) => {
      let sql = `
      SELECT
        c.*,
        f.descricao as filial_descricao,
        cc.descricao as cc_descricao,
        (SELECT COUNT(*) FROM ativos WHERE colaborador_id = c.id) as qtd_ativos
      FROM colaboradores c
      LEFT JOIN filiais f ON c.filial_id = f.id
      LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
      WHERE 1=1
    `;
      const params: unknown[] = [];

      if (filters.termo) {
        sql += ` AND (c.nome LIKE ? OR c.cpf LIKE ? OR c.cargo LIKE ?)`;
        const term = `%${filters.termo}%`;
        params.push(term, term, term);
      }

      if (filters.filial_id) {
        sql += ` AND c.filial_id = ?`;
        params.push(filters.filial_id);
      }

      if (filters.ativo !== undefined) {
        sql += ` AND c.ativo = ?`;
        params.push(filters.ativo);
      }

      sql += ` ORDER BY c.nome`;

      return query(sql, params);
    }
  );

  ipcMain.handle(
    "colaboradores:getByAtivo",
    (_event: Electron.IpcMainInvokeEvent, ativoId: string) => {
      return get(
        `
      SELECT c.* FROM colaboradores c
      INNER JOIN ativos a ON a.colaborador_id = c.id
      WHERE a.id = ?
    `,
        [ativoId]
      );
    }
  );

  // ==================== MOVIMENTAÇÕES ====================
  ipcMain.handle("movimentacoes:getAll", () => {
    return query(`
      SELECT
        m.*,
        a.tipo as ativo_tipo,
        a.marca as ativo_marca,
        a.modelo as ativo_modelo,
        a.numero_serie as ativo_serial,
        a.patrimonio as ativo_patrimonio,
        co.nome as colaborador_origem_nome,
        cd.nome as colaborador_destino_nome
      FROM movimentacoes m
      LEFT JOIN ativos a ON m.ativo_id = a.id
      LEFT JOIN colaboradores co ON m.colaborador_origem_id = co.id
      LEFT JOIN colaboradores cd ON m.colaborador_destino_id = cd.id
      ORDER BY m.data_movimentacao DESC
    `);
  });

  ipcMain.handle(
    "movimentacoes:getByAtivo",
    (_event: Electron.IpcMainInvokeEvent, ativoId: string) => {
      return query(
        `
      SELECT
        m.*,
        co.nome as colaborador_origem_nome,
        cd.nome as colaborador_destino_nome
      FROM movimentacoes m
      LEFT JOIN colaboradores co ON m.colaborador_origem_id = co.id
      LEFT JOIN colaboradores cd ON m.colaborador_destino_id = cd.id
      WHERE m.ativo_id = ?
      ORDER BY m.data_movimentacao DESC
    `,
        [ativoId]
      );
    }
  );

  ipcMain.handle(
    "movimentacoes:getByColaborador",
    (_event: Electron.IpcMainInvokeEvent, colaboradorId: string) => {
      return query(
        `
      SELECT
        m.*,
        a.tipo as ativo_tipo,
        a.marca as ativo_marca,
        a.modelo as ativo_modelo,
        a.patrimonio as ativo_patrimonio,
        co.nome as colaborador_origem_nome,
        cd.nome as colaborador_destino_nome
      FROM movimentacoes m
      LEFT JOIN ativos a ON m.ativo_id = a.id
      LEFT JOIN colaboradores co ON m.colaborador_origem_id = co.id
      LEFT JOIN colaboradores cd ON m.colaborador_destino_id = cd.id
      WHERE m.colaborador_origem_id = ? OR m.colaborador_destino_id = ?
      ORDER BY m.data_movimentacao DESC
    `,
        [colaboradorId, colaboradorId]
      );
    }
  );

  ipcMain.handle(
    "movimentacoes:create",
    (_event: Electron.IpcMainInvokeEvent, data: Record<string, unknown>) => {
      const id = uuidv4();
      const now = new Date().toISOString();

      // Criar movimentação
      run(
        `
      INSERT INTO movimentacoes (
        id, ativo_id, tipo, colaborador_origem_id, colaborador_destino_id,
        responsavel, data_movimentacao, observacoes, termo_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
          id,
          data.ativo_id,
          data.tipo,
          data.colaborador_origem_id || null,
          data.colaborador_destino_id || null,
          data.responsavel,
          data.data_movimentacao || now,
          data.observacoes || null,
          data.termo_id || null,
          now,
        ]
      );

      // Atualizar status do ativo conforme tipo de movimentação
      let novoStatus: string;
      let novoColaboradorId: string | null = null;

      switch (data.tipo) {
        case "entrega":
          novoStatus = "em_uso";
          novoColaboradorId = data.colaborador_destino_id as string;
          break;
        case "devolucao":
          novoStatus = "em_estoque";
          novoColaboradorId = null;
          break;
        case "manutencao":
          novoStatus = "em_manutencao";
          // Manter colaborador atual
          const ativoManu = get<{ colaborador_id: string | null }>(
            "SELECT colaborador_id FROM ativos WHERE id = ?",
            [data.ativo_id]
          );
          novoColaboradorId = ativoManu?.colaborador_id || null;
          break;
        case "retorno_manutencao":
          // Se tinha colaborador antes, volta para em_uso, senão para estoque
          const ativo = get<{ colaborador_id: string | null }>(
            "SELECT colaborador_id FROM ativos WHERE id = ?",
            [data.ativo_id]
          );
          novoStatus = ativo?.colaborador_id ? "em_uso" : "em_estoque";
          novoColaboradorId = ativo?.colaborador_id || null;
          break;
        case "baixa":
          novoStatus = "baixado";
          novoColaboradorId = null;
          break;
        case "troca":
          novoStatus = "em_uso";
          novoColaboradorId = data.colaborador_destino_id as string;
          break;
        default:
          novoStatus = "em_uso";
      }

      run(
        `
      UPDATE ativos SET status = ?, colaborador_id = ?, updated_at = ? WHERE id = ?
    `,
        [novoStatus, novoColaboradorId, now, data.ativo_id]
      );

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "movimentacoes:getRecentes",
    (_event: Electron.IpcMainInvokeEvent, limit = 10) => {
      return query(
        `
      SELECT
        m.*,
        a.tipo as ativo_tipo,
        a.marca as ativo_marca,
        a.modelo as ativo_modelo,
        a.patrimonio as ativo_patrimonio,
        co.nome as colaborador_origem_nome,
        cd.nome as colaborador_destino_nome
      FROM movimentacoes m
      LEFT JOIN ativos a ON m.ativo_id = a.id
      LEFT JOIN colaboradores co ON m.colaborador_origem_id = co.id
      LEFT JOIN colaboradores cd ON m.colaborador_destino_id = cd.id
      ORDER BY m.data_movimentacao DESC
      LIMIT ?
    `,
        [limit]
      );
    }
  );

  // ==================== TERMOS ====================
  ipcMain.handle("termos:getAll", () => {
    return query(`
      SELECT
        t.*,
        c.nome as colaborador_nome,
        c.cpf as colaborador_cpf,
        tp.nome as template_nome,
        (SELECT COUNT(*) FROM termos_ativos WHERE termo_id = t.id) as total_ativos
      FROM termos t
      LEFT JOIN colaboradores c ON t.colaborador_id = c.id
      LEFT JOIN templates_termo tp ON t.template_id = tp.id
      ORDER BY t.created_at DESC
    `);
  });

  ipcMain.handle(
    "termos:getById",
    async (_event: Electron.IpcMainInvokeEvent, id: string) => {
      // Buscar dados do termo
      const termo = get(
        `
        SELECT
          t.*,
          c.nome as colaborador_nome,
          c.cpf as colaborador_cpf,
          c.cargo as colaborador_cargo,
          c.matricula as colaborador_matricula,
          f.descricao as filial_descricao,
          cc.descricao as cc_descricao,
          tp.nome as template_nome,
          tp.conteudo as template_conteudo
        FROM termos t
        LEFT JOIN colaboradores c ON t.colaborador_id = c.id
        LEFT JOIN filiais f ON c.filial_id = f.id
        LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
        LEFT JOIN templates_termo tp ON t.template_id = tp.id
        WHERE t.id = ?
        `,
        [id]
      );

      if (!termo) return null;

      // Buscar ativos do termo
      const ativos = query(
        `
        SELECT
          a.id, a.tipo, a.marca, a.modelo, a.numero_serie, a.patrimonio, a.acessorios
        FROM termos_ativos ta
        JOIN ativos a ON ta.ativo_id = a.id
        WHERE ta.termo_id = ?
        `,
        [id]
      );

      return { ...termo, ativos };
    }
  );

  ipcMain.handle(
    "termos:create",
    (_event: Electron.IpcMainInvokeEvent, data: Record<string, unknown>) => {
      const id = uuidv4();
      const now = new Date().toISOString();

      run(
        `
      INSERT INTO termos (
        id, template_id, colaborador_id,
        tipo, status, data_geracao, responsavel, observacoes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
          id,
          data.template_id || null,
          data.colaborador_id,
          data.tipo,
          "pendente",
          now,
          data.responsavel,
          data.observacoes || null,
          now,
          now,
        ]
      );

      // Se tiver ativo_id único (compatibilidade), adicionar na tabela de relacionamento
      if (data.ativo_id) {
        run(
          `INSERT INTO termos_ativos (id, termo_id, ativo_id, created_at) VALUES (?, ?, ?, ?)`,
          [uuidv4(), id, data.ativo_id, now]
        );
      }

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "termos:update",
    (
      _event: Electron.IpcMainInvokeEvent,
      id: string,
      data: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      const fields = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => `${k} = ?`)
        .join(", ");

      const values = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => data[k]);

      run(
        `
      UPDATE termos SET ${fields}, updated_at = ? WHERE id = ?
    `,
        [...values, now, id]
      );

      // Se marcou como assinado, atualizar o ativo
      if (data.status === "assinado") {
        const termo = get<{ ativo_id: string }>(
          "SELECT ativo_id FROM termos WHERE id = ?",
          [id]
        );
        if (termo) {
          run(
            "UPDATE ativos SET termo_assinado = 1, updated_at = ? WHERE id = ?",
            [now, termo.ativo_id]
          );
        }
      }

      return { id, ...data };
    }
  );

  ipcMain.handle("termos:getPendentes", () => {
    return query(`
      SELECT
        t.*,
        a.tipo as ativo_tipo,
        a.marca as ativo_marca,
        a.modelo as ativo_modelo,
        a.patrimonio as ativo_patrimonio,
        c.nome as colaborador_nome,
        f.descricao as filial_descricao
      FROM termos t
      LEFT JOIN ativos a ON t.ativo_id = a.id
      LEFT JOIN colaboradores c ON t.colaborador_id = c.id
      LEFT JOIN filiais f ON c.filial_id = f.id
      WHERE t.status = 'pendente'
      ORDER BY t.created_at ASC
    `);
  });

  ipcMain.handle(
    "termos:gerarPDF",
    async (
      _event: Electron.IpcMainInvokeEvent,
      termoId: string,
      _templateId: string
    ) => {
      // Buscar dados do termo com informações completas
      const termo = get<Record<string, unknown>>(
        `
      SELECT
        t.*,
        c.nome as colaborador_nome,
        c.cpf as colaborador_cpf,
        c.cargo as colaborador_cargo,
        c.email as colaborador_email,
        c.matricula as colaborador_matricula,
        f.descricao as filial,
        cc.descricao as centro_custo,
        g.nome as gestor_nome
      FROM termos t
      LEFT JOIN colaboradores c ON t.colaborador_id = c.id
      LEFT JOIN filiais f ON c.filial_id = f.id
      LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
      LEFT JOIN colaboradores g ON c.gestor_id = g.id
      WHERE t.id = ?
    `,
        [termoId]
      );

      if (!termo) throw new Error("Termo não encontrado");

      // Buscar ativos do termo (múltiplos ativos via tabela termos_ativos)
      let ativos = query<Record<string, unknown>>(
        `
        SELECT a.*
        FROM termos_ativos ta
        JOIN ativos a ON ta.ativo_id = a.id
        WHERE ta.termo_id = ?
      `,
        [termoId]
      );

      // Fallback: se não há ativos na nova tabela, tentar buscar pelo ativo_id antigo
      if (!ativos || ativos.length === 0) {
        const ativoAntigo = get<Record<string, unknown>>(
          `SELECT a.* FROM ativos a JOIN termos t ON t.ativo_id = a.id WHERE t.id = ?`,
          [termoId]
        );
        if (ativoAntigo) {
          ativos = [ativoAntigo];
        }
      }

      // Buscar configurações
      const empresaConfig = get<{ valor: string }>(
        "SELECT valor FROM configuracoes WHERE chave = 'empresa_nome'"
      );
      const empresaNome = empresaConfig?.valor || "TRACBEL AGRO";

      // Buscar logo - tentar múltiplos caminhos
      const logoPaths = [
        path.join(process.cwd(), "logo.png"),
        path.join(app.getAppPath(), "logo.png"),
        path.join(paths.appData, "logo.png"),
        path.join(__dirname, "..", "logo.png"),
        path.join(__dirname, "..", "..", "logo.png"),
      ];

      let logoImage: Awaited<
        ReturnType<typeof PDFDocument.prototype.embedPng>
      > | null = null;

      // Criar PDF no formato Tracbel Agro
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      // Tentar carregar o logo de qualquer caminho disponível
      for (const logoPath of logoPaths) {
        if (fs.existsSync(logoPath)) {
          try {
            const logoBytes = fs.readFileSync(logoPath);
            logoImage = await pdfDoc.embedPng(logoBytes);
            break;
          } catch {
            // Se não for PNG, tentar como JPG
            try {
              const logoBytes = fs.readFileSync(logoPath);
              logoImage = (await pdfDoc.embedJpg(
                logoBytes
              )) as typeof logoImage;
              break;
            } catch {
              // Logo inválido, continuar tentando próximo
            }
          }
        }
      }

      const page = pdfDoc.addPage([595, 842]); // A4
      const { width, height } = page.getSize();
      const margin = 40;
      let y = height - margin;

      // Cores
      const preto = rgb(0, 0, 0);
      const amarelo = rgb(0.96, 0.75, 0.1); // #F5BF1A - cor Tracbel
      const branco = rgb(1, 1, 1);
      const cinzaClaro = rgb(0.95, 0.95, 0.95);
      const cinzaMedio = rgb(0.7, 0.7, 0.7);

      // Função auxiliar para desenhar texto
      const drawText = (
        text: string,
        x: number,
        yPos: number,
        size: number,
        options: { bold?: boolean; color?: typeof preto } = {}
      ) => {
        page.drawText(text || "", {
          x,
          y: yPos,
          size,
          font: options.bold ? boldFont : font,
          color: options.color || preto,
        });
      };

      // Função para desenhar retângulo preenchido
      const drawFilledRect = (
        x: number,
        yPos: number,
        w: number,
        h: number,
        fillColor: typeof preto,
        borderColor?: typeof preto
      ) => {
        page.drawRectangle({
          x,
          y: yPos,
          width: w,
          height: h,
          color: fillColor,
          borderColor: borderColor,
          borderWidth: borderColor ? 0.5 : 0,
        });
      };

      // Função para desenhar célula de tabela com bordas corretas
      const drawTableCell = (
        x: number,
        yPos: number,
        w: number,
        h: number,
        text: string,
        options: {
          bold?: boolean;
          fontSize?: number;
          bgColor?: typeof preto;
          textColor?: typeof preto;
          align?: "left" | "center";
        } = {}
      ) => {
        const fontSize = options.fontSize || 9;
        const bgColor = options.bgColor || branco;
        const textColor = options.textColor || preto;

        // Fundo
        drawFilledRect(x, yPos, w, h, bgColor, preto);

        // Texto centralizado verticalmente
        const textFont = options.bold ? boldFont : font;
        const textWidth = textFont.widthOfTextAtSize(text || "", fontSize);
        const textX =
          options.align === "center" ? x + (w - textWidth) / 2 : x + 5;
        const textY = yPos + h / 2 - fontSize / 3;

        drawText(text || "", textX, textY, fontSize, {
          bold: options.bold,
          color: textColor,
        });
      };

      // ==================== HEADER COM LOGO ====================
      const headerHeight = 70;
      const contentWidth = width - 2 * margin;

      // Logo à esquerda
      if (logoImage) {
        const logoMaxWidth = 180;
        const logoMaxHeight = 50;
        const logoScale = Math.min(
          logoMaxWidth / logoImage.width,
          logoMaxHeight / logoImage.height
        );
        const logoWidth = logoImage.width * logoScale;
        const logoHeight = logoImage.height * logoScale;
        page.drawImage(logoImage, {
          x: margin,
          y: y - logoHeight - 5,
          width: logoWidth,
          height: logoHeight,
        });
      } else {
        // Texto da empresa se não tiver logo
        drawText(empresaNome, margin, y - 30, 18, { bold: true });
      }

      // Título à direita
      const titulo = "TERMO DE USO DE DISPOSITIVOS";
      const tituloWidth = boldFont.widthOfTextAtSize(titulo, 14);
      drawText(titulo, width - margin - tituloWidth, y - 25, 14, { bold: true });

      const subtitulo = "Equipamentos de Tecnologia da Informação";
      const subtituloWidth = font.widthOfTextAtSize(subtitulo, 10);
      drawText(subtitulo, width - margin - subtituloWidth, y - 40, 10);

      y -= headerHeight;

      // Linha separadora amarela
      drawFilledRect(margin, y, contentWidth, 3, amarelo);
      y -= 15;

      // ==================== BARRA DE INFORMAÇÕES ====================
      const infoBarHeight = 22;
      let infoValues = {
        area: "TI",
        codigo: "TI-001",
        revisao: "01",
        classificacao: "INTERNO",
        distribuicao: "DIGITAL",
        folha: "1/1",
        dataEntrega: "",
        acessoriosTem: undefined as undefined | boolean,
        acessoriosQuais: "",
        observacoesTexto: "",
      };

      try {
        const obsRaw = (termo.observacoes as string) || "";
        if (obsRaw && obsRaw.trim().startsWith("{")) {
          const parsed = JSON.parse(obsRaw);
          infoValues = { ...infoValues, ...parsed };
        } else if (obsRaw) {
          infoValues.observacoesTexto = obsRaw;
        }
      } catch {
        infoValues.observacoesTexto = (termo.observacoes as string) || "";
      }

      const infoCols = [
        { label: "ÁREA", value: infoValues.area || "TI" },
        { label: "CÓDIGO", value: infoValues.codigo || "TI-001" },
        { label: "REVISÃO", value: infoValues.revisao || "01" },
        { label: "CLASSIFICAÇÃO", value: infoValues.classificacao || "INTERNO" },
        { label: "DISTRIBUIÇÃO", value: infoValues.distribuicao || "DIGITAL" },
        { label: "FOLHA", value: infoValues.folha || "1/1" },
      ];
      const infoColWidth = contentWidth / infoCols.length;

      infoCols.forEach((col, i) => {
        const x = margin + i * infoColWidth;
        // Fundo amarelo para a barra
        drawFilledRect(x, y - infoBarHeight, infoColWidth, infoBarHeight, amarelo, preto);
        // Label
        const labelWidth = boldFont.widthOfTextAtSize(col.label, 7);
        drawText(col.label, x + (infoColWidth - labelWidth) / 2, y - 8, 7, { bold: true });
        // Valor
        const valueWidth = font.widthOfTextAtSize(col.value, 8);
        drawText(col.value, x + (infoColWidth - valueWidth) / 2, y - 18, 8);
      });

      y -= infoBarHeight + 12;

      // ==================== SEÇÃO: DADOS DO COLABORADOR ====================
      const sectionHeaderHeight = 22;
      const rowHeight = 24;

      // Header da seção (fundo preto)
      drawFilledRect(margin, y - sectionHeaderHeight, contentWidth, sectionHeaderHeight, preto);
      drawText("DADOS DO COLABORADOR", margin + 10, y - 15, 11, {
        bold: true,
        color: branco,
      });
      y -= sectionHeaderHeight;

      // Linha 1: Nome completo
      const labelWidth1 = 130;
      drawTableCell(margin, y - rowHeight, labelWidth1, rowHeight, "Nome do Colaborador", {
        bold: true,
        bgColor: cinzaClaro,
      });
      drawTableCell(
        margin + labelWidth1,
        y - rowHeight,
        contentWidth - labelWidth1,
        rowHeight,
        (termo.colaborador_nome as string) || ""
      );
      y -= rowHeight;

      // Linha 2: Matrícula | Cargo | CPF
      const col2Width = contentWidth / 6;
      drawTableCell(margin, y - rowHeight, col2Width, rowHeight, "Matrícula", {
        bold: true,
        bgColor: cinzaClaro,
      });
      drawTableCell(margin + col2Width, y - rowHeight, col2Width, rowHeight, (termo.colaborador_matricula as string) || "");

      drawTableCell(margin + col2Width * 2, y - rowHeight, col2Width * 0.8, rowHeight, "Cargo", {
        bold: true,
        bgColor: cinzaClaro,
      });
      drawTableCell(margin + col2Width * 2.8, y - rowHeight, col2Width * 1.4, rowHeight, (termo.colaborador_cargo as string) || "");

      drawTableCell(margin + col2Width * 4.2, y - rowHeight, col2Width * 0.6, rowHeight, "CPF", {
        bold: true,
        bgColor: cinzaClaro,
      });
      drawTableCell(margin + col2Width * 4.8, y - rowHeight, col2Width * 1.2, rowHeight, (termo.colaborador_cpf as string) || "");
      y -= rowHeight;

      // Linha 3: Área | Gestor Direto
      drawTableCell(margin, y - rowHeight, col2Width * 0.8, rowHeight, "Área", {
        bold: true,
        bgColor: cinzaClaro,
      });
      drawTableCell(margin + col2Width * 0.8, y - rowHeight, col2Width * 2.2, rowHeight, (termo.centro_custo as string) || (termo.filial as string) || "");

      drawTableCell(margin + col2Width * 3, y - rowHeight, col2Width * 1.2, rowHeight, "Gestor Direto", {
        bold: true,
        bgColor: cinzaClaro,
      });
      drawTableCell(margin + col2Width * 4.2, y - rowHeight, col2Width * 1.8, rowHeight, (termo.gestor_nome as string) || "");
      y -= rowHeight + 12;

      // ==================== SEÇÃO: ESPECIFICAÇÃO DOS EQUIPAMENTOS ====================
      drawFilledRect(margin, y - sectionHeaderHeight, contentWidth, sectionHeaderHeight, preto);
      drawText("ESPECIFICAÇÃO DOS EQUIPAMENTOS DISPONIBILIZADOS", margin + 10, y - 15, 11, {
        bold: true,
        color: branco,
      });
      y -= sectionHeaderHeight;

      // Cabeçalho da tabela de equipamentos - ajustado para largura total
      const tableWidth = contentWidth;
      const eqCols = [
        { width: tableWidth * 0.26, label: "Tipo de Equipamento" },
        { width: tableWidth * 0.15, label: "Marca" },
        { width: tableWidth * 0.19, label: "Modelo" },
        { width: tableWidth * 0.22, label: "Service Tag" },
        { width: tableWidth * 0.18, label: "Patrimônio" },
      ];
      let xPos = margin;

      eqCols.forEach((col) => {
        drawTableCell(xPos, y - rowHeight, col.width, rowHeight, col.label, {
          bold: true,
          bgColor: amarelo,
          align: "center",
        });
        xPos += col.width;
      });
      y -= rowHeight;

      // Dados dos equipamentos (múltiplos ativos)
      const maxAtivos = Math.min(ativos?.length || 0, 5);
      for (let i = 0; i < maxAtivos; i++) {
        const ativo = ativos[i];
        xPos = margin;
        drawTableCell(xPos, y - rowHeight, eqCols[0].width, rowHeight, (ativo.tipo as string) || "");
        xPos += eqCols[0].width;
        drawTableCell(xPos, y - rowHeight, eqCols[1].width, rowHeight, (ativo.marca as string) || "");
        xPos += eqCols[1].width;
        drawTableCell(xPos, y - rowHeight, eqCols[2].width, rowHeight, (ativo.modelo as string) || "");
        xPos += eqCols[2].width;
        drawTableCell(xPos, y - rowHeight, eqCols[3].width, rowHeight, (ativo.numero_serie as string) || "");
        xPos += eqCols[3].width;
        drawTableCell(xPos, y - rowHeight, eqCols[4].width, rowHeight, (ativo.patrimonio as string) || "");
        y -= rowHeight;
      }

      // Se não há ativos, adicionar linha vazia
      if (!ativos || ativos.length === 0) {
        xPos = margin;
        eqCols.forEach((col) => {
          drawTableCell(xPos, y - rowHeight, col.width, rowHeight, "");
          xPos += col.width;
        });
        y -= rowHeight;
      }

      // Acessórios
      y -= 10;
      const todosAcessoriosAuto = (ativos || [])
        .map((a) => (a.acessorios as string) || "")
        .filter((a) => a.trim())
        .join(", ");
      const temAcessoriosAuto = todosAcessoriosAuto.trim() !== "";
      const temAcessorios = infoValues.acessoriosTem ?? temAcessoriosAuto;
      const todosAcessorios = infoValues.acessoriosQuais || todosAcessoriosAuto;

      drawText("Acessórios:", margin, y, 10, { bold: true });
      drawText("(  " + (temAcessorios ? "X" : "  ") + "  ) Sim", margin + 75, y, 10);
      drawText("(  " + (temAcessorios ? "  " : "X") + "  ) Não", margin + 140, y, 10);
      y -= 15;

      if (temAcessorios && todosAcessorios) {
        drawText("Quais: " + todosAcessorios, margin, y, 9);
        y -= 15;
      }

      // Observação
      if (infoValues.observacoesTexto) {
        drawText("Observações: " + infoValues.observacoesTexto, margin, y, 9);
        y -= 15;
      }

      y -= 8;

      // ==================== SEÇÃO: TERMO DE RESPONSABILIDADE ====================
      drawFilledRect(margin, y - sectionHeaderHeight, contentWidth, sectionHeaderHeight, preto);
      drawText("TERMO DE RESPONSABILIDADE", margin + 10, y - 15, 11, {
        bold: true,
        color: branco,
      });
      y -= sectionHeaderHeight + 8;

      const termoTexto = `Pelo presente Termo de Uso de Dispositivo, o colaborador acima qualificado declara que recebeu o(s) equipamento(s) e acessório(s) acima especificado(s), assumindo o compromisso de adotar os seguintes procedimentos na utilização desses, sendo que o descumprimento pode ensejar em medidas disciplinares:`;

      // Quebrar texto em linhas
      const maxTextWidth = contentWidth - 10;
      const words = termoTexto.split(" ");
      let line = "";
      const fontSize = 8;
      const lineHeight = 11;

      for (const word of words) {
        const testLine = line + word + " ";
        const textWidth = font.widthOfTextAtSize(testLine, fontSize);
        if (textWidth > maxTextWidth && line !== "") {
          drawText(line.trim(), margin, y, fontSize);
          y -= lineHeight;
          line = word + " ";
        } else {
          line = testLine;
        }
      }
      if (line.trim()) {
        drawText(line.trim(), margin, y, fontSize);
        y -= lineHeight + 3;
      }

      // Cláusulas do termo
      const clausulas = [
        `Ficará o USUÁRIO responsável pelo uso e conservação do equipamento, mantendo-o em perfeito estado de uso e conservação enquanto permanecer sob sua posse;`,
        `O equipamento deverá ser utilizado, ÚNICA e EXCLUSIVAMENTE, a serviço da empresa tendo em vista a atividade a ser exercida pelo USUÁRIO;`,
        `O USUÁRIO tem somente a DETENÇÃO, tendo em vista o uso exclusivo para prestação de serviços profissionais e NÃO a PROPRIEDADE do equipamento, sendo terminantemente proibido o empréstimo, aluguel ou cessão deste a terceiros;`,
        `Não será permitida cópia, reprodução ou divulgação de nenhum documento referente a empresa a terceiros, sem expressa e prévia autorização;`,
        `O USUÁRIO não poderá instalar nenhum software no equipamento, sem prévio conhecimento e autorização formal do departamento de Tecnologia da Informação;`,
        `Fica expressamente proibida a utilização do dispositivo para atividade particular;`,
        `O uso do equipamento em áreas públicas ou transportes coletivos deve ser evitado;`,
        `Caso o equipamento apresente defeito de software ou hardware é necessário comunicar o departamento de TI. É proibido o envio do equipamento para manutenção sem conhecimento do departamento de TI;`,
        `A ${empresaNome} não se responsabiliza por arquivos e/ou informações pessoais que estejam armazenados no dispositivo;`,
        `Em caso de roubo, furto ou perda, ficará sob responsabilidade do usuário a apresentação do boletim de ocorrência em até 24h;`,
        `Sempre utilizar embalagens apropriadas para transporte dos equipamentos;`,
        `O USUÁRIO fica ciente que os equipamentos concedidos podem ser monitorados a qualquer momento;`,
        `Em caso de danos por utilização inadequada, o USUÁRIO deverá arcar com os custos do reparo e/ou reposição;`,
        `Em caso de encerramento das atividades, os dispositivos devem ser imediatamente devolvidos.`,
      ];

      const clausulaFontSize = 7;
      const clausulaLineHeight = 9;

      for (let i = 0; i < clausulas.length; i++) {
        if (y < 100) break; // Reservar espaço para assinaturas

        const clausulaTexto = `${i + 1}. ${clausulas[i]}`;
        const clausulaWords = clausulaTexto.split(" ");
        let clausulaLine = "";

        for (const word of clausulaWords) {
          const testLine = clausulaLine + word + " ";
          const textWidth = font.widthOfTextAtSize(testLine, clausulaFontSize);
          if (textWidth > maxTextWidth - 10 && clausulaLine !== "") {
            drawText(clausulaLine.trim(), margin + 5, y, clausulaFontSize);
            y -= clausulaLineHeight;
            clausulaLine = word + " ";
          } else {
            clausulaLine = testLine;
          }
        }
        if (clausulaLine.trim()) {
          drawText(clausulaLine.trim(), margin + 5, y, clausulaFontSize);
          y -= clausulaLineHeight + 2;
        }
      }

      // ==================== ASSINATURAS ====================
      y = Math.min(y - 15, 95);

      // Data de entrega
      const dataEntregaText =
        infoValues.dataEntrega && infoValues.dataEntrega.trim()
          ? `Data de entrega: ${infoValues.dataEntrega}`
          : "Data de entrega: _____/_____/__________";
      drawText(dataEntregaText, margin, y, 10);
      y -= 40;

      // Linhas de assinatura
      const sigWidth = 200;
      const sigY = y;

      // Assinatura do colaborador
      page.drawLine({
        start: { x: margin, y: sigY },
        end: { x: margin + sigWidth, y: sigY },
        thickness: 0.5,
        color: preto,
      });
      const colabLabel = "Assinatura do Colaborador";
      const colabLabelWidth = font.widthOfTextAtSize(colabLabel, 9);
      drawText(colabLabel, margin + (sigWidth - colabLabelWidth) / 2, sigY - 15, 9);

      // Assinatura do TI
      page.drawLine({
        start: { x: width - margin - sigWidth, y: sigY },
        end: { x: width - margin, y: sigY },
        thickness: 0.5,
        color: preto,
      });
      const tiLabel = "Responsável TI";
      const tiLabelWidth = font.widthOfTextAtSize(tiLabel, 9);
      drawText(tiLabel, width - margin - sigWidth + (sigWidth - tiLabelWidth) / 2, sigY - 15, 9);

      // Rodapé
      const footerY = 20;
      const footerText = `Documento gerado em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`;
      drawText(footerText, margin, footerY, 7, { color: cinzaMedio });

      // Salvar PDF
      const pdfBytes = await pdfDoc.save();
      const fileName = `termo_${termoId}_${Date.now()}.pdf`;
      const filePath = path.join(paths.templates, fileName);

      fs.writeFileSync(filePath, pdfBytes);

      // Atualizar termo com caminho do arquivo
      run("UPDATE termos SET arquivo_gerado = ?, updated_at = ? WHERE id = ?", [
        filePath,
        new Date().toISOString(),
        termoId,
      ]);

      return filePath;
    }
  );

  ipcMain.handle(
    "termos:gerarDOCX",
    async (_event: Electron.IpcMainInvokeEvent, termoId: string) => {
      const termo = get<Record<string, unknown>>(
        `
      SELECT
        t.*,
        c.nome as colaborador_nome,
        c.cpf as colaborador_cpf,
        c.cargo as colaborador_cargo,
        c.email as colaborador_email,
        c.matricula as colaborador_matricula,
        f.descricao as filial,
        cc.descricao as centro_custo,
        g.nome as gestor_nome
      FROM termos t
      LEFT JOIN colaboradores c ON t.colaborador_id = c.id
      LEFT JOIN filiais f ON c.filial_id = f.id
      LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
      LEFT JOIN colaboradores g ON c.gestor_id = g.id
      WHERE t.id = ?
    `,
        [termoId]
      );
      if (!termo) throw new Error("Termo não encontrado");
      let ativos = query<Record<string, unknown>>(
        `
        SELECT a.*
        FROM termos_ativos ta
        JOIN ativos a ON ta.ativo_id = a.id
        WHERE ta.termo_id = ?
      `,
        [termoId]
      );
      if (!ativos || ativos.length === 0) {
        const ativoAntigo = get<Record<string, unknown>>(
          `SELECT a.* FROM ativos a JOIN termos t ON t.ativo_id = a.id WHERE t.id = ?`,
          [termoId]
        );
        if (ativoAntigo) {
          ativos = [ativoAntigo];
        }
      }
      const templateCandidates = [
        path.join(process.cwd(), "Roberto Aparecido Venancio - Copia.docx"),
        path.join(app.getAppPath(), "Roberto Aparecido Venancio - Copia.docx"),
      ];
      const templatePath = templateCandidates.find((p) => fs.existsSync(p));
      if (!templatePath) throw new Error("Template DOCX não encontrado");
      const baseName = path.basename(templatePath);
      const oldName = baseName
        .replace(/\.docx$/i, "")
        .replace(/ - Copia$/i, "");
      const tmpDir = path.join(
        paths.templates,
        `tmp_docx_${termoId}_${Date.now()}`
      );
      if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
      await extract(templatePath, { dir: tmpDir });
      const docXmlPath = path.join(tmpDir, "word", "document.xml");
      if (!fs.existsSync(docXmlPath))
        throw new Error("Arquivo document.xml não encontrado no template");
      let xml = fs.readFileSync(docXmlPath, "utf-8");
      const novoNome = (termo.colaborador_nome as string) || "";
      if (oldName && novoNome) {
        const patterns = [
          oldName,
          oldName.toUpperCase(),
          oldName.toLowerCase(),
        ];
        for (const p of patterns) {
          xml = xml.split(p).join(novoNome);
        }
      }
      xml = xml.split("Nº de Série").join("Service Tag");
      const primeiroAtivo = ativos && ativos.length > 0 ? ativos[0] : null;
      if (primeiroAtivo) {
        const serie = (primeiroAtivo.numero_serie as string) || "";
        const patrimonio = (primeiroAtivo.patrimonio as string) || "";
        if (serie) {
          xml = xml.replace(/([A-Z0-9]{7,20})/g, (m: string) =>
            m.length >= 7 ? serie : m
          );
        }
        if (patrimonio) {
          xml = xml.replace(
            /Patrim[oô]nio[: ]+[A-Z0-9\-\.]+/gi,
            `Patrimônio: ${patrimonio}`
          );
        }
      }
      const cpf = (termo.colaborador_cpf as string) || "";
      if (cpf) {
        const digits = cpf.replace(/\D/g, "");
        const formatted =
          digits.length === 11
            ? `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(
                6,
                9
              )}-${digits.slice(9)}`
            : cpf;
        xml = xml.replace(/CPF[: ]+[0-9\.\-]+/gi, `CPF: ${formatted}`);
      }
      const cargo = (termo.colaborador_cargo as string) || "";
      if (cargo) {
        xml = xml.replace(
          /Cargo[: ]+[A-Za-zÀ-ÿ0-9 \-_/]+/gi,
          `Cargo: ${cargo}`
        );
      }
      const matricula = (termo.colaborador_matricula as string) || "";
      if (matricula) {
        xml = xml.replace(
          /Matr[ií]cula[: ]+[A-Za-z0-9\-_/]+/gi,
          `Matrícula: ${matricula}`
        );
      }
      fs.writeFileSync(docXmlPath, xml, "utf-8");
      const outputFile = path.join(
        paths.templates,
        `termo_${termoId}_${Date.now()}.docx`
      );
      const output = fs.createWriteStream(outputFile);
      const archive = archiver("zip", { zlib: { level: 9 } });
      await new Promise<void>((resolve, reject) => {
        output.on("close", () => resolve());
        archive.on("error", (err) => reject(err));
        archive.pipe(output);
        archive.directory(tmpDir, false);
        archive.finalize();
      });
      run("UPDATE termos SET arquivo_gerado = ?, updated_at = ? WHERE id = ?", [
        outputFile,
        new Date().toISOString(),
        termoId,
      ]);
      return outputFile;
    }
  );

  ipcMain.handle(
    "termos:anexarAssinado",
    (
      _event: Electron.IpcMainInvokeEvent,
      termoId: string,
      filePath: string
    ) => {
      const now = new Date().toISOString();

      // Copiar arquivo para pasta de anexos
      const ext = path.extname(filePath);
      const novoNome = `termo_assinado_${termoId}_${Date.now()}${ext}`;
      const destino = path.join(paths.attachments, "termos", novoNome);

      // Criar diretório se não existir
      const dir = path.dirname(destino);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.copyFileSync(filePath, destino);

      // Atualizar termo
      run(
        `
      UPDATE termos SET
        arquivo_assinado = ?,
        status = 'assinado',
        data_assinatura = ?,
        updated_at = ?
      WHERE id = ?
    `,
        [destino, now, now, termoId]
      );

      // Atualizar ativo
      const termo = get<{ ativo_id: string }>(
        "SELECT ativo_id FROM termos WHERE id = ?",
        [termoId]
      );
      if (termo) {
        run(
          "UPDATE ativos SET termo_assinado = 1, updated_at = ? WHERE id = ?",
          [now, termo.ativo_id]
        );
      }
    }
  );

  // ==================== TEMPLATES ====================
  ipcMain.handle("templates:getAll", () => {
    return query("SELECT * FROM templates_termo WHERE ativo = 1 ORDER BY nome");
  });

  ipcMain.handle(
    "templates:getById",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      return get("SELECT * FROM templates_termo WHERE id = ?", [id]);
    }
  );

  ipcMain.handle(
    "templates:create",
    (_event: Electron.IpcMainInvokeEvent, data: Record<string, unknown>) => {
      const id = uuidv4();
      const now = new Date().toISOString();

      run(
        `
      INSERT INTO templates_termo (id, nome, tipo, conteudo, ativo, created_at, updated_at)
      VALUES (?, ?, ?, ?, 1, ?, ?)
    `,
        [id, data.nome, data.tipo, data.conteudo, now, now]
      );

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "templates:update",
    (
      _event: Electron.IpcMainInvokeEvent,
      id: string,
      data: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      run(
        `
      UPDATE templates_termo SET nome = ?, tipo = ?, conteudo = ?, updated_at = ? WHERE id = ?
    `,
        [data.nome, data.tipo, data.conteudo, now, id]
      );

      return { id, ...data };
    }
  );

  ipcMain.handle(
    "templates:delete",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      run("UPDATE templates_termo SET ativo = 0, updated_at = ? WHERE id = ?", [
        new Date().toISOString(),
        id,
      ]);
    }
  );

  // ==================== IMPORTAÇÃO ====================

  // Função para detectar encoding e ler arquivo
  function lerArquivoCSV(filePath: string): string {
    // Tenta primeiro UTF-8
    try {
      const contentUtf8 = fs.readFileSync(filePath, { encoding: "utf-8" });
      // Se tiver BOM, remove
      if (contentUtf8.charCodeAt(0) === 0xfeff) {
        return contentUtf8.slice(1);
      }
      // Verifica se parece válido (sem caracteres estranhos)
      if (!contentUtf8.includes("�")) {
        return contentUtf8;
      }
    } catch {}

    // Fallback para latin1
    return fs.readFileSync(filePath, { encoding: "latin1" });
  }

  // Função para detectar delimitador
  function detectarDelimitador(content: string): string {
    const primeiraLinha = content.split("\n")[0] || "";
    const contaPontoVirgula = (primeiraLinha.match(/;/g) || []).length;
    const contaVirgula = (primeiraLinha.match(/,/g) || []).length;
    const contaTab = (primeiraLinha.match(/\t/g) || []).length;

    if (contaPontoVirgula >= contaVirgula && contaPontoVirgula >= contaTab) {
      return ";";
    } else if (contaTab >= contaVirgula) {
      return "\t";
    }
    return ",";
  }

  ipcMain.handle(
    "importacao:previewCSV",
    async (_event: Electron.IpcMainInvokeEvent, filePath: string) => {
      try {
        const content = lerArquivoCSV(filePath);
        const delimitador = detectarDelimitador(content);

        const PapaMod = await import("papaparse");
        const parseFn =
          (PapaMod as any).parse ?? (PapaMod as any).default?.parse;
        if (!parseFn) throw new Error("Parser CSV indisponível");

        const result = parseFn(content, {
          delimiter: delimitador,
          header: true,
          skipEmptyLines: true,
          preview: 50, // Mostrar apenas as primeiras 50 linhas
        });

        return {
          headers: result.meta.fields,
          data: result.data,
          totalRows: result.data.length,
          errors: result.errors,
          delimiter: delimitador,
        };
      } catch (error) {
        console.error("Erro ao ler CSV:", error);
        throw new Error(
          `Erro ao ler arquivo: ${
            error instanceof Error ? error.message : "Erro desconhecido"
          }`
        );
      }
    }
  );

  ipcMain.handle(
    "importacao:importarCSV",
    async (
      _event: Electron.IpcMainInvokeEvent,
      filePath: string,
      _options?: Record<string, unknown>
    ) => {
      const content = lerArquivoCSV(filePath);
      const delimitador = detectarDelimitador(content);
      const now = new Date().toISOString();
      const importacaoId = uuidv4(); // ID único para esta importação

      const PapaMod = await import("papaparse");
      const parseFn = (PapaMod as any).parse ?? (PapaMod as any).default?.parse;
      if (!parseFn) throw new Error("Parser CSV indisponível");

      const result = parseFn(content, {
        delimiter: delimitador,
        header: true,
        skipEmptyLines: true,
        transformHeader: (header: string) => header.trim().toUpperCase(),
      });

      const log = {
        id: importacaoId,
        arquivo: path.basename(filePath),
        totalLinhas: result.data.length,
        importados: 0,
        atualizados: 0,
        erros: 0,
        pendentes: 0,
        duplicidades: 0,
        detalhes: [] as string[],
      };

      const duplicidadesInfo: string[] = [];
      const pendenciasInfo: string[] = [];

      for (let i = 0; i < result.data.length; i++) {
        const row = result.data[i] as Record<string, string>;

        try {
          // Normalizar dados
          const normalizar = (val: string | undefined): string | null => {
            if (!val || val.trim() === "" || val.trim() === "-") return null;
            return val.trim();
          };

          const normalizarSN = (val: string | undefined): boolean => {
            if (!val) return false;
            const upper = val.trim().toUpperCase();
            return (
              upper === "SIM" ||
              upper === "S" ||
              upper === "1" ||
              upper === "TRUE"
            );
          };

          const nome = normalizar(row["NOME"]);
          const cpf = normalizar(row["CPF"]);
          const cargo = normalizar(row["CARGO"]);
          const matricula =
            normalizar(row["MATRÍCULA"]) || normalizar(row["MATRICULA"]);
          const filialCodigo = normalizar(row["FILIAL"]);
          const filialDesc =
            normalizar(row["DESCRICAO FILIAL"]) ||
            normalizar(row["DESCRIÇÃO FILIAL"]);
          const ccCodigo = normalizar(row["CC"]);
          const ccDesc =
            normalizar(row["DESCRICAO CC"]) || normalizar(row["DESCRIÇÃO CC"]);
          const tipo = normalizar(row["TIPO"]);
          const marca = normalizar(row["MARCA"]);
          const modelo = normalizar(row["MODELO"]);
          const serial =
            normalizar(row["NÚMERO DE SÉRIE"]) ||
            normalizar(row["NUMERO DE SERIE"]);
          const patrimonio =
            normalizar(row["PATRIMONIO"]) || normalizar(row["PATRIMÔNIO"]);
          const acessorios =
            normalizar(row["ACESSÓRIOS"]) || normalizar(row["ACESSORIOS"]);
          const ano = row["ANO"] ? parseInt(row["ANO"]) : null;
          const termoAssinado = normalizarSN(row["TERMO ASSINADO"]);

          // ========== NOVA LÓGICA: Verificar duplicidades e pendências ==========

          // Verificar se há duplicidade (serial ou patrimônio já existe)
          let possivelDuplicidade = 0;
          let duplicidadeRef: string | null = null;

          if (serial) {
            const existeSerial = get<{ id: string; patrimonio: string }>(
              "SELECT id, patrimonio FROM ativos WHERE numero_serie = ?",
              [serial]
            );
            if (existeSerial) {
              possivelDuplicidade = 1;
              duplicidadeRef = existeSerial.id;
              duplicidadesInfo.push(
                `Linha ${i + 2}: Serial ${serial} já existe (ID: ${
                  existeSerial.id
                })`
              );
              log.duplicidades++;
            }
          }

          if (!possivelDuplicidade && patrimonio) {
            const existePat = get<{ id: string; numero_serie: string }>(
              "SELECT id, numero_serie FROM ativos WHERE patrimonio = ?",
              [patrimonio]
            );
            if (existePat) {
              possivelDuplicidade = 1;
              duplicidadeRef = existePat.id;
              duplicidadesInfo.push(
                `Linha ${i + 2}: Patrimônio ${patrimonio} já existe (ID: ${
                  existePat.id
                })`
              );
              log.duplicidades++;
            }
          }

          // Verificar dados incompletos/pendentes
          let pendente = 0;
          const motivosPendencia: string[] = [];

          // Verificar se tem tipo de ativo
          if (!tipo) {
            pendente = 1;
            motivosPendencia.push("Tipo não informado");
          }

          // Verificar se tem pelo menos serial ou patrimônio
          if (!serial && !patrimonio) {
            pendente = 1;
            motivosPendencia.push("Sem serial e sem patrimônio");
          }

          // Verificar se tem nome de colaborador mas falta CPF (dados incompletos do colaborador)
          if (nome && !cpf) {
            pendente = 1;
            motivosPendencia.push("Colaborador sem CPF");
          }

          // Se tiver colaborador atribuído mas não conseguir identificar
          if (!nome && (row["NOME"] || row["COLABORADOR"])) {
            pendente = 1;
            motivosPendencia.push("Nome de colaborador inválido");
          }

          if (pendente) {
            log.pendentes++;
            pendenciasInfo.push(
              `Linha ${i + 2}: ${motivosPendencia.join(", ")}`
            );
          }

          // Criar/buscar filial por código, descrição ou palavras-chave
          let filialId: string | null = null;

          // Função auxiliar para buscar filial por palavras-chave
          const buscarFilialPorPalavrasChave = (texto: string): { id: string } | null => {
            // Normalizar texto: remover acentos, minúsculas, remover prefixos comuns
            let textoNorm = texto.toLowerCase()
              .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
              .replace(/tracbel\s*(agro)?\s*/gi, "") // Remover "Tracbel Agro"
              .replace(/sao jose do rio preto/gi, "rio preto") // Normalizar Rio Preto
              .replace(/são josé do rio preto/gi, "rio preto")
              .trim();

            const todasFiliais = query<{ id: string; palavras_chave: string; descricao: string }>(
              "SELECT id, palavras_chave, descricao FROM filiais WHERE palavras_chave IS NOT NULL"
            );

            for (const f of todasFiliais) {
              if (f.palavras_chave) {
                const palavras = f.palavras_chave.toLowerCase().split(",");
                for (const palavra of palavras) {
                  const palavraNorm = palavra.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                  // Verificar se o texto contém a palavra-chave ou vice-versa
                  if (textoNorm.includes(palavraNorm) || palavraNorm.includes(textoNorm)) {
                    return { id: f.id };
                  }
                }
              }
              // Também verificar pela descrição normalizada
              const descNorm = f.descricao.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
              if (textoNorm.includes(descNorm) || descNorm.includes(textoNorm)) {
                return { id: f.id };
              }
            }
            return null;
          };

          // Tentar encontrar filial usando código ou descrição
          const textoFilial = filialCodigo || filialDesc;

          if (textoFilial) {
            // Primeiro tentar por código exato
            let filialExistente = get<{ id: string }>(
              "SELECT id FROM filiais WHERE codigo = ?",
              [textoFilial]
            );

            // Se não encontrou por código, buscar por palavras-chave/descrição
            if (!filialExistente) {
              filialExistente = buscarFilialPorPalavrasChave(textoFilial);
            }

            if (filialExistente) {
              filialId = filialExistente.id;
            } else {
              // Só criar nova filial se não encontrou por nenhum método
              filialId = uuidv4();
              const codigoFilial = filialCodigo || `AUTO-${Date.now()}`;
              const descFilial = filialDesc || filialCodigo || "Nova Filial";
              run(
                "INSERT INTO filiais (id, codigo, descricao, palavras_chave, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                [filialId, codigoFilial, descFilial, descFilial.toLowerCase(), now, now]
              );
            }
          }

          // Criar/buscar centro de custo
          let ccId: string | null = null;
          if (ccCodigo) {
            const ccExistente = get<{ id: string }>(
              "SELECT id FROM centros_custo WHERE codigo = ?",
              [ccCodigo]
            );
            if (ccExistente) {
              ccId = ccExistente.id;
            } else {
              ccId = uuidv4();
              run(
                "INSERT INTO centros_custo (id, codigo, descricao, filial_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                [ccId, ccCodigo, ccDesc || ccCodigo, filialId, now, now]
              );
            }
          }

          // Criar/buscar colaborador (somente se tiver nome E CPF)
          let colaboradorId: string | null = null;
          if (nome && cpf) {
            const colabExistente = get<{ id: string }>(
              "SELECT id FROM colaboradores WHERE cpf = ?",
              [cpf]
            );
            if (colabExistente) {
              colaboradorId = colabExistente.id;
              // Atualizar dados do colaborador
              run(
                "UPDATE colaboradores SET nome = ?, cargo = ?, matricula = COALESCE(?, matricula), filial_id = ?, centro_custo_id = ?, updated_at = ? WHERE id = ?",
                [nome, cargo, matricula, filialId, ccId, now, colaboradorId]
              );
            } else {
              colaboradorId = uuidv4();
              run(
                `
              INSERT INTO colaboradores (id, nome, cpf, matricula, cargo, filial_id, centro_custo_id, ativo, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            `,
                [
                  colaboradorId,
                  nome,
                  cpf,
                  matricula,
                  cargo,
                  filialId,
                  ccId,
                  now,
                  now,
                ]
              );
            }
          }

          // ========== SEMPRE CRIAR O ATIVO (não bloquear por duplicidade) ==========
          // Se for possível duplicidade, importar mesmo assim mas marcar

          const ativoId = uuidv4();

          // Determinar status
          let status: string;
          if (pendente) {
            status = "pendente_revisao";
          } else if (colaboradorId) {
            status = "em_uso";
          } else {
            status = "em_estoque";
          }

          run(
            `
            INSERT INTO ativos (
              id, tipo, marca, modelo, numero_serie, patrimonio, ano, acessorios,
              status, colaborador_id, filial_id, centro_custo_id, termo_assinado,
              pendente_revisao, motivo_pendencia,
              possivel_duplicidade, duplicidade_ref,
              importacao_id,
              created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
            [
              ativoId,
              tipo || "NÃO INFORMADO",
              marca,
              modelo,
              serial,
              patrimonio,
              ano,
              acessorios,
              status,
              colaboradorId,
              filialId,
              ccId,
              termoAssinado ? 1 : 0,
              pendente,
              pendente ? motivosPendencia.join("; ") : null,
              possivelDuplicidade,
              duplicidadeRef,
              importacaoId,
              now,
              now,
            ]
          );

          // Criar movimentação de entrada se houver colaborador
          if (colaboradorId) {
            const movId = uuidv4();
            run(
              `
              INSERT INTO movimentacoes (
                id, ativo_id, tipo, colaborador_destino_id, responsavel,
                data_movimentacao, observacoes, created_at
              ) VALUES (?, ?, 'entrega', ?, 'Importação CSV', ?, 'Importado do CSV', ?)
            `,
              [movId, ativoId, colaboradorId, now, now]
            );
          }

          log.importados++;
        } catch (error) {
          log.erros++;
          log.detalhes.push(`Linha ${i + 2}: ${(error as Error).message}`);
        }
      }

      // Salvar log
      run(
        `
      INSERT INTO log_importacao (id, data_importacao, arquivo, total_linhas, importados, atualizados, erros, detalhes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
          log.id,
          now,
          log.arquivo,
          log.totalLinhas,
          log.importados,
          log.atualizados,
          log.erros,
          JSON.stringify({
            erros: log.detalhes,
            duplicidades: duplicidadesInfo,
            pendencias: pendenciasInfo,
          }),
          now,
        ]
      );

      saveDatabase();

      return {
        ...log,
        duplicidadesInfo,
        pendenciasInfo,
        mensagem: `Importação concluída: ${log.importados} registros importados. ${log.duplicidades} possíveis duplicidades. ${log.pendentes} pendentes de revisão.`,
      };
    }
  );

  // ==================== EMPRÉSTIMOS ====================
  ipcMain.handle("emprestimos:getAll", () => {
    return query(`
      SELECT
        e.*,
        a.tipo as ativo_tipo,
        a.marca as ativo_marca,
        a.modelo as ativo_modelo,
        a.numero_serie as ativo_serial,
        a.patrimonio as ativo_patrimonio,
        c.nome as colaborador_nome
      FROM emprestimos e
      LEFT JOIN ativos a ON e.ativo_id = a.id
      LEFT JOIN colaboradores c ON e.colaborador_id = c.id
      ORDER BY e.created_at DESC
    `);
  });

  ipcMain.handle(
    "emprestimos:getById",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      return get(
        `
        SELECT
          e.*,
          a.tipo as ativo_tipo,
          a.marca as ativo_marca,
          a.modelo as ativo_modelo,
          a.numero_serie as ativo_serial,
          a.patrimonio as ativo_patrimonio,
          c.nome as colaborador_nome
        FROM emprestimos e
        LEFT JOIN ativos a ON e.ativo_id = a.id
        LEFT JOIN colaboradores c ON e.colaborador_id = c.id
        WHERE e.id = ?
      `,
        [id]
      );
    }
  );

  ipcMain.handle(
    "emprestimos:getByAtivo",
    (_event: Electron.IpcMainInvokeEvent, ativoId: string) => {
      return query(
        `
        SELECT
          e.*,
          a.tipo as ativo_tipo,
          a.marca as ativo_marca,
          a.modelo as ativo_modelo,
          a.numero_serie as ativo_serial,
          a.patrimonio as ativo_patrimonio,
          c.nome as colaborador_nome
        FROM emprestimos e
        LEFT JOIN ativos a ON e.ativo_id = a.id
        LEFT JOIN colaboradores c ON e.colaborador_id = c.id
        WHERE e.ativo_id = ?
        ORDER BY e.created_at DESC
      `,
        [ativoId]
      );
    }
  );

  ipcMain.handle(
    "emprestimos:create",
    (_event: Electron.IpcMainInvokeEvent, data: Record<string, unknown>) => {
      const id = uuidv4();
      const now = new Date().toISOString();

      run(
        `
        INSERT INTO emprestimos (
          id, ativo_id, colaborador_id, destinatario_nome, destinatario_documento,
          destinatario_empresa, destinatario_telefone, motivo, observacoes,
          data_emprestimo, data_previsao_devolucao, status, responsavel_emprestimo,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ativo', ?, ?, ?)
      `,
        [
          id,
          data.ativo_id,
          data.colaborador_id || null,
          data.destinatario_nome,
          data.destinatario_documento || null,
          data.destinatario_empresa || null,
          data.destinatario_telefone || null,
          data.motivo || null,
          data.observacoes || null,
          data.data_emprestimo,
          data.data_previsao_devolucao || null,
          data.responsavel_emprestimo,
          now,
          now,
        ]
      );

      // Atualizar status do ativo para "emprestado" (usando status personalizado em observações)
      run(
        `UPDATE ativos SET status = 'em_uso', observacoes = COALESCE(observacoes || ' | ', '') || 'EMPRESTADO para: ' || ?, updated_at = ? WHERE id = ?`,
        [data.destinatario_nome, now, data.ativo_id]
      );

      saveDatabase();
      return { id, ...data };
    }
  );

  ipcMain.handle(
    "emprestimos:update",
    (
      _event: Electron.IpcMainInvokeEvent,
      id: string,
      data: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      const fields = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => `${k} = ?`)
        .join(", ");

      const values = Object.keys(data)
        .filter((k) => k !== "id")
        .map((k) => data[k]);

      run(
        `UPDATE emprestimos SET ${fields}, updated_at = ? WHERE id = ?`,
        [...values, now, id]
      );

      saveDatabase();
      return { id, ...data };
    }
  );

  ipcMain.handle(
    "emprestimos:devolver",
    (
      _event: Electron.IpcMainInvokeEvent,
      id: string,
      data: { responsavel_devolucao: string; observacoes?: string }
    ) => {
      const now = new Date().toISOString();

      // Buscar empréstimo para pegar o ativo_id
      const emprestimo = get<{ ativo_id: string }>(
        "SELECT ativo_id FROM emprestimos WHERE id = ?",
        [id]
      );

      if (!emprestimo) {
        throw new Error("Empréstimo não encontrado");
      }

      // Atualizar empréstimo
      run(
        `UPDATE emprestimos SET
          status = 'devolvido',
          data_devolucao = ?,
          responsavel_devolucao = ?,
          observacoes = CASE WHEN observacoes IS NULL THEN ? ELSE observacoes || ' | ' || ? END,
          updated_at = ?
        WHERE id = ?`,
        [
          now,
          data.responsavel_devolucao,
          data.observacoes || null,
          data.observacoes || "",
          now,
          id,
        ]
      );

      // Atualizar status do ativo para estoque
      run(
        `UPDATE ativos SET status = 'em_estoque', updated_at = ? WHERE id = ?`,
        [now, emprestimo.ativo_id]
      );

      saveDatabase();
      return { success: true };
    }
  );

  ipcMain.handle(
    "emprestimos:delete",
    (_event: Electron.IpcMainInvokeEvent, id: string) => {
      run("DELETE FROM emprestimos WHERE id = ?", [id]);
      saveDatabase();
    }
  );

  ipcMain.handle("emprestimos:getStats", () => {
    const stats = get<{ total: number; ativos: number; devolvidos: number; atrasados: number }>(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'ativo' THEN 1 ELSE 0 END) as ativos,
        SUM(CASE WHEN status = 'devolvido' THEN 1 ELSE 0 END) as devolvidos,
        SUM(CASE WHEN status = 'ativo' AND data_previsao_devolucao < date('now') THEN 1 ELSE 0 END) as atrasados
      FROM emprestimos
    `);
    return stats;
  });

  // ==================== EXPORTAÇÃO ====================
  ipcMain.handle(
    "exportacao:exportarExcel",
    async (
      _event: Electron.IpcMainInvokeEvent,
      tipo: string,
      _filtros?: Record<string, unknown>
    ) => {
      let dados: unknown[];
      let nomeArquivo: string;

      switch (tipo) {
        case "ativos":
          dados = query(`
          SELECT
            a.tipo as Tipo,
            a.marca as Marca,
            a.modelo as Modelo,
            a.numero_serie as "Número de Série",
            a.patrimonio as Patrimônio,
            a.ano as Ano,
            a.acessorios as Acessórios,
            a.status as Status,
            c.nome as Colaborador,
            c.cpf as CPF,
            f.descricao as Filial,
            cc.descricao as "Centro de Custo",
            CASE WHEN a.termo_assinado = 1 THEN 'Sim' ELSE 'Não' END as "Termo Assinado"
          FROM ativos a
          LEFT JOIN colaboradores c ON a.colaborador_id = c.id
          LEFT JOIN filiais f ON a.filial_id = f.id
          LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
          ORDER BY a.tipo, a.marca, a.modelo
        `);
          nomeArquivo = `ativos_${format(
            new Date(),
            "yyyy-MM-dd_HHmmss"
          )}.xlsx`;
          break;

        case "colaboradores":
          dados = query(`
          SELECT
            c.nome as Nome,
            c.cpf as CPF,
            c.cargo as Cargo,
            c.email as Email,
            c.telefone as Telefone,
            f.descricao as Filial,
            cc.descricao as "Centro de Custo",
            CASE WHEN c.ativo = 1 THEN 'Ativo' ELSE 'Inativo' END as Status,
            (SELECT COUNT(*) FROM ativos WHERE colaborador_id = c.id) as "Qtd Ativos"
          FROM colaboradores c
          LEFT JOIN filiais f ON c.filial_id = f.id
          LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
          ORDER BY c.nome
        `);
          nomeArquivo = `colaboradores_${format(
            new Date(),
            "yyyy-MM-dd_HHmmss"
          )}.xlsx`;
          break;

        case "movimentacoes":
          dados = query(`
          SELECT
            m.data_movimentacao as "Data",
            m.tipo as "Tipo",
            a.patrimonio as "Patrimônio",
            a.tipo as "Tipo Ativo",
            a.marca as "Marca",
            a.modelo as "Modelo",
            co.nome as "Colaborador Origem",
            cd.nome as "Colaborador Destino",
            m.responsavel as "Responsável",
            m.observacoes as "Observações"
          FROM movimentacoes m
          LEFT JOIN ativos a ON m.ativo_id = a.id
          LEFT JOIN colaboradores co ON m.colaborador_origem_id = co.id
          LEFT JOIN colaboradores cd ON m.colaborador_destino_id = cd.id
          ORDER BY m.data_movimentacao DESC
        `);
          nomeArquivo = `movimentacoes_${format(
            new Date(),
            "yyyy-MM-dd_HHmmss"
          )}.xlsx`;
          break;

        default:
          throw new Error("Tipo de exportação inválido");
      }

      const ws = XLSX.utils.json_to_sheet(dados as object[]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Dados");

      const filePath = path.join(paths.backups, nomeArquivo);
      XLSX.writeFile(wb, filePath);

      return filePath;
    }
  );

  ipcMain.handle(
    "exportacao:exportarCSV",
    async (_event: Electron.IpcMainInvokeEvent, tipo: string) => {
      // Exportar Excel primeiro
      let dados: unknown[];

      switch (tipo) {
        case "ativos":
          dados = query(`
          SELECT
            a.tipo as Tipo,
            a.marca as Marca,
            a.modelo as Modelo,
            a.numero_serie as "Número de Série",
            a.patrimonio as Patrimônio,
            a.ano as Ano,
            a.acessorios as Acessórios,
            a.status as Status,
            c.nome as Colaborador,
            c.cpf as CPF,
            f.descricao as Filial,
            cc.descricao as "Centro de Custo",
            CASE WHEN a.termo_assinado = 1 THEN 'Sim' ELSE 'Não' END as "Termo Assinado"
          FROM ativos a
          LEFT JOIN colaboradores c ON a.colaborador_id = c.id
          LEFT JOIN filiais f ON a.filial_id = f.id
          LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
          ORDER BY a.tipo, a.marca, a.modelo
        `);
          break;

        case "colaboradores":
          dados = query(`
          SELECT
            c.nome as Nome,
            c.cpf as CPF,
            c.cargo as Cargo,
            c.email as Email,
            c.telefone as Telefone,
            f.descricao as Filial,
            cc.descricao as "Centro de Custo",
            CASE WHEN c.ativo = 1 THEN 'Ativo' ELSE 'Inativo' END as Status,
            (SELECT COUNT(*) FROM ativos WHERE colaborador_id = c.id) as "Qtd Ativos"
          FROM colaboradores c
          LEFT JOIN filiais f ON c.filial_id = f.id
          LEFT JOIN centros_custo cc ON c.centro_custo_id = cc.id
          ORDER BY c.nome
        `);
          break;

        case "movimentacoes":
          dados = query(`
          SELECT
            m.data_movimentacao as "Data",
            m.tipo as "Tipo",
            a.patrimonio as "Patrimônio",
            a.tipo as "Tipo Ativo",
            a.marca as "Marca",
            a.modelo as "Modelo",
            co.nome as "Colaborador Origem",
            cd.nome as "Colaborador Destino",
            m.responsavel as "Responsável",
            m.observacoes as "Observações"
          FROM movimentacoes m
          LEFT JOIN ativos a ON m.ativo_id = a.id
          LEFT JOIN colaboradores co ON m.colaborador_origem_id = co.id
          LEFT JOIN colaboradores cd ON m.colaborador_destino_id = cd.id
          ORDER BY m.data_movimentacao DESC
        `);
          break;

        default:
          throw new Error("Tipo de exportação inválido");
      }

      const nomeArquivo = `${tipo}_${format(
        new Date(),
        "yyyy-MM-dd_HHmmss"
      )}.csv`;
      const filePath = path.join(paths.backups, nomeArquivo);

      const ws = XLSX.utils.json_to_sheet(dados as object[]);
      const csv = XLSX.utils.sheet_to_csv(ws, { FS: ";" });

      fs.writeFileSync(filePath, csv, { encoding: "latin1" });

      return filePath;
    }
  );

  // ==================== BACKUP ====================
  ipcMain.handle("backup:criar", async () => {
    // Salvar banco antes do backup
    saveDatabase();

    const timestamp = format(new Date(), "yyyy-MM-dd_HHmmss");
    const backupName = `backup_${timestamp}.zip`;
    const backupPath = path.join(paths.backups, backupName);

    return new Promise<string>((resolve, reject) => {
      const output = fs.createWriteStream(backupPath);
      const archive = archiver("zip", { zlib: { level: 9 } });

      output.on("close", () => {
        resolve(backupPath);
      });

      archive.on("error", reject);

      archive.pipe(output);

      // Adicionar banco de dados
      archive.file(paths.database, { name: "gestao-ativos.db" });

      // Adicionar pasta de anexos
      if (fs.existsSync(paths.attachments)) {
        archive.directory(paths.attachments, "attachments");
      }

      // Adicionar pasta de templates gerados
      if (fs.existsSync(paths.templates)) {
        archive.directory(paths.templates, "templates");
      }

      archive.finalize();
    });
  });

  ipcMain.handle(
    "backup:restaurar",
    async (_event: Electron.IpcMainInvokeEvent, filePath: string) => {
      const tempDir = path.join(paths.appData, "temp_restore");

      // Extrair backup
      await extract(filePath, { dir: tempDir });

      // Fechar conexão atual do banco (não temos acesso direto, então vamos apenas copiar)
      const dbBackup = path.join(tempDir, "gestao-ativos.db");
      if (fs.existsSync(dbBackup)) {
        fs.copyFileSync(dbBackup, paths.database);
      }

      // Restaurar anexos
      const attachmentsBackup = path.join(tempDir, "attachments");
      if (fs.existsSync(attachmentsBackup)) {
        // Limpar pasta atual
        if (fs.existsSync(paths.attachments)) {
          fs.rmSync(paths.attachments, { recursive: true });
        }
        fs.renameSync(attachmentsBackup, paths.attachments);
      }

      // Restaurar templates
      const templatesBackup = path.join(tempDir, "templates");
      if (fs.existsSync(templatesBackup)) {
        if (fs.existsSync(paths.templates)) {
          fs.rmSync(paths.templates, { recursive: true });
        }
        fs.renameSync(templatesBackup, paths.templates);
      }

      // Limpar temp
      fs.rmSync(tempDir, { recursive: true });
    }
  );

  ipcMain.handle("backup:listar", () => {
    if (!fs.existsSync(paths.backups)) return [];

    const files = fs
      .readdirSync(paths.backups)
      .filter((f) => f.endsWith(".zip"))
      .map((f) => {
        const filePath = path.join(paths.backups, f);
        const stats = fs.statSync(filePath);
        return {
          nome: f,
          caminho: filePath,
          tamanho: stats.size,
          data: stats.mtime.toISOString(),
        };
      })
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());

    return files;
  });

  // ==================== ANEXOS ====================
  ipcMain.handle(
    "anexos:salvar",
    (
      _event: Electron.IpcMainInvokeEvent,
      filePath: string,
      tipo: string,
      referenciaId: string
    ) => {
      const id = uuidv4();
      const ext = path.extname(filePath);
      const novoNome = `${tipo}_${referenciaId}_${Date.now()}${ext}`;
      const destino = path.join(paths.attachments, tipo, novoNome);

      // Criar diretório
      const dir = path.dirname(destino);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.copyFileSync(filePath, destino);
      const stats = fs.statSync(destino);

      run(
        `
      INSERT INTO anexos (id, tipo_referencia, referencia_id, nome_arquivo, tipo_arquivo, caminho, tamanho, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
          id,
          tipo,
          referenciaId,
          path.basename(filePath),
          ext,
          destino,
          stats.size,
          new Date().toISOString(),
        ]
      );

      return id;
    }
  );

  ipcMain.handle(
    "anexos:listar",
    (
      _event: Electron.IpcMainInvokeEvent,
      tipo: string,
      referenciaId: string
    ) => {
      return query(
        `
      SELECT * FROM anexos WHERE tipo_referencia = ? AND referencia_id = ? ORDER BY created_at DESC
    `,
        [tipo, referenciaId]
      );
    }
  );

  ipcMain.handle(
    "anexos:abrir",
    async (_event: Electron.IpcMainInvokeEvent, anexoId: string) => {
      const anexo = get<{ caminho: string }>(
        "SELECT caminho FROM anexos WHERE id = ?",
        [anexoId]
      );
      if (anexo && fs.existsSync(anexo.caminho)) {
        shell.openPath(anexo.caminho);
      }
    }
  );

  ipcMain.handle(
    "anexos:excluir",
    (_event: Electron.IpcMainInvokeEvent, anexoId: string) => {
      const anexo = get<{ caminho: string }>(
        "SELECT caminho FROM anexos WHERE id = ?",
        [anexoId]
      );
      if (anexo && fs.existsSync(anexo.caminho)) {
        fs.unlinkSync(anexo.caminho);
      }
      run("DELETE FROM anexos WHERE id = ?", [anexoId]);
    }
  );

  // ==================== DASHBOARD ====================
  ipcMain.handle("dashboard:getEstatisticas", () => {
    const totalAtivos = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos"
    );
    const totalColaboradores = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM colaboradores WHERE ativo = 1"
    );
    const ativosEmUso = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_uso'"
    );
    const ativosEmEstoque = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_estoque'"
    );
    const ativosManutencao = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_manutencao'"
    );
    const ativosBaixados = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'baixado'"
    );
    const termosPendentes = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM termos WHERE status = 'pendente'"
    );
    const ativosSemTermo = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_uso' AND termo_assinado = 0"
    );
    const ativosSemSerial = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE numero_serie IS NULL OR numero_serie = ''"
    );
    const ativosSemPatrimonio = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE patrimonio IS NULL OR patrimonio = ''"
    );

    // Contagem de pendentes de revisão (mesmo cálculo do getRevisaoStats)
    const pendentesRevisao = get<{ count: number }>(`
      SELECT COUNT(*) as count FROM ativos
      WHERE COALESCE(revisao_ignorada, 0) = 0
        AND (
          pendente_revisao = 1
          OR (
            status != 'baixado' AND (
              (numero_serie IS NULL OR numero_serie = '')
              OR (patrimonio IS NULL OR patrimonio = '')
              OR ano IS NULL
              OR (marca IS NULL OR marca = '')
              OR (modelo IS NULL OR modelo = '')
              OR (status = 'em_uso' AND (colaborador_id IS NULL OR colaborador_id = ''))
              OR (status = 'em_uso' AND termo_assinado = 0)
            )
          )
        )
    `);

    return {
      totalAtivos: totalAtivos?.count || 0,
      totalColaboradores: totalColaboradores?.count || 0,
      ativosEmUso: ativosEmUso?.count || 0,
      ativosEmEstoque: ativosEmEstoque?.count || 0,
      ativosManutencao: ativosManutencao?.count || 0,
      ativosBaixados: ativosBaixados?.count || 0,
      termosPendentes: termosPendentes?.count || 0,
      ativosSemTermo: ativosSemTermo?.count || 0,
      ativosSemSerial: ativosSemSerial?.count || 0,
      ativosSemPatrimonio: ativosSemPatrimonio?.count || 0,
      pendentesRevisao: pendentesRevisao?.count || 0,
    };
  });

  ipcMain.handle("dashboard:getAlertas", () => {
    const alertas: Array<{
      tipo: string;
      mensagem: string;
      quantidade: number;
      prioridade: string;
    }> = [];

    const termosPendentes = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM termos WHERE status = 'pendente'"
    );
    if (termosPendentes && termosPendentes.count > 0) {
      alertas.push({
        tipo: "warning",
        mensagem: "Termos pendentes de assinatura",
        quantidade: termosPendentes.count,
        prioridade: "alta",
      });
    }

    const ativosSemTermo = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_uso' AND termo_assinado = 0"
    );
    if (ativosSemTermo && ativosSemTermo.count > 0) {
      alertas.push({
        tipo: "error",
        mensagem: "Ativos em uso sem termo assinado",
        quantidade: ativosSemTermo.count,
        prioridade: "alta",
      });
    }

    const ativosManutencao = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_manutencao'"
    );
    if (ativosManutencao && ativosManutencao.count > 0) {
      alertas.push({
        tipo: "info",
        mensagem: "Ativos em manutenção",
        quantidade: ativosManutencao.count,
        prioridade: "media",
      });
    }

    const ativosSemSerial = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE numero_serie IS NULL OR numero_serie = ''"
    );
    if (ativosSemSerial && ativosSemSerial.count > 0) {
      alertas.push({
        tipo: "warning",
        mensagem: "Ativos sem número de série",
        quantidade: ativosSemSerial.count,
        prioridade: "media",
      });
    }

    // Alerta de pendentes de revisão
    const pendentesRevisao = get<{ count: number }>(`
      SELECT COUNT(*) as count FROM ativos
      WHERE COALESCE(revisao_ignorada, 0) = 0
        AND (
          pendente_revisao = 1
          OR (
            status != 'baixado' AND (
              (numero_serie IS NULL OR numero_serie = '')
              OR (patrimonio IS NULL OR patrimonio = '')
              OR ano IS NULL
              OR (marca IS NULL OR marca = '')
              OR (modelo IS NULL OR modelo = '')
              OR (status = 'em_uso' AND (colaborador_id IS NULL OR colaborador_id = ''))
              OR (status = 'em_uso' AND termo_assinado = 0)
            )
          )
        )
    `);
    if (pendentesRevisao && pendentesRevisao.count > 0) {
      alertas.push({
        tipo: "warning",
        mensagem: "Ativos pendentes de revisão",
        quantidade: pendentesRevisao.count,
        prioridade: "alta",
      });
    }

    return alertas;
  });

  ipcMain.handle("dashboard:getGraficos", () => {
    const porStatus = query(`
      SELECT
        CASE status
          WHEN 'em_uso' THEN 'Em Uso'
          WHEN 'em_estoque' THEN 'Em Estoque'
          WHEN 'em_manutencao' THEN 'Manutenção'
          WHEN 'baixado' THEN 'Baixado'
          ELSE status
        END as name,
        COUNT(*) as value
      FROM ativos
      GROUP BY status
    `);

    const porTipo = query(`
      SELECT COALESCE(tipo, 'Não informado') as name, COUNT(*) as value
      FROM ativos
      GROUP BY tipo
      ORDER BY value DESC
      LIMIT 5
    `);

    const porMarca = query(`
      SELECT COALESCE(marca, 'Não informado') as name, COUNT(*) as value
      FROM ativos
      GROUP BY marca
      ORDER BY value DESC
      LIMIT 5
    `);

    const porFilial = query(`
      SELECT COALESCE(f.descricao, 'Sem Filial') as name, COUNT(*) as value
      FROM ativos a
      LEFT JOIN filiais f ON a.filial_id = f.id
      GROUP BY f.descricao
      ORDER BY value DESC
    `);

    // Todos os anos (sem limite)
    const porAno = query(`
      SELECT COALESCE(CAST(ano AS TEXT), 'Não informado') as name, COUNT(*) as value
      FROM ativos
      GROUP BY ano
      ORDER BY ano ASC
    `);

    // Gráfico cruzado: Ano x Filial (todos os dados, incluindo sem ano)
    const porAnoFilial = query(`
      SELECT
        COALESCE(CAST(a.ano AS TEXT), 'Sem Ano') as ano,
        COALESCE(f.descricao, 'Sem Filial') as filial,
        COUNT(*) as quantidade
      FROM ativos a
      LEFT JOIN filiais f ON a.filial_id = f.id
      GROUP BY a.ano, f.descricao
      ORDER BY a.ano ASC, quantidade DESC
    `);

    const movimentacoesPorMes = query(`
      SELECT
        strftime('%Y-%m', data_movimentacao) as mes,
        COUNT(*) as total
      FROM movimentacoes
      WHERE data_movimentacao >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', data_movimentacao)
      ORDER BY mes
    `);

    return {
      porStatus,
      porTipo,
      porMarca,
      porFilial,
      porAno,
      porAnoFilial,
      movimentacoesPorMes,
    };
  });

  // ==================== INVENTÁRIO ====================
  ipcMain.handle(
    "inventario:conferir",
    (_event: Electron.IpcMainInvokeEvent, serialOuPatrimonio: string) => {
      const termo = `%${serialOuPatrimonio}%`;
      return query(
        `
      SELECT
        a.*,
        c.nome as colaborador_nome,
        f.descricao as filial_descricao
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      WHERE a.numero_serie LIKE ? OR a.patrimonio LIKE ?
    `,
        [termo, termo]
      );
    }
  );

  ipcMain.handle(
    "inventario:marcarConferido",
    (
      _event: Electron.IpcMainInvokeEvent,
      ativoId: string,
      observacoes?: string
    ) => {
      const now = new Date().toISOString();
      run(
        `
      UPDATE ativos SET
        data_ultimo_inventario = ?,
        inventario_conferido = 1,
        observacoes = CASE WHEN ? IS NOT NULL THEN ? ELSE observacoes END,
        updated_at = ?
      WHERE id = ?
    `,
        [now, observacoes, observacoes, now, ativoId]
      );
    }
  );

  ipcMain.handle("inventario:getRelatorio", () => {
    const total = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos"
    );
    const conferidos = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE inventario_conferido = 1"
    );
    const pendentes = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE inventario_conferido = 0"
    );

    const porFilial = query(`
      SELECT
        COALESCE(f.descricao, 'Sem Filial') as filial,
        SUM(CASE WHEN a.inventario_conferido = 1 THEN 1 ELSE 0 END) as conferidos,
        SUM(CASE WHEN a.inventario_conferido = 0 THEN 1 ELSE 0 END) as pendentes,
        COUNT(*) as total
      FROM ativos a
      LEFT JOIN filiais f ON a.filial_id = f.id
      GROUP BY f.descricao
      ORDER BY total DESC
    `);

    return {
      total: total?.count || 0,
      conferidos: conferidos?.count || 0,
      pendentes: pendentes?.count || 0,
      porcentagem:
        (total?.count || 0) > 0
          ? Math.round(((conferidos?.count || 0) / (total?.count || 1)) * 100)
          : 0,
      porFilial,
    };
  });

  ipcMain.handle("inventario:reiniciar", () => {
    const now = new Date().toISOString();
    run(
      "UPDATE ativos SET inventario_conferido = 0, updated_at = ?",
      [now]
    );
    return { sucesso: true, mensagem: "Inventário reiniciado com sucesso" };
  });

  ipcMain.handle("inventario:getPendentes", () => {
    return query(`
      SELECT
        a.*,
        c.nome as colaborador_nome,
        f.descricao as filial_descricao
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      WHERE a.inventario_conferido = 0
      ORDER BY f.descricao, a.tipo, a.patrimonio
    `);
  });

  // ==================== FILIAIS E CENTROS DE CUSTO ====================
  ipcMain.handle("filiais:getAll", () => {
    return query("SELECT * FROM filiais WHERE ativo = 1 ORDER BY descricao");
  });

  ipcMain.handle("centrosCusto:getAll", () => {
    return query(`
      SELECT cc.*, f.descricao as filial_descricao
      FROM centros_custo cc
      LEFT JOIN filiais f ON cc.filial_id = f.id
      WHERE cc.ativo = 1
      ORDER BY cc.descricao
    `);
  });

  ipcMain.handle(
    "centrosCusto:getByFilial",
    (_event: Electron.IpcMainInvokeEvent, filialId: string) => {
      return query(
        "SELECT * FROM centros_custo WHERE filial_id = ? AND ativo = 1 ORDER BY descricao",
        [filialId]
      );
    }
  );

  // ==================== CONFIGURAÇÕES ====================
  ipcMain.handle("configuracoes:getAll", () => {
    return query("SELECT * FROM configuracoes");
  });

  ipcMain.handle(
    "configuracoes:get",
    (_event: Electron.IpcMainInvokeEvent, chave: string) => {
      const config = get<{ valor: string }>(
        "SELECT valor FROM configuracoes WHERE chave = ?",
        [chave]
      );
      return config?.valor;
    }
  );

  ipcMain.handle(
    "configuracoes:set",
    (_event: Electron.IpcMainInvokeEvent, chave: string, valor: string) => {
      run(
        `
      INSERT INTO configuracoes (chave, valor, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(chave) DO UPDATE SET valor = ?, updated_at = ?
    `,
        [
          chave,
          valor,
          new Date().toISOString(),
          valor,
          new Date().toISOString(),
        ]
      );
    }
  );

  // ==================== DUPLICIDADES E PENDÊNCIAS ====================
  // Função para verificar se valor é "sem placa" ou similar
  const isValorIgnorado = (valor: string | null | undefined): boolean => {
    if (!valor || valor.trim() === '') return true;
    const normalizado = valor.toLowerCase().replace(/[\s\/]/g, '');
    return normalizado.includes('splaca') ||
           normalizado.includes('sempl') ||
           ['sn', 'na', '-', 'null', 'nulo', ''].includes(normalizado) ||
           valor.toLowerCase().trim().startsWith('sem ');
  };

  ipcMain.handle("ativos:getDuplicidades", () => {
    // Busca todos os ativos não baixados
    interface AtivoRow {
      id: string;
      numero_serie: string | null;
      patrimonio: string | null;
      colaborador_nome?: string;
      filial_descricao?: string;
      centro_custo_descricao?: string;
      [key: string]: unknown;
    }

    const todosAtivos = query<AtivoRow>(`
      SELECT
        a.*,
        c.nome as colaborador_nome,
        f.descricao as filial_descricao,
        cc.descricao as centro_custo_descricao
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
      WHERE a.status != 'baixado'
      ORDER BY a.numero_serie, a.patrimonio, a.created_at DESC
    `);

    // Agrupa por serial e patrimônio para encontrar duplicados
    const serialCount = new Map<string, AtivoRow[]>();
    const patrimonioCount = new Map<string, AtivoRow[]>();

    for (const ativo of todosAtivos) {
      // Conta seriais (ignorando valores inválidos)
      if (ativo.numero_serie && !isValorIgnorado(ativo.numero_serie)) {
        const key = ativo.numero_serie.trim().toLowerCase();
        if (!serialCount.has(key)) serialCount.set(key, []);
        serialCount.get(key)!.push(ativo);
      }
      // Conta patrimônios (ignorando valores inválidos)
      if (ativo.patrimonio && !isValorIgnorado(ativo.patrimonio)) {
        const key = ativo.patrimonio.trim().toLowerCase();
        if (!patrimonioCount.has(key)) patrimonioCount.set(key, []);
        patrimonioCount.get(key)!.push(ativo);
      }
    }

    // Encontra duplicados reais (mais de 1 ocorrência)
    const duplicadosSerial = new Set<string>();
    const duplicadosPatrimonio = new Set<string>();

    serialCount.forEach((ativos, key) => {
      if (ativos.length > 1) duplicadosSerial.add(key);
    });
    patrimonioCount.forEach((ativos, key) => {
      if (ativos.length > 1) duplicadosPatrimonio.add(key);
    });

    // Monta resultado com ativos duplicados e motivo
    const resultado: Array<AtivoRow & { motivo_duplicidade: string; qtd_duplicados: number }> = [];
    const ativosJaAdicionados = new Set<string>();

    for (const ativo of todosAtivos) {
      if (ativosJaAdicionados.has(ativo.id)) continue;

      const serialKey = ativo.numero_serie?.trim().toLowerCase() || '';
      const patrimonioKey = ativo.patrimonio?.trim().toLowerCase() || '';

      const temSerialDuplicado = serialKey && duplicadosSerial.has(serialKey);
      const temPatrimonioDuplicado = patrimonioKey && duplicadosPatrimonio.has(patrimonioKey);

      if (temSerialDuplicado || temPatrimonioDuplicado) {
        let motivo = '';
        let qtd = 0;

        if (temSerialDuplicado && temPatrimonioDuplicado) {
          motivo = `Serial (${ativo.numero_serie}) e Patrimônio (${ativo.patrimonio}) duplicados`;
          qtd = Math.max(serialCount.get(serialKey)!.length, patrimonioCount.get(patrimonioKey)!.length);
        } else if (temSerialDuplicado) {
          motivo = `Serial duplicado: ${ativo.numero_serie}`;
          qtd = serialCount.get(serialKey)!.length;
        } else {
          motivo = `Patrimônio duplicado: ${ativo.patrimonio}`;
          qtd = patrimonioCount.get(patrimonioKey)!.length;
        }

        resultado.push({
          ...ativo,
          motivo_duplicidade: motivo,
          qtd_duplicados: qtd
        });
        ativosJaAdicionados.add(ativo.id);
      }
    }

    return resultado;
  });

  ipcMain.handle("ativos:getPendentes", () => {
    // Busca ativos que estão marcados como pendente_revisao OU que têm campos importantes faltando
    // Exclui ativos que foram marcados como "revisão ignorada" (revisao_ignorada = 1)
    return query(`
      SELECT
        a.*,
        c.nome as colaborador_nome,
        f.descricao as filial_descricao,
        cc.descricao as centro_custo_descricao,
        CASE
          WHEN a.pendente_revisao = 1 THEN a.motivo_pendencia
          ELSE (
            CASE
              WHEN (a.numero_serie IS NULL OR a.numero_serie = '') AND (a.patrimonio IS NULL OR a.patrimonio = '') THEN 'Sem número de série e sem patrimônio'
              WHEN a.numero_serie IS NULL OR a.numero_serie = '' THEN 'Sem número de série'
              WHEN a.patrimonio IS NULL OR a.patrimonio = '' THEN 'Sem patrimônio'
              WHEN a.ano IS NULL THEN 'Sem ano'
              WHEN a.marca IS NULL OR a.marca = '' THEN 'Sem marca'
              WHEN a.modelo IS NULL OR a.modelo = '' THEN 'Sem modelo'
              WHEN a.status = 'em_uso' AND (a.colaborador_id IS NULL OR a.colaborador_id = '') THEN 'Em uso mas sem colaborador'
              WHEN a.status = 'em_uso' AND a.termo_assinado = 0 THEN 'Em uso mas sem termo assinado'
              ELSE 'Dados incompletos'
            END
          )
        END as motivo_pendencia_calculado
      FROM ativos a
      LEFT JOIN colaboradores c ON a.colaborador_id = c.id
      LEFT JOIN filiais f ON a.filial_id = f.id
      LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
      WHERE COALESCE(a.revisao_ignorada, 0) = 0
        AND (
          a.pendente_revisao = 1
          OR (
            a.status != 'baixado' AND (
              (a.numero_serie IS NULL OR a.numero_serie = '')
              OR (a.patrimonio IS NULL OR a.patrimonio = '')
              OR a.ano IS NULL
              OR (a.marca IS NULL OR a.marca = '')
              OR (a.modelo IS NULL OR a.modelo = '')
              OR (a.status = 'em_uso' AND (a.colaborador_id IS NULL OR a.colaborador_id = ''))
              OR (a.status = 'em_uso' AND a.termo_assinado = 0)
            )
          )
        )
      ORDER BY a.created_at DESC
    `);
  });

  ipcMain.handle("ativos:getRevisaoStats", () => {
    // Contagem de duplicidades usando mesma lógica do getDuplicidades
    interface AtivoSimples { id: string; numero_serie: string | null; patrimonio: string | null; }
    const todosAtivos = query<AtivoSimples>(`
      SELECT id, numero_serie, patrimonio FROM ativos WHERE status != 'baixado'
    `);

    const serialCount = new Map<string, string[]>();
    const patrimonioCount = new Map<string, string[]>();

    for (const ativo of todosAtivos) {
      if (ativo.numero_serie && !isValorIgnorado(ativo.numero_serie)) {
        const key = ativo.numero_serie.trim().toLowerCase();
        if (!serialCount.has(key)) serialCount.set(key, []);
        serialCount.get(key)!.push(ativo.id);
      }
      if (ativo.patrimonio && !isValorIgnorado(ativo.patrimonio)) {
        const key = ativo.patrimonio.trim().toLowerCase();
        if (!patrimonioCount.has(key)) patrimonioCount.set(key, []);
        patrimonioCount.get(key)!.push(ativo.id);
      }
    }

    const ativosDuplicados = new Set<string>();
    serialCount.forEach((ids) => { if (ids.length > 1) ids.forEach(id => ativosDuplicados.add(id)); });
    patrimonioCount.forEach((ids) => { if (ids.length > 1) ids.forEach(id => ativosDuplicados.add(id)); });

    const duplicidades = { count: ativosDuplicados.size };
    // Contagem incluindo ativos com campos faltando (excluindo revisao_ignorada)
    const pendentes = get<{ count: number }>(`
      SELECT COUNT(*) as count FROM ativos
      WHERE COALESCE(revisao_ignorada, 0) = 0
        AND (
          pendente_revisao = 1
          OR (
            status != 'baixado' AND (
              (numero_serie IS NULL OR numero_serie = '')
              OR (patrimonio IS NULL OR patrimonio = '')
              OR ano IS NULL
              OR (marca IS NULL OR marca = '')
              OR (modelo IS NULL OR modelo = '')
              OR (status = 'em_uso' AND (colaborador_id IS NULL OR colaborador_id = ''))
              OR (status = 'em_uso' AND termo_assinado = 0)
            )
          )
        )
    `);
    return {
      totalDuplicidades: duplicidades?.count || 0,
      totalPendentes: pendentes?.count || 0,
      total: (duplicidades?.count || 0) + (pendentes?.count || 0),
    };
  });

  ipcMain.handle(
    "ativos:resolverDuplicidade",
    (
      _event: Electron.IpcMainInvokeEvent,
      ativoId: string,
      acao: "manter" | "excluir" | "mesclar",
      dadosMesclar?: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      if (acao === "excluir") {
        // Excluir o ativo duplicado
        run("DELETE FROM ativos WHERE id = ?", [ativoId]);
        return { sucesso: true, mensagem: "Ativo excluído" };
      }

      if (acao === "manter") {
        // Marcar como resolvido (não é mais duplicidade)
        run(
          "UPDATE ativos SET possivel_duplicidade = 0, duplicidade_ref = NULL, updated_at = ? WHERE id = ?",
          [now, ativoId]
        );
        return { sucesso: true, mensagem: "Duplicidade resolvida" };
      }

      if (acao === "mesclar" && dadosMesclar) {
        // Atualizar com dados mesclados
        run(
          `UPDATE ativos SET
            tipo = COALESCE(?, tipo),
            marca = COALESCE(?, marca),
            modelo = COALESCE(?, modelo),
            numero_serie = COALESCE(?, numero_serie),
            patrimonio = COALESCE(?, patrimonio),
            colaborador_id = COALESCE(?, colaborador_id),
            possivel_duplicidade = 0,
            duplicidade_ref = NULL,
            updated_at = ?
          WHERE id = ?`,
          [
            dadosMesclar.tipo,
            dadosMesclar.marca,
            dadosMesclar.modelo,
            dadosMesclar.numero_serie,
            dadosMesclar.patrimonio,
            dadosMesclar.colaborador_id,
            now,
            ativoId,
          ]
        );
        return { sucesso: true, mensagem: "Dados mesclados" };
      }

      return { sucesso: false, mensagem: "Ação inválida" };
    }
  );

  ipcMain.handle(
    "ativos:resolverPendencia",
    (
      _event: Electron.IpcMainInvokeEvent,
      ativoId: string,
      dados: Record<string, unknown>
    ) => {
      const now = new Date().toISOString();

      // Se não há dados para atualizar, apenas marcar como revisão ignorada
      const temDados = dados && Object.keys(dados).some(key => dados[key] !== undefined && dados[key] !== null && dados[key] !== '');

      if (!temDados) {
        // Apenas marcar como resolvido/ignorado sem alterar dados
        run(
          `UPDATE ativos SET
            pendente_revisao = 0,
            motivo_pendencia = NULL,
            revisao_ignorada = 1,
            updated_at = ?
          WHERE id = ?`,
          [now, ativoId]
        );
        return { sucesso: true, mensagem: "Pendência marcada como resolvida" };
      }

      // Atualizar ativo com os dados corrigidos
      run(
        `UPDATE ativos SET
          tipo = COALESCE(?, tipo),
          marca = COALESCE(?, marca),
          modelo = COALESCE(?, modelo),
          numero_serie = COALESCE(?, numero_serie),
          patrimonio = COALESCE(?, patrimonio),
          colaborador_id = COALESCE(?, colaborador_id),
          ano = COALESCE(?, ano),
          status = CASE
            WHEN COALESCE(?, colaborador_id) IS NOT NULL AND COALESCE(?, colaborador_id) != '' THEN 'em_uso'
            WHEN status = 'em_uso' AND (? IS NULL OR ? = '') THEN 'em_estoque'
            ELSE status
          END,
          pendente_revisao = 0,
          motivo_pendencia = NULL,
          revisao_ignorada = 0,
          updated_at = ?
        WHERE id = ?`,
        [
          dados.tipo,
          dados.marca,
          dados.modelo,
          dados.numero_serie,
          dados.patrimonio,
          dados.colaborador_id,
          dados.ano,
          dados.colaborador_id,
          dados.colaborador_id,
          dados.colaborador_id,
          dados.colaborador_id,
          now,
          ativoId,
        ]
      );

      return { sucesso: true, mensagem: "Ativo atualizado e pendência resolvida" };
    }
  );

  // ==================== ESTOQUE ====================
  ipcMain.handle(
    "ativos:getEstoque",
    (
      _event: Electron.IpcMainInvokeEvent,
      filtros?: Record<string, unknown>
    ) => {
      let sql = `
        SELECT
          a.*,
          f.descricao as filial_descricao,
          cc.descricao as centro_custo_descricao
        FROM ativos a
        LEFT JOIN filiais f ON a.filial_id = f.id
        LEFT JOIN centros_custo cc ON a.centro_custo_id = cc.id
        WHERE a.status = 'em_estoque'
      `;

      const params: unknown[] = [];

      if (filtros) {
        if (filtros.tipo) {
          sql += " AND a.tipo = ?";
          params.push(filtros.tipo);
        }
        if (filtros.marca) {
          sql += " AND a.marca = ?";
          params.push(filtros.marca);
        }
        if (filtros.modelo) {
          sql += " AND a.modelo LIKE ?";
          params.push(`%${filtros.modelo}%`);
        }
        if (filtros.filial_id) {
          sql += " AND a.filial_id = ?";
          params.push(filtros.filial_id);
        }
        if (filtros.ano) {
          sql += " AND a.ano = ?";
          params.push(filtros.ano);
        }
        if (filtros.comPendencia) {
          sql += " AND a.pendente_revisao = 1";
        }
        if (filtros.comDuplicidade) {
          sql += " AND a.possivel_duplicidade = 1";
        }
      }

      sql += " ORDER BY a.tipo, a.marca, a.modelo";

      return query(sql, params);
    }
  );

  ipcMain.handle("ativos:getEstoqueStats", () => {
    const total = get<{ count: number }>(
      "SELECT COUNT(*) as count FROM ativos WHERE status = 'em_estoque'"
    );

    const porTipo = query(`
      SELECT tipo, COUNT(*) as quantidade
      FROM ativos
      WHERE status = 'em_estoque'
      GROUP BY tipo
      ORDER BY quantidade DESC
    `);

    const porMarca = query(`
      SELECT marca, COUNT(*) as quantidade
      FROM ativos
      WHERE status = 'em_estoque' AND marca IS NOT NULL
      GROUP BY marca
      ORDER BY quantidade DESC
      LIMIT 10
    `);

    return {
      total: total?.count || 0,
      porTipo,
      porMarca,
    };
  });

  // ==================== CADASTRO RÁPIDO DE COLABORADOR ====================
  ipcMain.handle(
    "colaboradores:createRapido",
    (
      _event: Electron.IpcMainInvokeEvent,
      dados: {
        nome: string;
        cpf?: string;
        matricula?: string;
        cargo?: string;
        filial_id?: string;
        centro_custo_id?: string;
        gestor_id?: string;
      }
    ) => {
      const id = uuidv4();
      const now = new Date().toISOString();

      // Verificar se já existe por CPF
      if (dados.cpf) {
        const existe = get<{ id: string }>(
          "SELECT id FROM colaboradores WHERE cpf = ?",
          [dados.cpf]
        );
        if (existe) {
          return { id: existe.id, existente: true };
        }
      }

      run(
        `INSERT INTO colaboradores (
          id, nome, cpf, matricula, cargo, filial_id, centro_custo_id, gestor_id,
          ativo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          id,
          dados.nome,
          dados.cpf || null,
          dados.matricula || null,
          dados.cargo || null,
          dados.filial_id || null,
          dados.centro_custo_id || null,
          dados.gestor_id || null,
          now,
          now,
        ]
      );

      return { id, existente: false };
    }
  );

  // ==================== TERMOS COM MÚLTIPLOS ATIVOS ====================
  ipcMain.handle(
    "termos:createComAtivos",
    async (
      _event: Electron.IpcMainInvokeEvent,
      dados: {
        colaborador_id: string;
        ativo_ids: string[];
        tipo: string;
        responsavel: string;
        observacoes?: string;
        template_id?: string;
      }
    ) => {
      const termoId = uuidv4();
      const now = new Date().toISOString();

      // Criar o termo
      run(
        `INSERT INTO termos (
          id, template_id, colaborador_id, tipo, status,
          data_geracao, responsavel, observacoes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'pendente', ?, ?, ?, ?, ?)`,
        [
          termoId,
          dados.template_id || null,
          dados.colaborador_id,
          dados.tipo,
          now,
          dados.responsavel,
          dados.observacoes || null,
          now,
          now,
        ]
      );

      // Vincular ativos ao termo
      for (const ativoId of dados.ativo_ids) {
        const relId = uuidv4();
        run(
          "INSERT INTO termos_ativos (id, termo_id, ativo_id, created_at) VALUES (?, ?, ?, ?)",
          [relId, termoId, ativoId, now]
        );

        // Criar movimentação para cada ativo
        const movId = uuidv4();
        const tipoMov = dados.tipo === "devolucao" ? "devolucao" : "entrega";

        // Buscar colaborador atual do ativo (para movimentação de troca/devolução)
        const ativo = get<{ colaborador_id: string }>(
          "SELECT colaborador_id FROM ativos WHERE id = ?",
          [ativoId]
        );

        run(
          `INSERT INTO movimentacoes (
            id, ativo_id, tipo, colaborador_origem_id, colaborador_destino_id,
            responsavel, data_movimentacao, observacoes, termo_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            movId,
            ativoId,
            tipoMov,
            tipoMov === "devolucao"
              ? dados.colaborador_id
              : ativo?.colaborador_id,
            tipoMov === "devolucao" ? null : dados.colaborador_id,
            dados.responsavel,
            now,
            `Termo de ${dados.tipo}`,
            termoId,
            now,
          ]
        );

        // Atualizar status do ativo
        if (dados.tipo === "entrega" || dados.tipo === "troca") {
          run(
            "UPDATE ativos SET colaborador_id = ?, status = 'em_uso', updated_at = ? WHERE id = ?",
            [dados.colaborador_id, now, ativoId]
          );
        } else if (dados.tipo === "devolucao") {
          run(
            "UPDATE ativos SET colaborador_id = NULL, status = 'em_estoque', updated_at = ? WHERE id = ?",
            [now, ativoId]
          );
        }
      }

      return { id: termoId, ativo_ids: dados.ativo_ids };
    }
  );

  // Vincular ativos a um termo existente
  ipcMain.handle(
    "termos:vincularAtivos",
    async (
      _event: Electron.IpcMainInvokeEvent,
      termoId: string,
      ativoIds: string[]
    ) => {
      const now = new Date().toISOString();
      const termo = get<{
        colaborador_id: string;
        tipo: string;
        responsavel: string;
      }>("SELECT colaborador_id, tipo, responsavel FROM termos WHERE id = ?", [
        termoId,
      ]);
      if (!termo) {
        throw new Error("Termo não encontrado");
      }

      for (const ativoId of ativoIds) {
        const existeRel = get<{ id: string }>(
          "SELECT id FROM termos_ativos WHERE termo_id = ? AND ativo_id = ?",
          [termoId, ativoId]
        );
        if (!existeRel) {
          run(
            "INSERT INTO termos_ativos (id, termo_id, ativo_id, created_at) VALUES (?, ?, ?, ?)",
            [uuidv4(), termoId, ativoId, now]
          );
        }

        const tipoMov = termo.tipo === "devolucao" ? "devolucao" : "entrega";
        const ativo = get<{ colaborador_id: string | null }>(
          "SELECT colaborador_id FROM ativos WHERE id = ?",
          [ativoId]
        );

        run(
          `INSERT INTO movimentacoes (
            id, ativo_id, tipo, colaborador_origem_id, colaborador_destino_id,
            responsavel, data_movimentacao, observacoes, termo_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uuidv4(),
            ativoId,
            tipoMov,
            tipoMov === "devolucao"
              ? termo.colaborador_id
              : ativo?.colaborador_id,
            tipoMov === "devolucao" ? null : termo.colaborador_id,
            termo.responsavel,
            now,
            `Vinculação ao termo ${termo.tipo}`,
            termoId,
            now,
          ]
        );

        if (termo.tipo === "entrega" || termo.tipo === "troca") {
          run(
            "UPDATE ativos SET colaborador_id = ?, status = 'em_uso', updated_at = ? WHERE id = ?",
            [termo.colaborador_id, now, ativoId]
          );
        } else if (termo.tipo === "devolucao") {
          run(
            "UPDATE ativos SET colaborador_id = NULL, status = 'em_estoque', updated_at = ? WHERE id = ?",
            [now, ativoId]
          );
        }
      }

      run("UPDATE termos SET updated_at = ? WHERE id = ?", [now, termoId]);
      return { success: true };
    }
  );

  // ==================== UPLOAD DE LOGO ====================
  ipcMain.handle(
    "configuracoes:uploadLogo",
    async (_event: Electron.IpcMainInvokeEvent, filePath: string) => {
      const logoPath = path.join(paths.appData, "logo.png");

      // Copiar arquivo para o diretório da aplicação
      fs.copyFileSync(filePath, logoPath);

      // Salvar configuração
      run(
        `INSERT INTO configuracoes (chave, valor, updated_at)
         VALUES ('logo_path', ?, ?)
         ON CONFLICT(chave) DO UPDATE SET valor = ?, updated_at = ?`,
        [logoPath, new Date().toISOString(), logoPath, new Date().toISOString()]
      );

      return logoPath;
    }
  );

  ipcMain.handle("configuracoes:getLogo", () => {
    const logoPath = path.join(paths.appData, "logo.png");
    if (fs.existsSync(logoPath)) {
      return logoPath;
    }
    return null;
  });

  ipcMain.handle("configuracoes:removeLogo", () => {
    const logoPath = path.join(paths.appData, "logo.png");
    if (fs.existsSync(logoPath)) {
      fs.unlinkSync(logoPath);
    }
    run("DELETE FROM configuracoes WHERE chave = 'logo_path'");
    return true;
  });

  // ==================== RESET DO BANCO ====================
  ipcMain.handle("database:reset", async () => {
    const { resetDatabase } = await import("./database");
    await resetDatabase(paths, app.isPackaged);
    return { sucesso: true, mensagem: "Banco de dados resetado com sucesso" };
  });
}
