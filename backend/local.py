"""Windows launcher for an isolated, user-local PostgreSQL instance."""

import os
import secrets
import subprocess
import sys
from pathlib import Path

from dotenv import load_dotenv

base = Path(__file__).resolve().parent
load_dotenv(base / ".env")
home = Path(os.environ["LOCALAPPDATA"]) / "TaskFlow"
bin_dir = Path(os.getenv("PG_BIN", "C:/Program Files/PostgreSQL/18/bin"))
cluster = home / "data"
port = "55438"


def pg(command, *args, check=False, **options):
    return subprocess.run([bin_dir / (command + ".exe"), *args], check=check, **options)


def start():
    import psycopg
    from psycopg import sql

    home.mkdir(exist_ok=True)
    config = home / ".env"
    if not config.exists():
        with config.open("x") as stream:
            stream.write(f"PG_ADMIN={secrets.token_hex(32)}\n")
            stream.write(f"PG_APP={secrets.token_hex(32)}\n")
            stream.write(f"JWT_SECRET={secrets.token_hex(48)}\n")
    load_dotenv(config)
    admin = os.environ.pop("PG_ADMIN")
    password = os.environ.pop("PG_APP")
    if not (cluster / "PG_VERSION").exists():
        temp = home / "init-password"
        try:
            temp.write_text(admin + "\n")
            pg(
                "initdb",
                "-D",
                cluster,
                "-U",
                "tf_admin",
                "-A",
                "scram-sha-256",
                "--pwfile",
                temp,
                "-E",
                "UTF8",
                "--locale=C",
                check=True,
            )
        finally:
            temp.unlink(missing_ok=True)
    if pg("pg_ctl", "-D", cluster, "status", capture_output=True).returncode:
        pg(
            "pg_ctl",
            "-D",
            cluster,
            "-l",
            home / "postgres.log",
            "-o",
            f"-h 127.0.0.1 -p {port}",
            "-w",
            "start",
            check=True,
        )
    with psycopg.connect(
        host="127.0.0.1",
        port=port,
        user="tf_admin",
        password=admin,
        dbname="postgres",
        autocommit=True,
    ) as db:
        if not db.execute("SELECT 1 FROM pg_roles WHERE rolname='tf_app'").fetchone():
            db.execute(
                sql.SQL("CREATE ROLE tf_app LOGIN PASSWORD {}").format(
                    sql.Literal(password)
                )
            )
        if not db.execute(
            "SELECT 1 FROM pg_database WHERE datname='taskflow'"
        ).fetchone():
            db.execute("CREATE DATABASE taskflow OWNER tf_app")
    os.environ["DATABASE_URL"] = (
        f"postgresql+psycopg://tf_app:{password}@127.0.0.1:{port}/taskflow"
    )


if __name__ == "__main__":
    if "--stop-db" in sys.argv:
        pg("pg_ctl", "-D", cluster, "stop", check=True)
        sys.exit()
    if not os.getenv("DATABASE_URL"):
        start()
    os.environ.setdefault("COOKIE_SECURE", "false")
    if "--db-only" not in sys.argv:
        import uvicorn

        uvicorn.run("main:app", host="127.0.0.1", port=8000)
