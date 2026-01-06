import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import * as path from "path";
import * as fs from "fs";

let db: SqlJsDatabase | null = null;
let dbPath: string = "";

export async function initDatabase(
  databasePath: string,
  isPackaged: boolean = false
): Promise<SqlJsDatabase> {
  dbPath = databasePath;

  const dir = path.dirname(databasePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  let wasmPath: string;
  if (isPackaged) {
    wasmPath = path.join(process.resourcesPath!, "sql-wasm.wasm");
  } else {
    wasmPath = path.join(
      __dirname,
      "../node_modules/sql.js/dist/sql-wasm.wasm"
    );
  }

  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });

  if (fs.existsSync(databasePath)) {
    const fileBuffer = fs.readFileSync(databasePath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run("PRAGMA foreign_keys = ON");
  await createTables();
  await seedData();
  saveDatabase();

  console.log("Database initialized at:", databasePath);
  return db;
}

export function getDatabase(): SqlJsDatabase {
  if (!db) throw new Error("Database not initialized");
  return db;
}

export function saveDatabase(): void {
  if (db && dbPath) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

setInterval(() => saveDatabase(), 30000);

async function createTables(): Promise<void> {
  if (!db) return;

  db.run(`CREATE TABLE IF NOT EXISTS filiais (
    id TEXT PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, descricao TEXT NOT NULL,
    palavras_chave TEXT,
    ativo INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS centros_custo (
    id TEXT PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, descricao TEXT NOT NULL, filial_id TEXT,
    ativo INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (filial_id) REFERENCES filiais(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS colaboradores (
    id TEXT PRIMARY KEY, nome TEXT NOT NULL, cpf TEXT, matricula TEXT, cargo TEXT, email TEXT, telefone TEXT,
    filial_id TEXT, centro_custo_id TEXT, gestor_id TEXT, ativo INTEGER DEFAULT 1,
    data_admissao TEXT, data_desligamento TEXT, observacoes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (filial_id) REFERENCES filiais(id),
    FOREIGN KEY (centro_custo_id) REFERENCES centros_custo(id),
    FOREIGN KEY (gestor_id) REFERENCES colaboradores(id)
  )`);

  // Status possíveis: em_estoque, em_uso, em_manutencao, baixado, pendente_revisao
  // Flags: pendente_revisao (dados incompletos), possivel_duplicidade (serial/patrimonio duplicado)
  db.run(`CREATE TABLE IF NOT EXISTS ativos (
    id TEXT PRIMARY KEY, tipo TEXT NOT NULL, marca TEXT, modelo TEXT, numero_serie TEXT,
    patrimonio TEXT, ano INTEGER, acessorios TEXT, status TEXT NOT NULL DEFAULT 'em_estoque',
    colaborador_id TEXT, filial_id TEXT, centro_custo_id TEXT, data_aquisicao TEXT,
    valor_aquisicao REAL, nota_fiscal TEXT, garantia_ate TEXT, observacoes TEXT,
    termo_assinado INTEGER DEFAULT 0, data_ultimo_inventario TEXT, inventario_conferido INTEGER DEFAULT 0,
    pendente_revisao INTEGER DEFAULT 0, motivo_pendencia TEXT,
    possivel_duplicidade INTEGER DEFAULT 0, duplicidade_ref TEXT,
    importacao_id TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (colaborador_id) REFERENCES colaboradores(id),
    FOREIGN KEY (filial_id) REFERENCES filiais(id),
    FOREIGN KEY (centro_custo_id) REFERENCES centros_custo(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS movimentacoes (
    id TEXT PRIMARY KEY, ativo_id TEXT NOT NULL, tipo TEXT NOT NULL,
    colaborador_origem_id TEXT, colaborador_destino_id TEXT, responsavel TEXT NOT NULL,
    data_movimentacao TEXT NOT NULL, observacoes TEXT, termo_id TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ativo_id) REFERENCES ativos(id),
    FOREIGN KEY (colaborador_origem_id) REFERENCES colaboradores(id),
    FOREIGN KEY (colaborador_destino_id) REFERENCES colaboradores(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS templates_termo (
    id TEXT PRIMARY KEY, nome TEXT NOT NULL, tipo TEXT NOT NULL, conteudo TEXT NOT NULL,
    ativo INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  // Termos agora podem ter múltiplos ativos através da tabela termos_ativos
  db.run(`CREATE TABLE IF NOT EXISTS termos (
    id TEXT PRIMARY KEY, template_id TEXT, colaborador_id TEXT NOT NULL,
    tipo TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pendente',
    data_geracao TEXT NOT NULL, data_assinatura TEXT, responsavel TEXT NOT NULL, observacoes TEXT,
    arquivo_gerado TEXT, arquivo_assinado TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (template_id) REFERENCES templates_termo(id),
    FOREIGN KEY (colaborador_id) REFERENCES colaboradores(id)
  )`);

  // Tabela de relacionamento termo-ativos (um termo pode ter vários ativos)
  db.run(`CREATE TABLE IF NOT EXISTS termos_ativos (
    id TEXT PRIMARY KEY,
    termo_id TEXT NOT NULL,
    ativo_id TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (termo_id) REFERENCES termos(id) ON DELETE CASCADE,
    FOREIGN KEY (ativo_id) REFERENCES ativos(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS anexos (
    id TEXT PRIMARY KEY, tipo_referencia TEXT NOT NULL, referencia_id TEXT NOT NULL,
    nome_arquivo TEXT NOT NULL, tipo_arquivo TEXT NOT NULL, caminho TEXT NOT NULL,
    tamanho INTEGER, descricao TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  // Tabela de Empréstimos - para controle de máquinas emprestadas
  db.run(`CREATE TABLE IF NOT EXISTS emprestimos (
    id TEXT PRIMARY KEY,
    ativo_id TEXT NOT NULL,
    colaborador_id TEXT,
    destinatario_nome TEXT NOT NULL,
    destinatario_documento TEXT,
    destinatario_empresa TEXT,
    destinatario_telefone TEXT,
    motivo TEXT,
    observacoes TEXT,
    data_emprestimo TEXT NOT NULL,
    data_previsao_devolucao TEXT,
    data_devolucao TEXT,
    status TEXT NOT NULL DEFAULT 'ativo',
    responsavel_emprestimo TEXT NOT NULL,
    responsavel_devolucao TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ativo_id) REFERENCES ativos(id),
    FOREIGN KEY (colaborador_id) REFERENCES colaboradores(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS log_importacao (
    id TEXT PRIMARY KEY, data_importacao TEXT NOT NULL, arquivo TEXT NOT NULL,
    total_linhas INTEGER, importados INTEGER, atualizados INTEGER, erros INTEGER,
    detalhes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS configuracoes (
    chave TEXT PRIMARY KEY, valor TEXT, tipo TEXT DEFAULT 'string',
    descricao TEXT, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS auditoria (
    id TEXT PRIMARY KEY, tabela TEXT NOT NULL, registro_id TEXT NOT NULL, acao TEXT NOT NULL,
    dados_anteriores TEXT, dados_novos TEXT, usuario TEXT, ip TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  // Executar migrations para bancos existentes
  await runMigrations();

  const indices = [
    "CREATE INDEX IF NOT EXISTS idx_ativos_status ON ativos(status)",
    "CREATE INDEX IF NOT EXISTS idx_ativos_colaborador ON ativos(colaborador_id)",
    "CREATE INDEX IF NOT EXISTS idx_ativos_pendente ON ativos(pendente_revisao)",
    "CREATE INDEX IF NOT EXISTS idx_ativos_duplicidade ON ativos(possivel_duplicidade)",
    "CREATE INDEX IF NOT EXISTS idx_ativos_serial ON ativos(numero_serie)",
    "CREATE INDEX IF NOT EXISTS idx_ativos_patrimonio ON ativos(patrimonio)",
    "CREATE INDEX IF NOT EXISTS idx_colaboradores_cpf ON colaboradores(cpf)",
    "CREATE INDEX IF NOT EXISTS idx_colaboradores_matricula ON colaboradores(matricula)",
    "CREATE INDEX IF NOT EXISTS idx_movimentacoes_ativo ON movimentacoes(ativo_id)",
    "CREATE INDEX IF NOT EXISTS idx_movimentacoes_data ON movimentacoes(data_movimentacao)",
    "CREATE INDEX IF NOT EXISTS idx_termos_status ON termos(status)",
    "CREATE INDEX IF NOT EXISTS idx_termos_ativos_termo ON termos_ativos(termo_id)",
    "CREATE INDEX IF NOT EXISTS idx_termos_ativos_ativo ON termos_ativos(ativo_id)",
    "CREATE INDEX IF NOT EXISTS idx_emprestimos_ativo ON emprestimos(ativo_id)",
    "CREATE INDEX IF NOT EXISTS idx_emprestimos_status ON emprestimos(status)",
    "CREATE INDEX IF NOT EXISTS idx_emprestimos_data ON emprestimos(data_emprestimo)",
  ];
  for (const idx of indices) db.run(idx);

  console.log("Tables created successfully");
}

// Migrations para bancos existentes
async function runMigrations(): Promise<void> {
  if (!db) return;

  // Verificar se as novas colunas existem, se não, adicionar
  const checkColumn = (table: string, column: string): boolean => {
    try {
      const result = db!.exec(`PRAGMA table_info(${table})`);
      const columns = result[0]?.values.map((row) => row[1]) || [];
      return columns.includes(column);
    } catch {
      return false;
    }
  };

  // Migration 1: Adicionar novos campos em ativos
  if (!checkColumn("ativos", "pendente_revisao")) {
    try {
      db.run(
        "ALTER TABLE ativos ADD COLUMN pendente_revisao INTEGER DEFAULT 0"
      );
      console.log("Migration: Added pendente_revisao to ativos");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  if (!checkColumn("ativos", "motivo_pendencia")) {
    try {
      db.run("ALTER TABLE ativos ADD COLUMN motivo_pendencia TEXT");
      console.log("Migration: Added motivo_pendencia to ativos");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  if (!checkColumn("ativos", "revisao_ignorada")) {
    try {
      db.run("ALTER TABLE ativos ADD COLUMN revisao_ignorada INTEGER DEFAULT 0");
      console.log("Migration: Added revisao_ignorada to ativos");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  if (!checkColumn("ativos", "possivel_duplicidade")) {
    try {
      db.run(
        "ALTER TABLE ativos ADD COLUMN possivel_duplicidade INTEGER DEFAULT 0"
      );
      console.log("Migration: Added possivel_duplicidade to ativos");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  if (!checkColumn("ativos", "duplicidade_ref")) {
    try {
      db.run("ALTER TABLE ativos ADD COLUMN duplicidade_ref TEXT");
      console.log("Migration: Added duplicidade_ref to ativos");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  if (!checkColumn("ativos", "importacao_id")) {
    try {
      db.run("ALTER TABLE ativos ADD COLUMN importacao_id TEXT");
      console.log("Migration: Added importacao_id to ativos");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  // Migration: Adicionar palavras_chave em filiais
  if (!checkColumn("filiais", "palavras_chave")) {
    try {
      db.run("ALTER TABLE filiais ADD COLUMN palavras_chave TEXT");
      console.log("Migration: Added palavras_chave to filiais");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  // Migration 2: Adicionar matricula em colaboradores
  if (!checkColumn("colaboradores", "matricula")) {
    try {
      db.run("ALTER TABLE colaboradores ADD COLUMN matricula TEXT");
      console.log("Migration: Added matricula to colaboradores");
    } catch (e) {
      /* Coluna já existe */
    }
  }

  // Migration 3: Migrar termos antigos que tinham ativo_id único
  // Verificar se a tabela termos ainda tem a coluna ativo_id
  if (checkColumn("termos", "ativo_id")) {
    try {
      // Migrar dados existentes para a nova tabela de relacionamento
      const termosAntigos = db.exec(
        "SELECT id, ativo_id FROM termos WHERE ativo_id IS NOT NULL"
      );
      if (termosAntigos[0]?.values) {
        const { v4: uuidv4 } = await import("uuid");
        for (const row of termosAntigos[0].values) {
          const termoId = row[0] as string;
          const ativoId = row[1] as string;
          // Verificar se já não existe na tabela de relacionamento
          const existe = db.exec(
            `SELECT 1 FROM termos_ativos WHERE termo_id = '${termoId}' AND ativo_id = '${ativoId}'`
          );
          if (!existe[0]?.values?.length) {
            db.run(
              "INSERT INTO termos_ativos (id, termo_id, ativo_id) VALUES (?, ?, ?)",
              [uuidv4(), termoId, ativoId]
            );
          }
        }
        console.log(
          "Migration: Migrated termos with single ativo_id to termos_ativos"
        );
      }
    } catch (e) {
      console.log("Migration: termos_ativos migration skipped or already done");
    }
  }
}

async function seedData(): Promise<void> {
  if (!db) return;

  const result = db.exec("SELECT COUNT(*) as count FROM templates_termo");
  const count = (result[0]?.values[0]?.[0] as number) || 0;

  if (count === 0) {
    const { v4: uuidv4 } = await import("uuid");

    const termoEntrega = `TERMO DE RESPONSABILIDADE E ENTREGA DE EQUIPAMENTO DE TI

Eu, {{COLABORADOR_NOME}}, portador(a) do CPF {{COLABORADOR_CPF}}, ocupante do cargo de {{COLABORADOR_CARGO}}, declaro ter recebido nesta data o(s) equipamento(s) abaixo:

- Tipo: {{ATIVO_TIPO}}
- Marca: {{ATIVO_MARCA}}
- Modelo: {{ATIVO_MODELO}}
- Número de Série: {{ATIVO_SERIAL}}
- Patrimônio: {{ATIVO_PATRIMONIO}}
- Acessórios: {{ATIVO_ACESSORIOS}}

{{CIDADE}}, {{DATA_EXTENSO}}

_________________________________
{{COLABORADOR_NOME}}

_________________________________
Responsável TI: {{RESPONSAVEL}}`;

    const termoDevolucao = `TERMO DE DEVOLUÇÃO DE EQUIPAMENTO

Eu, {{COLABORADOR_NOME}}, CPF {{COLABORADOR_CPF}}, declaro ter devolvido:

- Tipo: {{ATIVO_TIPO}}
- Patrimônio: {{ATIVO_PATRIMONIO}}

{{CIDADE}}, {{DATA_EXTENSO}}

_________________________________
{{COLABORADOR_NOME}}

_________________________________
Recebido por: {{RESPONSAVEL}}`;

    db.run(
      `INSERT INTO templates_termo (id, nome, tipo, conteudo, ativo) VALUES (?, ?, ?, ?, 1)`,
      [uuidv4(), "Termo de Entrega de Equipamento", "entrega", termoEntrega]
    );
    db.run(
      `INSERT INTO templates_termo (id, nome, tipo, conteudo, ativo) VALUES (?, ?, ?, ?, 1)`,
      [uuidv4(), "Termo de Devolução", "devolucao", termoDevolucao]
    );

    console.log("Seed data inserted");
  }

  const configResult = db.exec("SELECT COUNT(*) as count FROM configuracoes");
  const configCount = (configResult[0]?.values[0]?.[0] as number) || 0;

  if (configCount === 0) {
    db.run(
      `INSERT INTO configuracoes (chave, valor, tipo, descricao) VALUES (?, ?, ?, ?)`,
      ["empresa_nome", "Empresa LTDA", "string", "Nome da empresa"]
    );
    db.run(
      `INSERT INTO configuracoes (chave, valor, tipo, descricao) VALUES (?, ?, ?, ?)`,
      ["empresa_cidade", "São Paulo", "string", "Cidade para documentos"]
    );
    db.run(
      `INSERT INTO configuracoes (chave, valor, tipo, descricao) VALUES (?, ?, ?, ?)`,
      ["responsavel_ti", "Equipe de TI", "string", "Nome do responsável"]
    );
  }

  // Seed das 16 filiais
  const filiaisResult = db.exec("SELECT COUNT(*) as count FROM filiais");
  const filiaisCount = (filiaisResult[0]?.values[0]?.[0] as number) || 0;

  if (filiaisCount === 0) {
    const { v4: uuidv4 } = await import("uuid");
    const now = new Date().toISOString();

    const filiais = [
      { codigo: "010101", descricao: "Ribeirão Preto", palavras: "ribeirao,ribeirão,ribeirao preto,ribeirão preto,rib,010101" },
      { codigo: "010102", descricao: "Araraquara", palavras: "araraquara,arara,010102" },
      { codigo: "010103", descricao: "Barretos", palavras: "barretos,010103" },
      { codigo: "010104", descricao: "Guaíra", palavras: "guaira,guaíra,010104" },
      { codigo: "010105", descricao: "Ituverava", palavras: "ituverava,010105" },
      { codigo: "010107", descricao: "Orlândia", palavras: "orlandia,orlândia,010107" },
      { codigo: "010109", descricao: "Bebedouro", palavras: "bebedouro,010109" },
      { codigo: "010110", descricao: "Monte Alto", palavras: "monte alto,montealto,010110" },
      { codigo: "010111", descricao: "Franca", palavras: "franca,010111" },
      { codigo: "010112", descricao: "Itápolis", palavras: "itapolis,itápolis,010112" },
      { codigo: "010113", descricao: "Rio Preto", palavras: "rio preto,riopreto,sjrp,sao jose do rio preto,são josé do rio preto,010113" },
      { codigo: "010114", descricao: "Catanduva", palavras: "catanduva,010114" },
      { codigo: "010115", descricao: "Jales", palavras: "jales,010115" },
      { codigo: "010116", descricao: "Votuporanga", palavras: "votuporanga,votu,010116" },
      { codigo: "010117", descricao: "Tupã", palavras: "tupa,tupã,010117" },
      { codigo: "010118", descricao: "Marília", palavras: "marilia,marília,010118" },
    ];

    for (const filial of filiais) {
      db.run(
        `INSERT INTO filiais (id, codigo, descricao, palavras_chave, ativo, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?)`,
        [uuidv4(), filial.codigo, filial.descricao, filial.palavras, now, now]
      );
    }
    console.log("Seed: 16 filiais inseridas");
  }

  const ativosResult = db.exec("SELECT COUNT(*) as count FROM ativos");
  const ativosCount = (ativosResult[0]?.values[0]?.[0] as number) || 0;
  if (ativosCount === 0) {
    const { v4: uuidv4 } = await import("uuid");
    const now = new Date().toISOString();
    db.run(
      `INSERT INTO ativos (
        id, tipo, marca, modelo, numero_serie, patrimonio, ano, acessorios,
        status, colaborador_id, filial_id, centro_custo_id, data_aquisicao,
        valor_aquisicao, nota_fiscal, garantia_ate, observacoes, termo_assinado,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        "Notebook",
        "Dell",
        "Latitude 5420",
        "ABCDEF123456",
        "PAT-001",
        2023,
        "Fonte, Dock",
        "em_estoque",
        null,
        null,
        null,
        now,
        6800.0,
        "NF-12345",
        null,
        "Ativo de demonstração",
        0,
        now,
        now,
      ]
    );
  }

  const colaboradoresResult = db.exec(
    "SELECT COUNT(*) as count FROM colaboradores"
  );
  const colaboradoresCount =
    (colaboradoresResult[0]?.values[0]?.[0] as number) || 0;
  if (colaboradoresCount === 0) {
    const { v4: uuidv4 } = await import("uuid");
    const now = new Date().toISOString();
    db.run(
      `INSERT INTO colaboradores (
        id, nome, cpf, matricula, cargo, email, telefone, ativo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        uuidv4(),
        "Maria da Silva",
        "12345678901",
        "MAT-1001",
        "Analista",
        "maria.silva@example.com",
        "(11) 99999-0000",
        now,
        now,
      ]
    );
  }

  const termosResult = db.exec("SELECT COUNT(*) as count FROM termos");
  const termosCount = (termosResult[0]?.values[0]?.[0] as number) || 0;
  if (termosCount === 0) {
    const { v4: uuidv4 } = await import("uuid");
    const now = new Date().toISOString();
    const ativoRow = db.exec(
      "SELECT id FROM ativos WHERE numero_serie = 'ABCDEF123456' LIMIT 1"
    );
    const ativoId = ativoRow[0]?.values[0]?.[0] as string | undefined;
    const colabRow = db.exec(
      "SELECT id FROM colaboradores ORDER BY created_at LIMIT 1"
    );
    const colaboradorId = colabRow[0]?.values[0]?.[0] as string | undefined;
    if (ativoId && colaboradorId) {
      const termoId = uuidv4();
      db.run(
        `INSERT INTO termos (
          id, template_id, colaborador_id, tipo, status, data_geracao, responsavel, observacoes, created_at, updated_at
        ) VALUES (?, NULL, ?, 'entrega', 'pendente', ?, ?, ?, ?, ?)`,
        [
          termoId,
          colaboradorId,
          now,
          "Equipe de TI",
          JSON.stringify({
            area: "TI",
            codigo: "TI-001",
            revisao: "01",
            classificacao: "INTERNO",
            distribuicao: "DIGITAL",
            folha: "1/1",
            dataEntrega: "",
            acessoriosTem: true,
            acessoriosQuais: "Fonte, Dock",
            observacoes: "Termo de demonstração",
          }),
          now,
          now,
        ]
      );
      db.run(
        "INSERT INTO termos_ativos (id, termo_id, ativo_id, created_at) VALUES (?, ?, ?, ?)",
        [uuidv4(), termoId, ativoId, now]
      );
      db.run(
        `INSERT INTO movimentacoes (
          id, ativo_id, tipo, colaborador_origem_id, colaborador_destino_id,
          responsavel, data_movimentacao, observacoes, termo_id, created_at
        ) VALUES (?, ?, 'entrega', NULL, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          ativoId,
          colaboradorId,
          "Equipe de TI",
          now,
          "Termo de entrega (seed)",
          termoId,
          now,
        ]
      );
      db.run(
        "UPDATE ativos SET colaborador_id = ?, status = 'em_uso', updated_at = ? WHERE id = ?",
        [colaboradorId, now, ativoId]
      );
    }
  }

  saveDatabase();
}

export function closeDatabase(): void {
  if (db) {
    saveDatabase();
    db.close();
    db = null;
  }
}

export function query<T = unknown>(sql: string, params: unknown[] = []): T[] {
  if (!db) throw new Error("Database not initialized");

  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);

  const results: T[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as T;
    results.push(row);
  }
  stmt.free();
  return results;
}

export function run(
  sql: string,
  params: unknown[] = []
): { changes: number; lastInsertRowid: number } {
  if (!db) throw new Error("Database not initialized");

  db.run(sql, params);
  saveDatabase();

  const changesResult = db.exec("SELECT changes() as changes");
  const changes = (changesResult[0]?.values[0]?.[0] as number) || 0;

  const lastIdResult = db.exec("SELECT last_insert_rowid() as id");
  const lastInsertRowid = (lastIdResult[0]?.values[0]?.[0] as number) || 0;

  return { changes, lastInsertRowid };
}

export function get<T = unknown>(
  sql: string,
  params: unknown[] = []
): T | null {
  const results = query<T>(sql, params);
  return results[0] || null;
}

// Interface para os caminhos da aplicação
interface AppPaths {
  appData: string;
  data: string;
  attachments: string;
  backups: string;
  templates: string;
  database: string;
}

// Função para resetar o banco de dados completamente
export async function resetDatabase(
  paths: AppPaths,
  isPackaged: boolean = false
): Promise<void> {
  console.log("Iniciando reset do banco de dados...");

  // 1. Fechar conexão atual
  closeDatabase();

  // 2. Deletar arquivo do banco
  if (fs.existsSync(paths.database)) {
    fs.unlinkSync(paths.database);
    console.log("Banco de dados removido");
  }

  // 3. Limpar anexos e PDFs gerados
  if (fs.existsSync(paths.attachments)) {
    fs.rmSync(paths.attachments, { recursive: true });
    console.log("Anexos removidos");
  }
  if (fs.existsSync(paths.templates)) {
    fs.rmSync(paths.templates, { recursive: true });
    console.log("Templates removidos");
  }

  // 4. Recriar diretórios
  fs.mkdirSync(paths.attachments, { recursive: true });
  fs.mkdirSync(paths.templates, { recursive: true });
  console.log("Diretórios recriados");

  // 5. Reinicializar banco
  await initDatabase(paths.database, isPackaged);
  console.log("Banco de dados reinicializado com sucesso");
}
