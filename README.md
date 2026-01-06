<p align="center">
  <img src="https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white" alt="Electron"/>
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="TailwindCSS"/>
  <img src="https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite"/>
</p>

<h1 align="center">Sistema de Gestao de Ativos de TI</h1>

<p align="center">
  <strong>Sistema desktop completo para gerenciamento de ativos de TI</strong><br>
  Controle de notebooks, desktops, monitores, celulares e muito mais!
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-green?style=flat-square" alt="Version"/>
  <img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"/>
  <img src="https://img.shields.io/badge/platform-Windows-lightgrey?style=flat-square" alt="Platform"/>
</p>

---

## Sobre o Projeto

Sistema **100% offline** desenvolvido com Electron + React + TypeScript para gestao completa de ativos de TI. Ideal para empresas que precisam controlar equipamentos, vincular com colaboradores, gerar termos de responsabilidade e realizar inventario fisico.

### Destaques

- **100% Offline** - Funciona sem internet, dados armazenados localmente
- **Banco SQLite** - Leve, rapido e confiavel
- **Interface Moderna** - Design profissional com tema personalizado
- **Graficos Interativos** - Dashboards com visualizacoes em tempo real
- **Importacao/Exportacao** - CSV, Excel e PDF

---

## Funcionalidades

### Gestao de Ativos
- Cadastro completo de equipamentos
- Controle de numero de serie e patrimonio
- Rastreamento de status (estoque, em uso, manutencao, baixado)
- Historico completo de movimentacoes
- Deteccao automatica de duplicidades

### Gestao de Colaboradores
- Cadastro com CPF, cargo, departamento
- Vinculacao com filiais
- Visualizacao de ativos alocados

### Movimentacoes
- Registro de entregas, devolucoes e trocas
- Controle de emprestimos temporarios
- Timeline completa por ativo

### Termos de Responsabilidade
- Geracao automatica de PDF
- Controle de assinaturas
- Upload de termos assinados

### Inventario
- Conferencia fisica com barra de progresso
- Lista de ativos pendentes por filial
- Reinicio de inventario

### Relatorios e Dashboards
- Dashboard com estatisticas gerais
- Graficos por tipo, status, marca e filial
- Exportacao para Excel
- Analise por ano de fabricacao

### Importacao de Dados
- Importacao via CSV/Excel
- Mapeamento flexivel de colunas
- Preview antes de importar

---

## Stack Tecnologico

| Tecnologia | Versao | Proposito |
|------------|--------|-----------|
| Electron | 28+ | Aplicacao Desktop |
| React | 18 | Interface do usuario |
| TypeScript | 5.3 | Tipagem estatica |
| Vite | 5 | Build tool |
| Tailwind CSS | 3.4 | Estilizacao |
| SQLite (sql.js) | - | Banco de dados local |
| Recharts | 2.10 | Graficos |
| TanStack Table | 8 | Tabelas avancadas |
| React Query | 5 | Gerenciamento de estado |
| pdf-lib | 1.17 | Geracao de PDF |
| xlsx | 0.18 | Exportacao Excel |

---

## Instalacao

### Pre-requisitos

- **Node.js** 18+ (recomendado: 20 LTS)
- **npm** 9+

### Passos

```bash
# Clone o repositorio
git clone https://github.com/Ricar66/Gestao-ativos-computadores.git

# Entre na pasta
cd Gestao-ativos-computadores

# Instale as dependencias
npm install

# Execute em modo desenvolvimento
npm run dev
```

---

## Scripts Disponiveis

```bash
# Desenvolvimento
npm run dev              # Inicia Vite + Electron em modo dev

# Build
npm run build            # Build de producao
npm run build:win        # Build para Windows (.exe)
npm run build:mac        # Build para macOS (.dmg)
npm run build:linux      # Build para Linux (.AppImage)

# Electron
npm run electron:dev     # Modo desenvolvimento Electron
npm run electron:build   # Build completo + empacotamento
```

