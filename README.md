# Deposito Tamacon – Gestão de Estoque (FastAPI + React)

Aplicação fullstack para controle de estoque com movimentações (entrada/saída), resumo, chatbot assistido por IA e frontend em React.

- **Backend**: FastAPI, SQLAlchemy, JWT, MySQL, OpenRouter (IA)
- **Frontend**: React + TypeScript (Vite) + Tailwind + shadcn/ui
- **Infra**: Docker Compose com API, frontend e MySQL

## Sumário
- [Arquitetura](#arquitetura)
- [Pré-requisitos](#pré-requisitos)
- [Configuração de ambiente](#configuração-de-ambiente)
- [Execução com Docker](#execução-com-docker)
- [Execução local (alternativa)](#execução-local-alternativa)
- [Seed de dados](#seed-de-dados)
- [URLs úteis](#urls-úteis)
- [IA (OpenRouter)](#ia-openrouter)
- [Dicas e problemas comuns](#dicas-e-problemas-comuns)

## Arquitetura
- **Backend** (`:8000`): FastAPI + SQLAlchemy (MySQL), autenticação JWT, rotas de estoque, usuários e chatbot.
- **Frontend** (`:3000`): React + Vite; consumo do backend, dashboards, movimentações, chatbot.
- **Banco**: MySQL 8 (container `mysql`) ou instância externa (ajuste `.env` do backend).

## Pré-requisitos
- Docker Desktop 4.x+ e Docker Compose v2.
- Se rodar localmente (sem Docker): Node 20+ e npm, Python 3.11+, MySQL 8.

## Configuração de ambiente
1) Copie os exemplos de `.env`:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2) Ajuste `backend/.env` conforme o banco que vai usar:
   - **Usando o MySQL do Docker Compose**: coloque `DB_HOST=mysql`, `DB_USER=root`, `DB_PASSWORD=admin`, `DB_NAME=TamaconDB`, `DB_PORT=3306`.
   - **Usando MySQL externo**: aponte `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME` para sua instância (ex.: `host.docker.internal`, `root`/`admin`).
3) Configure a IA do OpenRouter (opcional): defina `AI_API_KEY`, `AI_MODEL=deepseek/deepseek-chat-v3-0324`, `AI_BASE_URL=https://openrouter.ai/api/v1`, `AI_HTTP_REFERER` (ex.: `http://localhost:3000`) e `AI_CLIENT_TITLE`.

## Execução com Docker
Na raiz do projeto:
```bash
docker compose up -d --build
```
Containers:
- `api` (FastAPI) na porta `8000`
- `frontend` (Nginx servindo o build) na porta `3000`
- `mysql` na porta `3307` (externa) → interna `3306`

> Se optar por MySQL externo, edite `backend/.env` e ignore o serviço `mysql` do compose.

## Execução local (alternativa)
- **Backend**:
  ```bash
  cd backend
  python -m venv .venv
  # Ative o venv (Windows: .venv\Scripts\activate | Linux/Mac: source .venv/bin/activate)
  pip install -r requirements.txt
  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
  ```
- **Frontend**:
  ```bash
  cd frontend
  npm install
  npm run dev -- --host --port 3000
  ```
Certifique-se de apontar `VITE_API_BASE_URL` para `http://localhost:8000`.

## Seed de dados
- O backend cria tabelas no startup e roda o seed de produtos (`app/scripts/seed_products.py`) automaticamente ao subir a API.
- Para rodar manualmente dentro do container:
  ```bash
  docker compose exec api python -m app.scripts.seed_products
  ```

## URLs úteis
- Frontend: http://localhost:3000
- API: http://localhost:8000
- Healthcheck: http://localhost:8000/health
- Chatbot: POST http://localhost:8000/chatbot/pergunta

## IA (OpenRouter)
- Defina `AI_API_KEY` no `backend/.env`.
- Use um `AI_HTTP_REFERER` coerente (ex.: `http://localhost:3000`) e um `AI_CLIENT_TITLE`.
- Erros do provedor retornam status 502 com detalhe; se a IA falhar, o chatbot responde com mensagem de indisponibilidade.

## Dicas e problemas comuns
- **Conexão DB**: alinhe as credenciais do `backend/.env` com o destino real (container `mysql` ou instância externa). Porta externa do compose: `3307`.
- **Scroll do chat**: já habilitado; ao adicionar mensagens, a lista rola automaticamente.
- **Logo**: definida em `/estoqueicon.ico` (pasta `frontend/public`).
- **Testes/build local**: `npm run build` (frontend) e `pytest` (se adicionar testes) no backend.
