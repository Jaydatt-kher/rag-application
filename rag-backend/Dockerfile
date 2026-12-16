FROM python:3.11-slim-bookworm

ENV PYTHONUNBUFFERED=1 \
    ANONYMIZED_TELEMETRY=false

WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch==2.8.0 \
    && python -m pip install --no-cache-dir -r requirements.txt \
    && useradd --create-home app \
    && chown app:app /app

COPY main.py file_loader.py rag_logic.py utils.py ./
USER app
EXPOSE 8080
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}"]
