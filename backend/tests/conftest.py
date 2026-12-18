"""Setup test: DB sementara HARUS diset sebelum modul app diimpor.

Kalau diset di dalam file test, modul test lain (yang diimpor lebih dulu saat
collection) sudah meng-cache `settings` lewat lru_cache — sehingga env var
tidak berpengaruh dan test memakai database nyata.
"""
import os
import tempfile

_db_path = os.path.join(tempfile.mkdtemp(prefix="jagobuzz-test-"), "test.db")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_db_path}"
os.environ["PAY_API_KEY"] = ""
os.environ["PAY_MOCK_MODE"] = "true"
os.environ["PAY_WEBHOOK_SECRET"] = "test-secret"
