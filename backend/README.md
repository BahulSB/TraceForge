# TraceForge backend — IND06

## Run (Python 3.11+)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
$env:DEMO_MODE="true"   # PowerShell; omit on macOS/Linux or use export DEMO_MODE=true
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
Open http://127.0.0.1:8000/docs.

The database `traceforge.db` is created beside `main.py`; 100 batches and 300 stage records are seeded once.
The dataset is fictional and deterministic. The default demo HMAC secret is for local demos only.
