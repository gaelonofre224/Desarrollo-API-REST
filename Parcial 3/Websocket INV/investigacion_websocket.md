
## ¿Qué es el protocolo WebSocket?

**WebSocket** es un protocolo de comunicación de red estandarizado por el Grupo de Trabajo de Ingeniería de Internet (IETF) mediante el documento **RFC 6455** (Fette & Melnikov, 2011). Su propósito principal es establecer un canal de comunicación **bidireccional y simultáneo (*full-duplex*)** entre un cliente y un servidor remoto sobre una única conexión **TCP persistente**.

En el modelo clásico de HTTP utilizado por las APIs REST, toda interacción sigue un esquema estrictamente *half-duplex* de petición y respuesta: el cliente solicita un recurso y el servidor responde. Para simular actualizaciones en tiempo real bajo HTTP tradicional se recurría a técnicas costosas como el *short polling* o el *long polling*, las cuales generan alta latencia y desperdicio de ancho de banda debido al envío repetitivo de cabeceras.

WebSocket resuelve esta limitación permitiendo que tanto el cliente como el servidor envíen mensajes de manera independiente en cualquier instante, reduciendo drásticamente la sobrecarga de red. Para identificar sus puntos de conexión, la especificación define dos esquemas de URI propios:

* **`ws://`** — Conexión WebSocket estándar sin cifrar, que opera por defecto sobre el puerto TCP `80`.
* **`wss://`** — Conexión WebSocket segura cifrada mediante TLS/SSL (equivalente a HTTPS), que opera por defecto sobre el puerto TCP `443` y garantiza confidencialidad e integridad de los datos.


## ¿Cómo funciona WebSocket? Ciclo de vida de la conexión

Aunque WebSocket es un protocolo independiente situado en la capa de aplicación del modelo TCP/IP, fue diseñado para ser compatible con la infraestructura web existente (proxies, balanceadores de carga y cortafuegos). Su ciclo operativo se desarrolla en cuatro fases secuenciales:

### Fase 1: Saludo de apertura (*Opening Handshake*)
Toda sesión WebSocket inicia mediante una petición HTTP/1.1 convencional enviada por el cliente. En ella se incluyen las cabeceras `Upgrade: websocket` y `Connection: Upgrade` para solicitar la transición de protocolo, además de una clave aleatoria de 16 bytes codificada en Base64 (`Sec-WebSocket-Key`):

```http
GET /canal-tiempo-real HTTP/1.1
Host: api.ejemplo.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://aplicacion.ejemplo.com
```

Si el servidor acepta la actualización, concatena el valor de `Sec-WebSocket-Key` con el identificador único global (GUID) definido en el estándar (`258EAFA5-E914-47DA-95CA-C5AB0DC85B11`), calcula su resumen criptográfico SHA-1 en Base64 y responde con el código de estado HTTP **`101 Switching Protocols`**:

```http
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

A partir de ese momento, HTTP deja de regir la comunicación y el socket TCP subyacente queda abierto como un túnel bidireccional continuo.

### Fase 2: Transferencia de datos mediante tramas (*Data Framing*)
Una vez completado el *handshake*, la información viaja encapsulada en unidades binarias ligeras denominadas **tramas (*frames*)**. A diferencia de HTTP, donde cada intercambio incluye cientos de bytes de metadatos textuales, la cabecera de una trama WebSocket ocupa entre **2 y 14 bytes**.

* **Bit FIN y Opcode:** Indican si la trama completa un mensaje o forma parte de una secuencia fragmentada, así como el tipo de contenido: texto codificado en UTF-8 (`0x1`), datos binarios puros (`0x2`) o tramas de control.
* **Enmascaramiento cliente-servidor:** Por seguridad, el estándar exige que todas las tramas enviadas desde el cliente hacia el servidor estén enmascaradas mediante una clave aleatoria de 32 bits (operación XOR), evitando ataques de envenenamiento de caché en proxies intermediarios.

### Fase 3: Mantenimiento de actividad (*Ping / Pong*)
Dado que las conexiones TCP inactivas suelen ser cerradas por cortafuegos o tablas NAT, WebSocket incorpora un mecanismo nativo de latido (*heartbeat*). Cualquier extremo puede emitir una trama de control **Ping** (`opcode 0x9`) y el receptor debe responder a la brevedad con una trama **Pong** (`opcode 0xA`) devolviendo la misma carga útil, confirmando así que el canal sigue vigente.

### Fase 4: Cierre ordenado (*Closing Handshake*)
Cualquiera de las dos partes puede iniciar la desconexión enviando una trama de control **Close** (`opcode 0x8`) que contiene un código numérico de motivo (por ejemplo, `1000` para cierre normal, `1001` por abandono de página o `1008` por violación de políticas). La contraparte responde con su propia trama de cierre y ambos liberan el socket TCP de manera limpia.

## Comparativa técnica: API REST (HTTP) vs. WebSocket

La siguiente tabla sintetiza las diferencias estructurales y operativas entre una arquitectura basada en servicios RESTful sobre HTTP/1.1 y una arquitectura orientada a eventos sobre WebSocket:

| Dimensión técnica | API REST (HTTP/1.1) | Protocolo WebSocket (`ws` / `wss`) |
| :--- | :--- | :--- |
| **Modelo de flujo** | Petición-Respuesta secuencial (*Half-duplex*). | Bidireccional y simultáneo (*Full-duplex*). |
| **Ciclo de conexión** | Efímera; orientada a transacciones independientes. | Persistente; una única conexión TCP abierta durante toda la sesión. |
| **Iniciador de mensajes** | Exclusivamente el cliente mediante verbos HTTP (`GET`, `POST`, `PUT`, `DELETE`). | Tanto el cliente como el servidor (notificaciones *push* nativas). |
| **Sobrecarga (*Overhead*)** | Alta; incluye cabeceras, cookies y metadatos en cada petición. | Mínima; cabecera binaria de entre 2 y 14 bytes por trama. |
| **Gestión de estado** | Sin estado (*Stateless*) por diseño. | Con estado (*Stateful*); mantiene contexto activo de la sesión. |
| **Latencia** | Moderada a alta si se emula tiempo real mediante sondeo continuo. | Muy baja; transmisión inmediata sin renegociación TCP/TLS. |


## Ejemplo práctico de implementación

En entornos modernos de desarrollo web, los navegadores ofrecen la interfaz nativa `WebSocket` (MDN Web Docs, 2025), mientras que en el servidor existen implementaciones ligeras como la biblioteca `ws` para Node.js.

### Servidor WebSocket en Node.js
```javascript
import { WebSocketServer } from 'ws';

const servidor = new WebSocketServer({ port: 8080 });

servidor.on('connection', (socket) => {
  // Envío proactivo desde el servidor al establecerse el canal
  socket.send(JSON.stringify({ tipo: 'sistema', mensaje: 'Conexión activa' }));

  // Recepción de tramas procedentes del cliente
  socket.on('message', (datos) => {
    console.log(`Mensaje recibido: ${datos}`);
    socket.send(`Confirmación del servidor: ${datos}`);
  });

  socket.on('close', () => {
    console.log('Sesión WebSocket finalizada');
  });
});
```

### Cliente WebSocket en JavaScript (Navegador)
```javascript
const conexion = new WebSocket('ws://localhost:8080');

conexion.addEventListener('open', () => {
  conexion.send('Hola servidor, iniciando intercambio en tiempo real');
});

conexion.addEventListener('message', (evento) => {
  console.log('Datos recibidos del servidor:', evento.data);
});

conexion.addEventListener('close', (evento) => {
  console.log(`Canal cerrado con código: ${evento.code}`);
});
```
