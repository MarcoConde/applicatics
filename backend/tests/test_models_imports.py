from app.database import SessionLocal
from app.models.usuario import Usuario


def test_usuario_model_can_be_queried():
    db = SessionLocal()
    try:
        count = db.query(Usuario).count()
        assert count >= 1
    finally:
        db.close()
