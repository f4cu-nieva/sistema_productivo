# Sistema Productivo

App personal de productividad hecha con **React + Vite + Firebase Realtime Database**.

## Secciones

- **Inicio**: resumen del día, nivel y XP, racha, logros, horas de estudio, hábitos de hoy, próximas tareas, parciales y metas.
- **Pomodoro**: timer con foco y descanso configurables; cada pomodoro suma horas de estudio a la materia elegida. Mantiene la pantalla encendida mientras corre.
- **Hábitos**: vista semanal para tildar, gráfico por día, tablero del mes con frecuencia semanal, resumen por semana y progreso por hábito.
- **Metas**: metas por etapas o de ahorro (conectadas con "Mis ahorros").
- **Tareas**: tablero Kanban con categorías y prioridad.
- **Facultad**: materias, clases con estado y parciales con cuenta regresiva.
- **Finanzas**: cada mes por separado, gastos fijos, categorías, meta de ahorro, saldo total editable y plata apartada.
- **Revisión semanal**: accesible desde la barra lateral.

Incluye **modo oscuro** (se guarda en Firebase) y es **instalable como app (PWA)** con `vite-plugin-pwa`.

## Estructura

```
src/
  App.jsx            estado global, carga/guardado en Firebase y acciones
  firebase.js        conexión a Firebase
  lib/util.js        fechas, formatos y catálogos
  lib/progreso.js    XP, niveles, rachas y logros (calculados a partir de los datos)
  components/        Sidebar, Ring, Fuego
  pages/             una pantalla por sección
```

## Correr en local

```bash
npm install
npm run dev
```
