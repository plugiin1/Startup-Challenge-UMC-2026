from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import (
    auth,
    caixa,
    comandas,
    config,
    estoque,
    privacidade,
    produtos,
    relatorios,
)

app = FastAPI(
    docs_url="/docs" if settings.DOCS_ABERTOS else None,
    redoc_url="/redoc" if settings.DOCS_ABERTOS else None,
    title="Gestao de Restaurante - API",
    description=(
        "Comandas digitais, pedidos direto para a cozinha, controle de estoque "
        "com baixa automatica e fechamento de caixa."
    ),
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CABECALHOS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
}

@app.middleware("http")
async def cabecalhos_de_seguranca(request, call_next):
    resposta = await call_next(request)
    for chave, valor in CABECALHOS.items():
        resposta.headers.setdefault(chave, valor)
    return resposta

app.include_router(auth.router)
app.include_router(produtos.router)
app.include_router(comandas.router)
app.include_router(estoque.router)
app.include_router(caixa.router)
app.include_router(config.router)
app.include_router(relatorios.router)
app.include_router(privacidade.router)

@app.get("/health", tags=["infra"])
def health() -> dict[str, str]:
    return {"status": "ok"}
