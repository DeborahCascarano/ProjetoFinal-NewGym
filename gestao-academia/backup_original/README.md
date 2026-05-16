# New Gym (API + SQLite)

Projeto independente (fictício) com API REST para gestão de uma academia.

## Stack

- Node.js + Express
- SQLite (arquivo local `data.sqlite`)

## Como rodar

No Windows (PowerShell):

```bash
cd gestao-academia
npm install
npm run dev
```

Servidor padrão: `http://localhost:3334`

Frontend simples:

- `http://localhost:3334/app`

## Documentação de requisições (curl)

Veja exemplos completos em `docs/EXAMPLES.md`.

## Entidades (schema)

- `equipamentos` { `codequipamento`, `nome`, `datamanutencao` }
- `niveisacesso` { `codnivel`, `descricao` (comum/premium) }
- `planos` { `codplano`, `nome`, `mensalidade`, `codnivelfk` }
- `alunos` { `codaluno`, `nome`, `cpf`, `datanasc`, `codplanofk` }
- `instrutores` { `codinstrutor`, `nome`, `cref` }
- `treinos` { `codtreino`, `nome` (treino-A), `objetivo`, `codinstrutorfk` }
- `exercicios` { `codexercicio`, `nome`, `grupomuscular` }
- `avaliacoesfisicas` { `codavaliacao`, `peso`, `bfpercentual`, `codalunofk`, `dataavaliacao` }
- `modalidades` { `codmodalidade`, `nome` (crossfit/natacao) }
- `turmas` { `codturma`, `horario`, `vagas`, `codmodalidadefk` }
- `treinoexercicio` (N:N) { `codtreinofk`, `codexerciciofk`, `series`, `repeticoes` }
- `turmaalunos` (N:N) { `codturmafk`, `codalunofk`, `datamatricula` }

## Rotas

Todas seguem o padrão:

- `GET /<recurso>`
- `GET /<recurso>/:id`
- `POST /<recurso>`
- `PATCH /<recurso>/:id`
- `DELETE /<recurso>/:id`

Recursos:

- `/equipamentos`
- `/niveis-acesso`
- `/planos`
- `/alunos`
- `/instrutores`
- `/treinos`
- `/exercicios`
- `/avaliacoes-fisicas`
- `/modalidades`
- `/turmas`
- `/treinos/:codtreino/exercicios` (relacionamento N:N)
- `/turmas/:codturma/alunos` (relacionamento N:N)

## Exemplos rápidos

Criar aluno:

```bash
curl -X POST http://localhost:3334/alunos ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"Ana\",\"cpf\":\"12345678901\",\"datanasc\":\"2000-01-10\",\"codplanofk\":1}"
```

## Como abrir o New Gym (passo a passo)

1) Abra um terminal no Windows (PowerShell)

2) Vá até a pasta do projeto:

```bash
cd "c:\Users\glauc\OneDrive\Desktop\POUPEAQUI\gestao-academia"
```

3) Instale as dependências (uma vez):

```bash
npm install
```

4) Inicie o servidor:

```bash
npm run dev
```

5) Confirme que está rodando:

- Abra no navegador: `http://localhost:3334/health`

