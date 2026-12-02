"""Consistent SQLite backup to stdout; run with docker compose exec -T (Linux)."""
import os
import shutil
import sqlite3
import sys
import tempfile
from contextlib import closing
from pathlib import Path
from server.saves import data_directory


def backup(source: Path, destination: Path):
    if not source.is_file():
        raise FileNotFoundError('Cloud-save database does not exist')
    # Exclusive creation protects against accidentally replacing an earlier backup.
    fd = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    os.close(fd)
    try:
        with closing(sqlite3.connect(source.resolve().as_uri() + '?mode=ro', uri=True, timeout=5)) as src:
            with closing(sqlite3.connect(destination, timeout=5)) as dst:
                src.backup(dst)
                if dst.execute('PRAGMA quick_check').fetchall() != [('ok',)]:
                    raise RuntimeError('SQLite backup verification failed')
                dst.execute('SELECT count(*) FROM saves').fetchone()
    except BaseException:
        destination.unlink(missing_ok=True)
        raise


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='rf-backup-') as directory:
        path = Path(directory) / 'guest_saves.sqlite3'
        backup(data_directory() / 'guest_saves.sqlite3', path)
        with path.open('rb') as stream:
            shutil.copyfileobj(stream, sys.stdout.buffer)
