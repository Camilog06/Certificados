Proyecto: Sistema de Certificados (React + FastAPI + MySQL)

Resumen
- Backend: FastAPI + SQLAlchemy + MySQL
- Frontend: React + Vite
- Base de datos: MySQL (XAMPP)

Puertos usados
- Backend API: 8000
- Frontend: 5173
- MySQL: 3306

Estructura
- backend/: API en Python
- frontend/: Aplicacion web en React

Requisitos previos
1. XAMPP con MySQL iniciado.
2. Python instalado.
3. Node.js y npm instalados.

IMPORTANTE: donde ejecutar cada comando
- Comandos de backend: ejecutar dentro de la carpeta backend
- Comandos de frontend: ejecutar dentro de la carpeta frontend

Arranque completo (orden recomendado)

1) Iniciar MySQL (XAMPP)
- Abre XAMPP Control Panel.
- Inicia el servicio MySQL.

2) Levantar backend (Terminal 1)
- Ir a carpeta backend:
	cd C:\Users\USER\Desktop\tareas\Proyecto Integrado I\backend

- (Opcional recomendado) crear entorno virtual una sola vez:
	python -m venv ..\.venv

- Activar entorno virtual:
	C:\Users\USER\Desktop\tareas\Proyecto Integrado I\.venv\Scripts\Activate.ps1

- Instalar dependencias:
	pip install -r requirements.txt

- Configurar variables de entorno:
	Copiar .env.example a .env y revisar DATABASE_URL.
	Ejemplo XAMPP root sin clave:
	DATABASE_URL=mysql+pymysql://root:@localhost:3306/certificados_db

- Iniciar API:
	python -m uvicorn app.main:app --reload --port 8000

3) Levantar frontend (Terminal 2)
- Ir a carpeta frontend:
	cd C:\Users\USER\Desktop\tareas\Proyecto Integrado I\frontend

- Instalar dependencias:
	npm install

- Iniciar app web:
	npm run dev

Validacion rapida
- Backend salud:
	http://127.0.0.1:8000/health
- Frontend:
	http://localhost:5173

Usuarios de prueba
- admin / Admin123*
- secretaria / Admin123*
- director / Admin123*

Diferencia de roles

1) admin
- Puede iniciar sesion.
- Puede listar estudiantes.
- Puede crear estudiantes.
- Puede editar estudiantes.
- Puede eliminar estudiantes.
- Puede emitir certificados.
- Puede consultar historial y descargar PDF.

2) administrativo (usuario: secretaria)
- Puede iniciar sesion.
- Puede listar estudiantes.
- Puede crear estudiantes.
- Puede editar estudiantes.
- No puede eliminar estudiantes.
- Puede emitir certificados.
- Puede consultar historial y descargar PDF.

3) director
- Puede iniciar sesion.
- Puede listar estudiantes (solo lectura).
- No puede crear, editar ni eliminar estudiantes.
- No puede emitir certificados.
- Puede consultar historial y descargar PDF.

Comandos utiles
- Detener backend/frontend: Ctrl + C en cada terminal.
- Si 8000 esta ocupado:
	netstat -ano | findstr :8000
	taskkill /PID <PID> /F

