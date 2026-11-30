import re

TAMANHO_MINIMO = 8

OBVIAS = {
    "12345678",
    "123456789",
    "1234567890",
    "87654321",
    "senha123",
    "senha1234",
    "minhasenha",
    "password",
    "password1",
    "passw0rd",
    "qwerty123",
    "qwertyui",
    "asdfghjk",
    "abcd1234",
    "abc12345",
    "1q2w3e4r",
    "gerente123",
    "caixa123",
    "admin123",
    "administrador",
    "restaurante",
    "casagohan",
    "gohan123",
    "buffet123",
    "mudar123",
    "trocar123",
    "brasil123",
    "saopaulo",
    "flamengo",
    "corinthians",
    "palmeiras",
}

PALAVRAS_DA_CASA = ("casagohan", "casa gohan", "gohan", "buffet", "restaurante", "arujá", "aruja")

def _sem_acento(texto: str) -> str:
    return (
        texto.lower()
        .replace("á", "a")
        .replace("ã", "a")
        .replace("â", "a")
        .replace("é", "e")
        .replace("ê", "e")
        .replace("í", "i")
        .replace("ó", "o")
        .replace("ô", "o")
        .replace("õ", "o")
        .replace("ú", "u")
        .replace("ç", "c")
    )

def _sequencial(senha: str) -> bool:
    if not senha.isdigit() or len(senha) < 4:
        return False
    passos = {ord(b) - ord(a) for a, b in zip(senha, senha[1:])}
    return passos in ({1}, {-1})

def motivo_de_recusa(senha: str, email: str | None = None) -> str | None:
    limpa = _sem_acento(senha.strip())

    if len(senha) < TAMANHO_MINIMO:
        return f"A senha precisa ter pelo menos {TAMANHO_MINIMO} caracteres."
    if len(set(limpa)) <= 2:
        return "Essa senha repete sempre os mesmos caracteres. Escolha outra."
    if _sequencial(limpa):
        return "Essa senha e uma sequencia de numeros. Escolha outra."
    if limpa in OBVIAS:
        return "Essa senha e das mais usadas no mundo e seria descoberta rapido. Escolha outra."
    if re.sub(r"[^a-z]", "", limpa) in OBVIAS:
        return "Essa senha e das mais usadas no mundo e seria descoberta rapido. Escolha outra."
    for palavra in PALAVRAS_DA_CASA:
        if palavra in limpa:
            return "A senha nao pode ter o nome do restaurante. Qualquer um tentaria isso primeiro."
    if email:
        usuario = _sem_acento(email.split("@")[0])
        if len(usuario) >= 3 and usuario in limpa:
            return "A senha nao pode conter o seu e-mail. Escolha outra."
    return None
