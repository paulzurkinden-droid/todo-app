# API_SPEC.md — todo-app

## Base URL

```
http://localhost:4000/api
```

All requests and responses use `Content-Type: application/json`.

---

## Endpoints

### `GET /tasks`

Return all tasks, optionally filtered by status.

**Query parameters**

| Name     | Type                  | Required | Description                         |
|---------|-----------------------|----------|-------------------------------------|
| `status` | `"pending" \| "done"` | No       | Filter by status; omit for all tasks |

**Response `200 OK`**

```json
[
  {
    "id": 1,
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "status": "pending",
    "due_date": "2026-03-30",
    "created_at": "2026-03-25T10:00:00.000Z",
    "updated_at": "2026-03-25T10:00:00.000Z"
  }
]
```

---

### `GET /tasks/:id`

Return a single task by ID.

**Path parameters**

| Name | Type      | Description  |
|------|-----------|--------------|
| `id` | `integer` | Task ID      |

**Response `200 OK`**

```json
{
  "id": 1,
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "status": "pending",
  "due_date": "2026-03-30",
  "created_at": "2026-03-25T10:00:00.000Z",
  "updated_at": "2026-03-25T10:00:00.000Z"
}
```

**Response `404 Not Found`**

```json
{
  "error": {
    "code": "TASK_NOT_FOUND",
    "message": "Task with id 1 does not exist"
  }
}
```

---

### `POST /tasks`

Create a new task.

**Request body**

| Field         | Type      | Required | Constraints                        |
|--------------|-----------|----------|------------------------------------|
| `title`       | `string`  | **Yes**  | 1–255 characters                   |
| `description` | `string`  | No       | Max 2000 characters; defaults to `""` |
| `due_date`    | `string`  | No       | ISO 8601 date `YYYY-MM-DD`; nullable |

```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "due_date": "2026-03-30"
}
```

**Response `201 Created`**

Returns the newly created task object (same shape as `GET /tasks/:id`).

**Response `422 Unprocessable Entity`** (validation failure)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "title is required and must be between 1 and 255 characters",
    "fields": {
      "title": ["Required"]
    }
  }
}
```

---

### `PUT /tasks/:id`

Replace a task's fields. All updatable fields must be supplied (full update).

**Path parameters**

| Name | Type      | Description  |
|------|-----------|--------------|
| `id` | `integer` | Task ID      |

**Request body**

| Field         | Type                  | Required | Constraints                         |
|--------------|------------------------|----------|-------------------------------------|
| `title`       | `string`               | **Yes**  | 1–255 characters                    |
| `description` | `string`               | No       | Max 2000 characters                 |
| `status`      | `"pending" \| "done"` | **Yes**  | Must be one of the two values       |
| `due_date`    | `string \| null`       | No       | ISO 8601 date `YYYY-MM-DD`; nullable |

```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "status": "done",
  "due_date": "2026-03-30"
}
```

**Response `200 OK`**

Returns the updated task object.

**Response `404 Not Found`** — task does not exist  
**Response `422 Unprocessable Entity`** — validation failure (same shape as POST)

---

### `PATCH /tasks/:id/status`

Toggle or set a task's status only. Lightweight endpoint for the checkbox UI interaction.

**Path parameters**

| Name | Type      | Description  |
|------|-----------|--------------|
| `id` | `integer` | Task ID      |

**Request body**

| Field    | Type                  | Required | Description                |
|---------|-----------------------|----------|----------------------------|
| `status` | `"pending" \| "done"` | **Yes**  | New status for the task    |

```json
{ "status": "done" }
```

**Response `200 OK`**

Returns the updated task object.

**Response `404 Not Found`** — task does not exist

---

### `DELETE /tasks/:id`

Permanently delete a task.

**Path parameters**

| Name | Type      | Description  |
|------|-----------|--------------|
| `id` | `integer` | Task ID      |

**Response `204 No Content`**

Empty body on success.

**Response `404 Not Found`**

```json
{
  "error": {
    "code": "TASK_NOT_FOUND",
    "message": "Task with id 1 does not exist"
  }
}
```

---

## Error Code Reference

| Code                | HTTP Status | Description                              |
|--------------------|-------------|------------------------------------------|
| `TASK_NOT_FOUND`    | 404         | Task ID does not exist                   |
| `VALIDATION_ERROR`  | 422         | Request body failed schema validation    |
| `INTERNAL_ERROR`    | 500         | Unexpected server error                  |
