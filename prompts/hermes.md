# Prompts para Hermes

> Copiar y pegar. La regla: **cada prompt cita el ticket y sus criterios**, pide una sola
> cosa y exige evidencia. Si el prompt es vago, la IA inventa; si es preciso, obedece.

---

## 0 · Preparación (una sola vez)

Abrir una terminal **en la carpeta del proyecto**:

```powershell
cd C:\Users\Octav\Documents\reservas-citas
hermes --tui
```

Dentro de Hermes:

```
Conecta Linear. Cuando lo tengas, muéstrame la lista de herramientas de Linear
disponibles y confirma con qué cuenta estoy trabajando.
```

> Si pide autorización, se abre el navegador y se acepta. Esa pantalla es la evidencia E-02.

---

## 1 · Crear el tablero (día 1)

```
Lee el archivo backlog/BACKLOG.md de este proyecto.

1. Crea en Linear el proyecto "CitaFácil" con la descripción del archivo.
2. Crea una issue por cada tarea CF-01 a CF-19, con su título, descripción y
   criterios de aceptación tal como están escritos.
3. Asigna prioridad y estimación según la tabla.
4. Pon las etiquetas: analisis, diseno, desarrollo, pruebas, implementacion, cambio.
5. No inventes tareas nuevas ni cambies el texto de los criterios.

Al terminar, dime cuántas issues creaste y el enlace al proyecto.
```

**Revisión humana:** abrir Linear y comprobar que son 19 y que los criterios están completos.

---

## 2 · Implementar un ticket (el prompt que más se usa)

```
Trabaja el ticket CF-07 de Linear ("Reservar sin traslapes").

Contexto:
- Lee docs/01-ANALISIS.md (US-03) y docs/02-DISENO.md (reglas 1–8 y contrato de API).
- El stack ya está decidido: React + Vite + TypeScript, Express + node:sqlite, zod.
- No cambies la arquitectura ni agregues dependencias sin pedirme permiso.

Alcance:
- Implementa ÚNICAMENTE lo que pide el ticket y sus criterios de aceptación.
- La validación de traslapes va en el servidor, dentro de una transacción.
- Si el horario se ocupó, responde 409 con el código HORARIO_OCUPADO y horas alternas.

Antes de terminar:
1. Crea la rama feature/CF-07-reserva.
2. Escribe pruebas para CP-01 a CP-07 y CP-14.
3. Corre `npm test` y `npm run build`; pega la salida completa.
4. Escribe un comentario en el ticket de Linear con: qué hiciste, qué probaste,
   qué archivos tocaste y qué dudas quedan.
5. NO hagas merge a main. Espera mi revisión.

Si algo del ticket es ambiguo, pregúntame antes de decidir.
```

---

## 3 · Corregir según la revisión

```
Revisé tu trabajo del ticket CF-07 y encontré esto:

[pegar el comentario de revisión, textual]

Corrige exactamente eso, sin tocar lo demás. Explica la causa del error, agrega o
ajusta la prueba que lo habría detectado, corre `npm test` y actualiza el ticket con
la evidencia. Sigue en la misma rama.
```

---

## 4 · Escribir las pruebas (fase 4)

```
Lee docs/04-PRUEBAS.md y el código actual.

Implementa las pruebas CP-01 a CP-16 con node:test y supertest, usando una base
temporal por prueba (no la base de desarrollo).

Requisitos:
- Cada caso debe fallar si se quita la validación que prueba (compruébalo con uno).
- Nombres en español: "rechaza traslape parcial al inicio".
- `npm test` debe terminar en verde y mostrar 16 pruebas.

Entrégame la salida y una tabla de caso → archivo → resultado.
```

---

## 5 · Corregir un bug encontrado al probar

```
Bug B-01: un tinte de 90 min a las 10:00 no bloquea las 11:00; solo se compara la
hora de inicio.

1. Reproduce el bug con una prueba que falle (CP-03).
2. Corrige comparando intervalos [inicio, fin), no horas sueltas.
3. Verifica que CP-07 (citas contiguas) siga pasando: no queremos bloquear de más.
4. Explica en el ticket por qué pasó y cómo se evita que vuelva.
```

---

## 6 · Desplegar

```
Prepara el despliegue de producción:

1. Revisa que `npm run build` y `npm test` pasen.
2. Deja `npm start` sirviendo API + dist en un solo puerto.
3. Crea `.env.example` con ADMIN_TOKEN y PORT (sin valores reales).
4. Escribe en docs/05-IMPLEMENTACION.md los pasos exactos que ejecutaste.
5. No subas el `.db` ni el `.env` al repositorio.

Dame la lista de comprobación para verificar en producción, con la URL de cada prueba.
```

---

## Reglas para dirigir a Hermes

1. **Un ticket por prompt.** «Hazme todo» produce código que nadie revisa.
2. **Cita el documento**, no la memoria: `docs/02-DISENO.md`, regla 4.
3. **Pide la salida de los comandos**, no «ya quedó».
4. **Prohíbe el merge**: la decisión es humana.
5. **Si se desvía**, no discutas: acota («solo el endpoint, sin interfaz») y vuelve.
6. **Guarda cada prompt y respuesta** en el ticket: es la evidencia de que la IA trabajó.