---

## Estrutura do Projeto

```
gestao-ativos-ti/
├── electron/               # Processo principal Electron
│   ├── main.ts            # Entry point Electron
│   ├── preload.ts         # Bridge para o renderer
│   ├── database.ts        # Inicializacao do SQLite
│   └── ipc-handlers.ts    # Handlers de IPC (API)
├── src/                   # Frontend React
│   ├── components/        # Componentes React
│   │   ├── forms/         # Formularios
│   │   └── ui/            # Componentes de UI
│   ├── hooks/             # React hooks (useApi, etc.)
│   ├── pages/             # Paginas da aplicacao
│   ├── types/             # Tipos TypeScript
│   ├── utils/             # Funcoes utilitarias
│   ├── App.tsx            # Componente raiz
│   └── main.tsx           # Entry point React
├── data/                  # Banco de dados (gerado)
├── attachments/           # Anexos de arquivos
├── backups/               # Backups do sistema
└── release/               # Build de producao
```

---

## Formato do CSV para Importacao

O sistema aceita CSV com as seguintes caracteristicas:
- **Separador:** `;` (ponto e virgula)
- **Encoding:** Latin1/CP1252 ou UTF-8

### Colunas esperadas:

| Coluna | Obrigatorio | Descricao |
|--------|-------------|-----------|
| NOME | Sim | Nome do colaborador |
| CPF | Sim | CPF do colaborador |
| CARGO | Nao | Cargo do colaborador |
| FILIAL | Nao | Codigo da filial |
| DESCRICAO FILIAL | Nao | Nome da filial |
| TIPO | Sim | Tipo do ativo |
| MARCA | Nao | Marca do ativo |
| MODELO | Nao | Modelo do ativo |
| NUMERO DE SERIE | Nao | Numero de serie |
| PATRIMONIO | Nao | Numero do patrimonio |
| ANO | Nao | Ano de fabricacao |

---

## Paleta de Cores

O sistema utiliza a paleta de cores John Deere:

| Cor | Hex | Uso |
|-----|-----|-----|
| Verde JD | `#367C2B` | Cor primaria |
| Amarelo JD | `#FFDE00` | Warnings/Alertas |
| Fairway | `#5A7A3F` | Secundaria |
| Putting Green | `#9BB36B` | Destaques claros |
| Harvest Time | `#C6990B` | Acoes |
| Deep Rough | `#385312` | Textos escuros |

---

## Locais dos Dados

No Windows, os dados sao armazenados em:

```
C:\Users\[USUARIO]\AppData\Roaming\gestao-ativos-ti\
├── data/
│   └── gestao-ativos.db    # Banco de dados SQLite
├── attachments/            # Arquivos anexados
├── backups/                # Backups criados
└── templates/              # PDFs gerados
```

---

## Solucao de Problemas

### Erro ao instalar dependencias

```bash
# Limpar cache
npm cache clean --force

# Remover node_modules
rm -rf node_modules package-lock.json

# Reinstalar
npm install
```

### Banco de dados corrompido

1. Feche o aplicativo
2. Restaure um backup anterior via menu Configuracoes > Backup
3. Ou delete o arquivo `.db` e reinicie (perdera os dados)

---

## Roadmap

- [ ] Sincronizacao com SharePoint
- [ ] Integracao com Active Directory
- [ ] Leitor de codigo de barras
- [ ] Notificacoes de vencimento de garantia
- [ ] Relatorios PDF avancados
- [ ] Multi-idioma

---

## Contribuicao

1. Faca um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudancas (`git commit -m 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

---

## Licenca

Este projeto esta sob a licenca MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## Autor

Desenvolvido por **Ricardo**

---

<p align="center">
  <strong>Sistema de Gestao de Ativos de TI</strong><br>
  Controle total dos seus equipamentos
</p>
