# Sistema de Certificados

Aplicacion web para la gestion de estudiantes y emision de certificados.

## Stack
- Backend: FastAPI + SQLAlchemy + MySQL
- Frontend: React + Vite

## Estructura
- `backend/`: API en Python
- `frontend/`: Aplicacion web en React

## Requisitos previos
1. Python 3.11+
2. Node.js 18+
3. MySQL en ejecucion (por ejemplo con XAMPP)

## Configuracion
### 1) Backend
```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edita `backend/.env` con tu conexion de MySQL. Ejemplo:

```env
DATABASE_URL=mysql+pymysql://root:@localhost:3306/certificados_db
APP_ENV=development
```

Inicia el backend:

```powershell
python -m uvicorn app.main:app --reload --port 8000
```

### 2) Frontend
En otra terminal:

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

## URLs
- Backend: http://127.0.0.1:8000
- Health check: http://127.0.0.1:8000/health
- Frontend: http://localhost:5173

## Usuarios de prueba
- admin / Admin123*
- secretaria / Admin123*
- director / Admin123*

## Subir a GitHub
Desde la raiz del proyecto:

```powershell
git init
git add .
git commit -m "Primer commit: sistema de certificados"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
```

Si ya habias subido archivos locales por error, limpia el indice y vuelve a agregar:

```powershell
git rm -r --cached .
git add .
git commit -m "Limpia archivos locales y aplica gitignore"
git push
```
