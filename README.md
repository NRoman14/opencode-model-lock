# Modelo estable para OpenCode

Conserva proveedor, modelo y nivel de razonamiento al cambiar de agente principal en la interfaz de terminal.

## Características

- Persistencia de la selección actual durante la alternancia entre agentes principales.
- Respeto de las elecciones manuales posteriores de modelo o razonamiento.
- Aplicación en Inicio y dentro de una sesión, sin modificar la configuración de agentes.
- Restauración del comportamiento nativo al desactivar el plugin.

## Requisitos

- OpenCode **2.6.4**.
- Node.js 24 o posterior para las pruebas de lógica; Node.js 26.4 o posterior para el runtime Node de OpenTUI.
- Bun 1.3.14 o posterior para el runtime de terminal y sus pruebas.

## Instalación

Desde la raíz del repositorio:

```sh
npm ci
```

Añade la ruta absoluta del repositorio a la lista `plugins` de `cli.json` en el directorio de configuración de OpenCode, sin sustituir las entradas existentes:

```json
{
  "plugins": [
    {
      "package": "C:/plugins/modelo-estable"
    }
  ]
}
```

Sustituye la ruta del ejemplo por la ubicación real y reinicia OpenCode. La extensión puede activarse o desactivarse desde `/plugins`.

## Uso

| Control | Acción |
| --- | --- |
| `/modelo-estable` | Consultar el estado del adaptador y la selección actual. |

## Funcionamiento

El adaptador interviene en los cambios de agente de la TUI que pasan por `agent.set` y `agent.move`. Captura la selección previa y la aplica al nuevo agente dentro de la misma actualización reactiva. No carga modelos ni envía mensajes.

## Compatibilidad y límites

Utiliza estructuras internas del proveedor Local de Solid y rechaza versiones distintas de OpenCode 2.6.4. No cambia los modelos de subagentes, las operaciones directas de clientes externos ni la selección restaurada al abrir otra conversación.

## Desarrollo

```sh
npm test
npm run typecheck
```

Las pruebas de lógica no sustituyen la comprobación interactiva en OpenCode. Cualquier cambio en adaptadores internos requiere verificar la versión del host y el ciclo de activación y descarga.
