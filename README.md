# Sistema de Gestão de Ativos de TI

Sistema **100% offline** para gestão de ativos de TI (notebooks, desktops, etc.) e vínculo com colaboradores.

## Características

- **100% Offline** - Funciona sem internet, dados armazenados localmente
- **Banco SQLite** - Leve, rápido e confiável
- **Interface Moderna** - React + Tailwind CSS com visual profissional
- **Gráficos e Dashboards** - Visualização de dados com Recharts
- **Gestão Completa** - Ativos, colaboradores, movimentações, termos
- **Importação CSV** - Importe dados do SharePoint
- **Exportação Excel** - Relatórios em formato XLSX
- **Backup/Restore** - Proteção dos dados
- **Geração de PDF** - Termos de responsabilidade

## Stack Tecnológico

| Tecnologia | Versão | Propósito |
|------------|--------|-----------|
| Electron | 28+ | Aplicação Desktop |
| React | 18 | Interface do usuário |
| TypeScript | 5.3 | Tipagem estática |
| Vite | 5 | Build tool |
| Tailwind CSS | 3.4 | Estilização |
| SQLite | - | Banco de dados local |
| better-sqlite3 | 9+ | Driver SQLite para Node |
| Recharts | 2.10 | Gráficos |
| pdf-lib | 1.17 | Geração de PDF |
| xlsx | 0.18 | Exportação Excel |

## Pré-requisitos

- **Node.js** 18+ (recomendado: 20 LTS)
- **npm** 9+
- **Visual Studio Build Tools** (Windows) - para compilar better-sqlite3
- **Python** 3.x (necessário para node-gyp)

### Instalando dependências de build no Windows

```powershell
# Opção 1: Via npm (recomendado)
npm install --global windows-build-tools

# Opção 2: Manualmente
# Instale o Visual Studio Build Tools: https://visualstudio.microsoft.com/visual-cpp-build-tools/
# Marque "Desenvolvimento para desktop com C++"
```

## Instalação

```bash
# Clone ou extraia o projeto
cd "c:/projetos/gestão de ativos de TI"

# Instale as dependências
npm install

# Se houver erro com better-sqlite3, rode:
npm rebuild better-sqlite3
```

## Executando em Desenvolvimento

```bash
# Inicia o Vite + Electron em modo dev
npm run electron:dev
```

O aplicativo abrirá automaticamente. As alterações no código serão recarregadas em tempo real.

## Build para Produção

```bash
# Build completo + empacotamento
npm run electron:build

# O instalador será gerado em: release/
```

### Saídas do Build

- `release/Gestão de Ativos TI Setup X.X.X.exe` - Instalador NSIS
- `release/Gestão de Ativos TI X.X.X.exe` - Versão portátil

## Estrutura do Projeto

```
gestão de ativos de TI/
├── electron/               # Código do processo principal Electron
│   ├── main.ts            # Entry point Electron
│   ├── preload.ts         # Bridge para o renderer
│   ├── database.ts        # Inicialização do SQLite
│   └── ipc-handlers.ts    # Handlers de IPC (API)
├── src/                   # Código do frontend React
│   ├── components/        # Componentes React
│   │   ├── forms/         # Formulários
│   │   └── ui/            # Componentes de UI
│   ├── hooks/             # React hooks (useApi, etc.)
│   ├── pages/             # Páginas da aplicação
│   ├── types/             # Tipos TypeScript
│   ├── utils/             # Funções utilitárias
│   ├── App.tsx            # Componente raiz
│   ├── main.tsx           # Entry point React
│   └── index.css          # Estilos globais
├── resources/             # Recursos (ícones, etc.)
├── data/                  # Banco de dados (gerado)
├── attachments/           # Anexos de arquivos
├── backups/               # Backups do sistema
└── release/               # Build de produção
```

## Funcionalidades

### Dashboard
- Cards com estatísticas principais
- Gráficos interativos (pizza, barras)
- Alertas e pendências
- Movimentações recentes

### Ativos
- Cadastro completo (tipo, marca, modelo, série, patrimônio)
- Status: Em Estoque, Em Uso, Manutenção, Baixado
- Filtros avançados
- Exportação Excel/CSV

### Colaboradores
- Dados pessoais e funcionais
- Vinculação com filial e centro de custo
- Histórico de ativos

### Movimentações
- Entrega, Devolução, Troca
- Manutenção e Retorno
- Baixa/Descarte
- Timeline completa

### Termos de Responsabilidade
- Templates customizáveis
- Geração automática de PDF
- Controle de assinaturas
- Status: Pendente, Assinado, Recusado

### Inventário
- Conferência por código de barras/serial
- Marcação de conferido
- Relatório de progresso por filial

### Importação CSV
- Formato SharePoint (separador `;`, encoding Latin1)
- Preview antes de importar
- Detecção de duplicidades
- Log detalhado

### Backup/Restore
- Backup completo (banco + anexos)
- Formato ZIP
- Restauração com confirmação

## Formato do CSV para Importação

O sistema espera um CSV com as seguintes características:
- **Separador:** `;` (ponto e vírgula)
- **Encoding:** Latin1/CP1252 (padrão do SharePoint)

### Colunas esperadas:

| Coluna | Obrigatório | Descrição |
|--------|-------------|-----------|
| NOME | Sim | Nome do colaborador |
| CPF | Sim | CPF do colaborador |
| CARGO | Não | Cargo do colaborador |
| FILIAL | Não | Código da filial |
| DESCRICAO FILIAL | Não | Nome da filial |
| CC | Não | Código do centro de custo |
| DESCRICAO CC | Não | Nome do centro de custo |
| TIPO | Sim | Tipo do ativo (Notebook, Desktop, etc) |
| MARCA | Não | Marca do ativo |
| MODELO | Não | Modelo do ativo |
| NÚMERO DE SÉRIE | Não | Número de série (único) |
| PATRIMONIO | Não | Número do patrimônio (único) |
| ACESSÓRIOS | Não | Lista de acessórios |
| ANO | Não | Ano de fabricação |
| TERMO ASSINADO | Não | SIM/NÃO |

## Locais dos Dados

No Windows, os dados são armazenados em:

```
C:\Users\[USUARIO]\AppData\Roaming\gestao-ativos-ti\
├── data/
│   └── gestao-ativos.db    # Banco de dados SQLite
├── attachments/            # Arquivos anexados
├── backups/                # Backups criados
└── templates/              # PDFs gerados
```

## Solução de Problemas

### Erro ao instalar dependências

```bash
# Limpar cache
npm cache clean --force

# Remover node_modules
rm -rf node_modules package-lock.json

# Reinstalar
npm install
```

### Erro com better-sqlite3

```bash
# Rebuildar para Electron
npm rebuild better-sqlite3 --runtime=electron --target=28.0.0 --dist-url=https://electronjs.org/headers
```

### Banco de dados corrompido

1. Feche o aplicativo
2. Restaure um backup anterior via menu Configurações > Backup
3. Ou delete o arquivo `.db` e reinicie (perderá os dados)

## Próximas Versões (Roadmap)

- [ ] Sincronização com SharePoint
- [ ] Integração com Active Directory
- [ ] Leitor de código de barras
- [ ] Notificações de vencimento de garantia
- [ ] Relatórios PDF avançados
- [ ] Multi-idioma

## Licença

MIT License - Livre para uso e modificação.

---

Desenvolvido com Electron + React + TypeScript
