# Modo Propio · Estética — versión conectable v1.0

npm run checkAplicación web progresiva (PWA) para un centro de estética de Argentina. Código original, interfaz responsive, sin framework ni dependencias runtime. Incluye panel privado con agenda, turnos recurrentes, clientes, catálogo, profesionales, caja, comisiones, reseñas, descuentos, gift cards, campañas en borrador, exportación de turnos ICS, recepción manual por WhatsApp Business y anticipos Mercado Pago. Las reservas públicas usan la misma agenda que el panel.

Esta entrega es una **base de producción integrable, no una certificación de producción**. Las pruebas locales validan la lógica y flujos con proveedores simulados, no la conexión real de tus cuentas. No uses pacientes reales hasta verificar los flujos en un entorno de prueba y completar los controles de privacidad y operación.

## Arquitectura

- GitHub: código fuente únicamente.
- Cloudflare Pages: sitio HTTPS y aplicación móvil instalable.
- Pages Functions: API del servidor, autenticación, Checkout Pro, Meta y webhooks.
- Cloudflare D1: datos privados persistentes, sesión, registro de mensajes y órdenes.
- Mercado Pago Checkout Pro vía Orders API: cobro fuera del sitio, sin almacenar tarjeta.
- Meta WhatsApp Cloud API: recepción y respuesta desde el panel, templates aprobadas.
- Moneda ARS, horario de Buenos Aires. Una instalación por centro, una cuenta de administración (no SaaS multiempresa).

## 1. Subir a GitHub

1. Descomprimí el ZIP. Abrí el directorio `modo-propio-produccion`.
2. En GitHub creá un repositorio nuevo **privado**, por ejemplo `modo-propio-estetica`.
3. Subí los archivos y carpetas que están **dentro** del directorio, incluidos `.github` y `.gitignore`. En el nivel raíz del repositorio deben estar `public/`, `functions/`, `schema.sql` y `package.json`.
4. No subas un archivo `.env` ni credenciales. `.env.example` solo tiene nombres y valores de ejemplo.

También podés subirlo mediante Git CLI:

```bash
git init
git add .
git commit -m "Modo Propio Estética v1"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/modo-propio-estetica.git
git push -u origin main
```

**No usar GitHub Pages para alojar esta versión**: no ejecuta las funciones del servidor ni la base de datos. GitHub almacena el código; Cloudflare ejecuta el sitio.

## 2. Crear el sitio en Cloudflare

1. En Cloudflare, Workers & Pages > Create application > Pages > conectar repositorio Git (GitHub).
2. Seleccioná el repositorio y rama `main`. Framework: ninguno. Build command: vacío. Build output directory: `public`. Root directory: raíz del repositorio.
3. Guardá y desplegá. Copiá la URL HTTPS `https://TU-PROYECTO.pages.dev`.
4. En Workers & Pages > D1, creá una base nueva (ej. `modo-propio-estetica-v1`).
5. Abrí la consola SQL de esa base y ejecutá el contenido completo de `schema.sql`. Si la consola solo admite una consulta por vez, ejecutá cada sentencia terminada en punto y coma por separado.
6. Volvé al proyecto Pages, Settings > Bindings, agregá un binding D1 con nombre exacto **DB** y seleccioná la base creada. Hacé lo mismo para Preview con una base separada si vas a usar previews.
7. Settings > Variables and Secrets: agregá las variables de la tabla de abajo. Guardá y redeplegá desde Deployments.

Documentación: https://developers.cloudflare.com/pages/functions/bindings/ y https://developers.cloudflare.com/pages/get-started/git-integration/

## 3. Variables y secretos (Cloudflare)

| Nombre | Tipo | Qué colocar |
|---|---|---|
| ADMIN_PASSWORD | Secret | Contraseña aleatoria propia, mínimo 16 caracteres (preferible 24+) |
| PUBLIC_ORIGIN | Variable | URL HTTPS exacta de Pages o dominio final, sin barra final |
| PUBLIC_BOOKING_ENABLED | Variable | `false` inicialmente; `true` solo tras pruebas |
| MP_ACCESS_TOKEN | Secret | Access Token de tu aplicación Mercado Pago, de prueba al principio |
| MP_WEBHOOK_SECRET | Secret | Firma secreta de Webhooks de Mercado Pago |
| WA_ACCESS_TOKEN | Secret | Token de usuario del sistema de Meta con permiso whatsapp_business_messaging |
| WA_PHONE_NUMBER_ID | Variable | ID del teléfono de WhatsApp Business (no el número visible ni el WABA ID) |
| WA_APP_SECRET | Secret | Secreto de tu aplicación Meta |
| WA_VERIFY_TOKEN | Secret | Texto aleatorio largo elegido por vos, para verificar el webhook |
| WA_GRAPH_VERSION | Variable | Versión Graph API soportada por la aplicación que figure en Meta, formato vNN.0 |

