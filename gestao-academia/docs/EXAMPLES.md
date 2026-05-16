# New Gym — exemplos de API (curl)

Base URL: `http://localhost:3334`

## Health

```bash
curl http://localhost:3334/health
```

## Níveis de acesso

Listar:

```bash
curl http://localhost:3334/niveis-acesso
```

Criar:

```bash
curl -X POST http://localhost:3334/niveis-acesso ^
  -H "Content-Type: application/json" ^
  -d "{\"descricao\":\"premium\"}"
```

## Planos

Criar plano:

```bash
curl -X POST http://localhost:3334/planos ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"Plano Gold\",\"mensalidade\":129.9,\"codnivelfk\":2}"
```

Listar:

```bash
curl http://localhost:3334/planos
```

## Alunos

Criar:

```bash
curl -X POST http://localhost:3334/alunos ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"Ana\",\"cpf\":\"12345678901\",\"datanasc\":\"2000-01-10\",\"codplanofk\":1}"
```

Listar:

```bash
curl http://localhost:3334/alunos
```

## Instrutores

Criar:

```bash
curl -X POST http://localhost:3334/instrutores ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"Carlos Silva\",\"cref\":\"CREF-12345-G\"}"
```

Listar:

```bash
curl http://localhost:3334/instrutores
```

## Treinos

Criar:

```bash
curl -X POST http://localhost:3334/treinos ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"treino-A\",\"objetivo\":\"hipertrofia\",\"codinstrutorfk\":1}"
```

Listar:

```bash
curl http://localhost:3334/treinos
```

## Exercícios

Criar:

```bash
curl -X POST http://localhost:3334/exercicios ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"Supino reto\",\"grupomuscular\":\"peito\"}"
```

Listar:

```bash
curl http://localhost:3334/exercicios
```

## Avaliações físicas

Criar:

```bash
curl -X POST http://localhost:3334/avaliacoes-fisicas ^
  -H "Content-Type: application/json" ^
  -d "{\"peso\":72.5,\"bfpercentual\":18.2,\"codalunofk\":1,\"dataavaliacao\":\"2026-04-16\"}"
```

Listar:

```bash
curl http://localhost:3334/avaliacoes-fisicas
```

## Equipamentos

Criar:

```bash
curl -X POST http://localhost:3334/equipamentos ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"Esteira\",\"datamanutencao\":\"2026-05-01\"}"
```

Listar:

```bash
curl http://localhost:3334/equipamentos
```

## Modalidades

Criar:

```bash
curl -X POST http://localhost:3334/modalidades ^
  -H "Content-Type: application/json" ^
  -d "{\"nome\":\"crossfit\"}"
```

Listar:

```bash
curl http://localhost:3334/modalidades
```

## Turmas

Criar:

```bash
curl -X POST http://localhost:3334/turmas ^
  -H "Content-Type: application/json" ^
  -d "{\"horario\":\"Seg-Qua-Sex 07:00\",\"vagas\":20,\"codmodalidadefk\":1}"
```

Listar:

```bash
curl http://localhost:3334/turmas
```

## N:N — TreinoExercicio

Adicionar exercício no treino:

```bash
curl -X POST http://localhost:3334/treinos/1/exercicios ^
  -H "Content-Type: application/json" ^
  -d "{\"codexerciciofk\":1,\"series\":4,\"repeticoes\":10}"
```

Listar exercícios do treino:

```bash
curl http://localhost:3334/treinos/1/exercicios
```

Atualizar séries/repetições:

```bash
curl -X PATCH http://localhost:3334/treinos/1/exercicios/1 ^
  -H "Content-Type: application/json" ^
  -d "{\"series\":5,\"repeticoes\":8}"
```

Remover vínculo:

```bash
curl -X DELETE http://localhost:3334/treinos/1/exercicios/1
```

## N:N — TurmaAlunos

Matricular aluno:

```bash
curl -X POST http://localhost:3334/turmas/1/alunos ^
  -H "Content-Type: application/json" ^
  -d "{\"codalunofk\":1,\"datamatricula\":\"2026-04-16\"}"
```

Listar alunos da turma:

```bash
curl http://localhost:3334/turmas/1/alunos
```

Remover matrícula:

```bash
curl -X DELETE http://localhost:3334/turmas/1/alunos/1
```

## Relatórios (opcional)

- Alunos por turma (com total e vagas):

```bash
curl http://localhost:3334/relatorios/turmas/1
```

- Treinos por instrutor (com lista de treinos):

```bash
curl http://localhost:3334/relatorios/instrutores/1/treinos
```

