FROM python:3.13-slim
WORKDIR /app
COPY python/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY fixtures.json .
COPY python/main.py python/main.py
CMD ["python", "-m", "uvicorn", "main:app", "--app-dir", "python", "--host", "0.0.0.0", "--port", "5088"]