No pongas tokens en `public/app.js` ni en GitHub. Ninguna clave es necesaria para leer el código. Los campos que falten deshabilitan la correspondiente integración. Los indicadores del panel solo informan que hay variables presentes: no que las credenciales funcionen.

## 4. Ingreso y primera configuración

- Abrí el dominio. Ingresá con ADMIN_PASSWORD. No tiene usuario fijo ni credenciales de fábrica.
- El sistema arranca vacío. En Configuración, cargá el nombre, dirección, horario y demás datos comerciales.
- Agregá al menos un profesional; después servicios y clientes. Configurá precio, duración, profesional y monto de seña en ARS.
- Cargá un turno y verificá desde otro dispositivo autenticado que aparece en la misma agenda.
- La sesión vence a las 12 horas y se guarda en una cookie Secure, HttpOnly y SameSite=Strict. Los datos no se guardan en localStorage.
- El panel distingue cobros manuales de Mercado Pago. Mercado Pago no se duplica como movimiento manual de caja.

## 5. Conectar Mercado Pago (Argentina)

1. Entrá en https://www.mercadopago.com.ar/developers/panel/app y creá tu aplicación de Checkout Pro.
2. En Credenciales de prueba, obtené el Access Token. Guardalo como MP_ACCESS_TOKEN de tu entorno de prueba.
3. En Webhooks, configurá el endpoint:
   `https://TU-PROYECTO.pages.dev/api/webhooks/mercadopago`
4. Seleccioná el tópico **Orders** (órdenes); guardá la firma secreta como MP_WEBHOOK_SECRET. Configurá el entorno de prueba correspondiente.
5. Redeplegá. Creá un cliente ficticio con email de comprador de prueba y un turno con anticipo mayor a cero.
6. En Agenda > Cobrar seña, generá el enlace. El backend usa el importe del servicio y el anticipo manual ya registrado; no confía en un importe del navegador.
7. Abrí el enlace con un comprador de prueba, completa el pago con datos de prueba proporcionados por Mercado Pago.
8. En el panel Mercado Pago, tocá Actualizar. El webhook verifica firma HMAC, consulta la orden oficial, comprueba referencia, moneda ARS y total; solo registra aprobado si la orden está procesada y pagada por el importe esperado.
9. Antes de cambiar las credenciales a producción: probá pago aprobado, rechazado, duplicado, vencido, devolución y cancelación. Verificá el comportamiento real de los webhooks en tu aplicación.

La página de retorno `pago.html` nunca marca un pago como aprobado. Cada turno conserva una única orden; reintentos de creación usan la misma clave de idempotencia. Una orden vencida, rechazada o anulada necesita intervención administrativa en Mercado Pago y un flujo de reemisión controlado (no hay reemisión/reembolso automático). No canceles un turno pagado sin resolver la devolución según tu política. El estado del pago se muestra por separado; confirmá la prestación desde Agenda. La base guarda importes en centavos para las órdenes y ARS enteros/decimales para catálogo.

Documentación oficial:
- https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/create-order
- https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications
- https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/web-integration/configure-back-urls

## 6. Conectar WhatsApp Business

1. Entrá en https://developers.facebook.com/apps/ y creá una app de Meta habilitada para WhatsApp Business.
2. En los pasos iniciales de la API usá el teléfono de prueba. Copiá el Phone Number ID y un Access Token válido. Para operación real, configurá la cuenta empresarial, número y token de usuario del sistema con los permisos necesarios; seguí el proceso de verificación de Meta.
3. En Configuración básica de la app copiá el App Secret. Elegí un verify token aleatorio propio.
4. Agregá WA_ACCESS_TOKEN, WA_PHONE_NUMBER_ID, WA_APP_SECRET, WA_VERIFY_TOKEN y WA_GRAPH_VERSION en Cloudflare. Redeplegá.
5. En configuración de Webhooks del producto WhatsApp, usá callback:
   `https://TU-PROYECTO.pages.dev/api/webhooks/whatsapp`
   y el mismo verify token. Suscribí el campo `messages` de la cuenta WhatsApp Business.
