# Учебный Demo API «Задачи»

Четыре реализации одного учебного HTTP API для работы с задачами в API Playground.
Выберите одну реализацию и выполняйте команды из корня репозитория Demo API.
Сервис доступен на **http://localhost:5088**. Задачи хранятся в памяти и при
перезапуске восстанавливаются из [fixtures.json](fixtures.json).

## C#

Требуется .NET SDK 10. Реализация использует контроллеры ASP.NET Core.

```sh
dotnet run --project csharp
```

Чтобы поменять адрес Playground по умолчанию, измените поле `AllowedOrigin`
в секции `DemoApi`. [csharp/appsettings.json](csharp/appsettings.json)

## Python

Требуется Python 3.13 или новее. FastAPI и Uvicorn устанавливаются в
виртуальное окружение `.venv`.

**Windows (PowerShell)**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r python/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir python --port 5088
```

**Linux и macOS**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r python/requirements.txt
.venv/bin/python -m uvicorn main:app --app-dir python --port 5088
```

Чтобы поменять адрес Playground по умолчанию, замените `http://localhost:8080`
в обоих вызовах `os.getenv("DEMO_ALLOWED_ORIGIN", ...)`. Один настраивает
CORS, второй добавляет CORS-заголовок в ответ `401`. [python/main.py](python/main.py)

## Node.js

Требуется Node.js 24. Команда `npm ci` устанавливает Express и остальные
зависимости по `package-lock.json`. Node.js запускает `main.ts` напрямую.

```sh
npm --prefix node ci
npm --prefix node start
```

Чтобы поменять адрес Playground по умолчанию, измените значение после
`process.env.DEMO_ALLOWED_ORIGIN ??` в объявлении `origin`. [node/main.ts](node/main.ts)

## Go

Требуется Go 1.24 или новее. Запускайте сервис из каталога `go`, откуда он
читает начальные данные по пути `../fixtures.json`.

```sh
cd go
go run .
```

Чтобы поменять адрес Playground по умолчанию, измените присваивание `origin`
в блоке `if origin == ""` после чтения `DEMO_ALLOWED_ORIGIN`. [go/main.go](go/main.go)

## Запуск в Docker

Выполните команды из корня репозитория. Замените `{your_language}` на
`csharp`, `python`, `node` или `go`.

```text
docker build -f {your_language}/Dockerfile -t tasks-demo .
docker run --rm --name tasks-demo -p 127.0.0.1:5088:5088 tasks-demo
```

Чтобы освободить порт для другой реализации, остановите текущий процесс
через Ctrl+C или выполните `docker stop tasks-demo` для контейнера.

## Подключение к API Playground

1. Импортируйте [openapi.yaml](openapi.yaml) в Playground. После подтверждения
   импорта в коллекции появятся запросы для получения и создания задач.
2. Укажите учебный Bearer-токен `tasks-demo-token` в поле авторизации запроса
   или в поле токена урока.
3. Отправьте `GET /tasks`, чтобы проверить подключение.

По умолчанию API разрешает запросы из Playground на `http://localhost:8080`.
Указывайте полный адрес интерфейса со схемой и портом, если он задан,
например `http://192.168.1.20:8080`. Переменная окружения
`DEMO_ALLOWED_ORIGIN` имеет приоритет над адресом по умолчанию в файле
выбранной реализации. Для контейнера добавьте, например,
`-e DEMO_ALLOWED_ORIGIN=https://playground.example.com` перед именем образа
в команде `docker run`. Если браузер запросит доступ к локальной сети,
разрешите его, чтобы опубликованный Playground мог обратиться к Demo API
на вашем компьютере.

## Проверка API

Для проверки любой запущенной реализации выполните команду из корня
репозитория в отдельном терминале с Node.js 24.

```sh
node --test contract.test.mjs
```

Если API запущен по другому адресу, задайте переменную `DEMO_TEST_URL`.
При изменении разрешённого адреса Playground передайте тестам то же значение
`DEMO_ALLOWED_ORIGIN`, которое использует сервис.
