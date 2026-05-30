from pydantic import BaseModel
from app.schemas.usuario import UsuarioRespuesta


class Token(BaseModel):
    access_token: str
    token_type: str
    usuario: UsuarioRespuesta


class TokenData(BaseModel):
    usuario_id: int = None