6. Enviá un texto de prueba al teléfono conectado. En el panel > WhatsApp Business > Actualizar, debe aparecer el mensaje.
7. Respondé desde la bandeja. Los mensajes de texto libre requieren una interacción entrante reciente dentro de la ventana de atención de Meta. Para iniciar mensajes fuera de ella, usá **Plantilla**, elegí nombre exacto, idioma, parámetros y confirmá consentimiento.
8. Probá estados de envío y entrega. La API puede aceptar un mensaje que más tarde falle: el estado se muestra cuando llega la notificación correspondiente.

Documentación oficial: https://developers.facebook.com/docs/whatsapp/cloud-api/ y https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/

No es una conexión con la aplicación de WhatsApp mediante QR ni una automatización de WhatsApp Web. La recepción requiere la API autorizada; la coexistencia con tu número habitual depende de la elegibilidad y configuración de Meta. La sugerencia de texto se basa en los servicios cargados; **no utiliza IA generativa, no responde automáticamente ni transcribe audios**. Los mensajes no textuales se registran como tipo de mensaje para atención humana. No almacena los archivos multimedia de WhatsApp.

## 7. Reservas online e instalación móvil

- Configurá los servicios y horarios; probá en entorno separado. Verificá que el precio y disponibilidad son correctos.
- Activá PUBLIC_BOOKING_ENABLED=true en Cloudflare y redeplegá.
- Compartí `https://TU-PROYECTO.pages.dev/reservar.html`. La página pública solo devuelve catálogo, datos comerciales y horarios; nunca devuelve fichas ni conversaciones.
- Los turnos ingresan como Pendiente, con bloqueo de disponibilidad. Si hay monto de anticipo y Mercado Pago configurado, la página puede generar el checkout. Si falla el proveedor, queda la solicitud y podés generar el link desde el panel.
- Las reservas pendientes bloquean tiempo hasta que el administrador las confirme o cancele. No hay expiración automática de turnos ni CAPTCHA; habilitá protección de bots, políticas de cancelación y limpieza de pendientes antes de marketing masivo.
- Android: navegador Chrome > menú > Instalar aplicación o Agregar a pantalla principal.
- iPhone: Safari > Compartir > Agregar a inicio.
- No se requiere APK ni publicación en tienda. Es una PWA online; no guarda fichas privadas para trabajar offline.

## 8. Pruebas y preparación para operación real

Ejecutar `npm run check` con Node 24 (incluye `node:sqlite` para simular D1). El workflow GitHub Actions lo ejecuta al subir cambios. No requiere dependencias npm. El test verifica agenda, control de acceso, conflictos de guardado, reservas públicas concurrentes a nivel lógico, firma y deduplicación de webhook, y órdenes Mercado Pago contra un proveedor simulado. No prueba la cuenta de Meta, Mercado Pago ni la infraestructura D1 desplegada.

Antes de operación:
- Prueba real en cuentas sandbox y dominio HTTPS, incluyendo pruebas en Android y iPhone.
- Habilitá autenticación individual por empleado, roles, auditoría y MFA antes de compartir acceso. Esta v1 usa un administrador, no credenciales separadas.
- Hacé backups a través de D1 y probá restauración. Definí retención/eliminación de contactos y mensajes, aviso de privacidad y consentimiento comercial. No almacenes fichas clínicas, fotos de pacientes ni datos de salud en esta versión.
- Implementá CAPTCHA / antifraude en reservas y control de vencimiento de turnos pendientes según política.
- Comprobá devoluciones, cancelaciones y conciliación contable real, incluidos costos y comisiones de Mercado Pago.
- No hay automatización de recordatorios programados, campañas masivas, sincronización Google Calendar ni conexión a un modelo IA en esta entrega. Las campañas son borradores y los recordatorios se envían manualmente. Descuentos, gift cards y reseñas son registros administrativos; no hay pasarela separada de venta o canje.
- Si vas a ofrecer este producto a otros centros, usá una instalación y base D1 por negocio. Para un SaaS multiempresa, desarrollá tenancy, OAuth de Mercado Pago por vendedor, onboarding de Meta y controles de roles.

Los servicios de hosting, Meta y Mercado Pago tienen planes, límites, condiciones y posibles comisiones que deberás verificar con sus cuentas.

## Estructura

```
public/                Web y PWA
  index.html           Panel privado
  reservar.html        Página pública
  pago.html            Retorno informativo post-checkout
  app.js / book.js     Frontend, sin secretos
functions/api/[[path]].js  Backend de Pages
schema.sql             Tablas de D1
tests/                 Pruebas automáticas
.github/workflows/     Comprobaciones en cada push
.env.example           Lista de variables, no credenciales
```
