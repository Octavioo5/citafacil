# Guía de Linear (para quien no lo ha usado)

Linear es el tablero donde vive el proyecto. Todo lo que se califica —tickets, revisión,
decisiones— queda ahí con fecha y autor.

---

## 1. Crear la cuenta y el espacio (10 min)

1. Entrar a `https://linear.app` → **Sign up** con correo.
2. Nombre del espacio de trabajo: `CitaFácil`.
3. Invitar a la pareja: **Settings → Members → Invite**.
4. Plan **Free** (alcanza de sobra).

## 2. Crear el proyecto

- **Projects → New project** → nombre `CitaFácil`.
- Resumen: «Reservas de citas para Salón Aurora».
- Lead: quien sea líder técnico ese sprint.

## 3. Crear las etiquetas

**Settings → Teams → Labels** (o desde cualquier issue, `L`):

`analisis` · `diseno` · `desarrollo` · `pruebas` · `implementacion` · `cambio`

Sirven para filtrar por fase en la demo: «muéstrame solo lo de pruebas».

## 4. Cargar las 19 tareas

**Opción A — pedírselo a Hermes (recomendada, y es evidencia):**
usar el prompt 1 de `prompts/hermes.md`. Hermes lee `backlog/BACKLOG.md` y crea todo.

**Opción B — importar el CSV:**
**Settings → Import → CSV** y subir `backlog/linear-import.csv`. Linear pide mapear
columnas; aceptar los nombres tal cual.

**Opción C — a mano:** copiar de `backlog/BACKLOG.md`. Tarda ~30 min; no lo recomiendo.

## 5. Estados del flujo

En **Settings → Teams → Workflow** verificar que existan:

```
Backlog → Todo → In Progress → In Review → Done
```

Si no existe **In Review**, crearlo. Es el estado que demuestra la revisión humana.

## 6. Sprints (ciclos)

- **Settings → Teams → Cycles** → activar.
- Crear `Sprint 1` (día 3) y `Sprint 2` (día 4).
- Arrastrar CF-05 a CF-08 al Sprint 1; CF-09 a CF-12 al Sprint 2.

## 7. Cómo se usa a diario

| Momento | Acción |
|---|---|
| Al empezar | Mover el ticket a **In Progress** y comentar el prompt que se le dará a Hermes |
| Al terminar Hermes | Pegar en el ticket la salida de `npm test`, los archivos tocados y el commit |
| Revisión | Pasar a **In Review**, llenar `docs/plantillas/revision-codigo.md`, comentar |
| Si falla | Regresar a **In Progress** con el motivo concreto |
| Si pasa | **Done** + comentario de aceptación del cliente |

## 8. Trucos para la evidencia

- Adjuntar capturas directo en el comentario del issue.
- Usar `@` para mencionar a la pareja: queda registrado quién pidió y quién aprobó.
- Cada issue debe tener **al menos 3 comentarios**: prompt, resultado y revisión.
- En la demo, abrir un issue y mostrar el hilo completo: eso vale más que 10 diapositivas.

## 9. Errores comunes

| Error | Por qué duele |
|---|---|
| Mover todo a Done sin revisar | Se nota en la demo y contradice el ejercicio |
| Tickets gigantes («hacer la app») | No se pueden revisar ni estimar |
| Comentar solo «ok» | No demuestra revisión; hay que decir qué se probó |
| No usar etiquetas ni ciclos | El tablero se ve desordenado y no se puede filtrar por fase |
