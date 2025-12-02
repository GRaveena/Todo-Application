const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')

const app = express()

app.use(express.json())

const pathDb = path.join(__dirname, 'todoApplication.db')
let database = null

const initializeDbAndServer = async () => {
  try {
    database = await open({
      filename: pathDb,
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log('Server is Listening at http://localhost:3000')
    })
  } catch (error) {
    console.log(`DB Error: ${error.message}`)
    process.exit(1)
  }
}

initializeDbAndServer()

const hasPriorityAndStatusProperties = reqQuery => {
  return reqQuery.priority !== undefined && reqQuery.status !== undefined
}

const hasPriorityProperty = reqQuery => {
  return reqQuery.priority !== undefined
}

const hasStatusProperty = reqQuery => {
  return reqQuery.status !== undefined
}

//API 1
app.get('/todos/', async (req, res) => {
  let data = null
  let getTodosQuery = ''

  const {search_q = '', priority, status} = req.query

  switch (true) {
    case hasPriorityAndStatusProperties(req.query):
      getTodosQuery = `
        SELECT
          *
        FROM
          todo 
        WHERE
          todo LIKE '%${search_q}%' AND 
          status = '${status}' AND 
          priority = '${priority}';`
      break

    case hasPriorityProperty(req.query):
      getTodosQuery = `
        SELECT
          *
        FROM
          todo 
        WHERE
          todo LIKE '%${search_q}%' AND
          priority = '${priority}';`
      break

    case hasStatusProperty(req.query):
      getTodosQuery = `
        SELECT
          *
        FROM
          todo 
        WHERE
          todo LIKE '%${search_q}%'
          AND status = '${status}';`
      break

    default:
      getTodosQuery = `
        SELECT
          *
        FROM
          todo 
        WHERE
          todo LIKE '%${search_q}%';`
  }

  data = await database.all(getTodosQuery)
  res.send(data)
})

//API 2
app.get('/todos/:todoId/', async (req, res) => {
  const {todoId} = req.params

  const getTodoQuery = `
    SELECT
      *
    FROM
      todo
    WHERE
      id = ${todoId};
  `

  const todo = await database.get(getTodoQuery)
  res.send(todo)
})

//API 3
app.post('/todos/', async (req, res) => {
  const {id, todo, priority, status} = req.body

  const addTodoQuery = `
    INSERT INTO todo (
      id, todo, priority, status
    )
    VALUES (
      ${id},
      '${todo}',
      '${priority}',
      '${status}'
    );
  `

  await database.run(addTodoQuery)
  res.send('Todo Successfully Added')
})

//API 3
app.put('/todos/:todoId/', async (req, res) => {
  const {todoId} = req.params

  let updateColumn = ''

  const requestBody = req.body

  switch (true) {
    case requestBody.status !== undefined:
      updateColumn = 'Status'
      break

    case requestBody.priority !== undefined:
      updateColumn = 'Priority'
      break

    case requestBody.todo !== undefined:
      updateColumn = 'Todo'
      break
  }

  const previousTodoQuery = `
    SELECT
      *
    FROM
      todo
    WHERE
      id = ${todoId}
  `

  const previousTodo = await database.get(previousTodoQuery)

  const {
    todo = previousTodo.todo,
    priority = previousTodo.priority,
    status = previousTodo.status,
  } = req.body

  const updateTodoQuery = `
    UPDATE
      todo
    SET
      todo = '${todo}',
      priority = '${priority}',
      status = '${status}'
    WHERE
      id = ${todoId};
  `

  await database.run(updateTodoQuery)
  res.send(`${updateColumn} Updated`)
})

//API 5
app.delete('/todos/:todoId/', async (req, res) => {
  const {todoId} = req.params

  const deleteTodoQuery = `
    DELETE FROM
      todo
    WHERE
      id = ${todoId};
  `

  await database.run(deleteTodoQuery)
  res.send('Todo Deleted')
})

module.exports = app
