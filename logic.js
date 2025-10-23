// logic.js - Motor de conversación (solo lógica y análisis)
// ---------------------------------------------------------
let fragmentos = [];
let idfGlobal = null;
let dialogosBasicos = {}; // cargados desde archivo externo

// === CARGA DE CONOCIMIENTO ===
let conocimiento = {}; // ahora será un objeto JSON

fetch("conocimiento.json")
  .then((r) => r.json())
  .then((data) => {
    conocimiento = data;
    console.log(
      "📘 Conocimiento JSON cargado con claves:",
      Object.keys(conocimiento)
    );
  });

// === CARGA DE DIÁLOGOS BÁSICOS ===
fetch("respuestas.json")
  .then((r) => r.json())
  .then((data) => {
    dialogosBasicos = data;
    console.log(
      "💬 Respuestas cargadas:",
      Object.keys(dialogosBasicos).length,
      "categorías"
    );
  });

// === DETECTOR DE INTENCIÓN SIMPLE ===
function detectarIntencion(texto) {
  const t = texto.toLowerCase();
  if (/\b(hola|buenas|hey|qué tal|buen día|hi|hello)\b/.test(t))
    return "saludo";
  if (/\b(gracias|muchas gracias|te agradezco)\b/.test(t))
    return "agradecimiento";
  if (/\b(adiós|chau|nos vemos|hasta luego|me voy)\b/.test(t))
    return "despedida";
  return null;
}

function responderSegunIntencion(intencion) {
  if (!dialogosBasicos || !Object.keys(dialogosBasicos).length) return null;
  if (intencion === "saludo") return randomFrom(dialogosBasicos.saludos);
  if (intencion === "agradecimiento")
    return randomFrom(dialogosBasicos.agradecimientos);
  if (intencion === "despedida") return randomFrom(dialogosBasicos.despedidas);
  return null;
}

function randomFrom(arr) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

// === LIMPIEZA Y STOPWORDS ===
const stopwords = new Set([
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "unos",
  "unas",
  "de",
  "del",
  "al",
  "en",
  "y",
  "o",
  "que",
  "se",
  "con",
  "por",
  "para",
  "es",
  "a",
  "su",
  "sus",
  "como",
  "lo",
  "le",
  "les",
  "más",
  "menos",
  "ya",
  "no",
  "sí",
  "si",
  "esto",
  "esa",
  "ese",
  "esas",
  "ese",
  "esta",
  "estas",
  "este",
  "estos",
  "son",
  "fue",
  "era",
  "ser",
  "hay",
  "también",
  "porque",
  "cuando",
  "donde",
  "muy",
  "entre",
  "sobre",
  "u",
  "e",
  "cada",
  "sus",
  "este",
  "esa",
]);

function limpiar(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w && !stopwords.has(w));
}

// === TF-IDF UTILIDADES ===
function tf(words) {
  const freq = {};
  for (const w of words) freq[w] = (freq[w] || 0) + 1;
  const total = words.length;
  for (const w in freq) freq[w] /= total;
  return freq;
}

function idf(frags) {
  const docs = frags.map((f) => new Set(limpiar(f)));
  const total = docs.length;
  const idfVals = {};
  for (const doc of docs)
    for (const w of doc) idfVals[w] = (idfVals[w] || 0) + 1;
  for (const w in idfVals) idfVals[w] = Math.log(total / idfVals[w]);
  return idfVals;
}

function cosineSim(a, b) {
  const all = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0,
    magA = 0,
    magB = 0;
  for (const k of all) {
    const x = a[k] || 0,
      y = b[k] || 0;
    dot += x * y;
    magA += x * x;
    magB += y * y;
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) + 1e-8);
}

// === BÚSQUEDA DE RESPUESTAS ===
function buscarFragmentos(pregunta, n = 3) {
  if (!fragmentos.length) return [];
  const palabrasP = limpiar(pregunta);
  if (!idfGlobal) idfGlobal = idf(fragmentos);

  const tfP = tf(palabrasP);
  for (const w in tfP) if (idfGlobal[w]) tfP[w] *= idfGlobal[w];

  const resultados = fragmentos.map((frag) => {
    const palabrasF = limpiar(frag);
    const tfF = tf(palabrasF);
    for (const w in tfF) if (idfGlobal[w]) tfF[w] *= idfGlobal[w];
    return { texto: frag, score: cosineSim(tfP, tfF) };
  });

  resultados.sort((a, b) => b.score - a.score);
  return resultados.filter((r) => r.score > 0.05).slice(0, n);
}

// === FORMATEO NATURAL DE RESPUESTA ===
function resumirTexto(texto) {
  texto = texto
    .trim()
    .replace(/\n+/g, " ")
    .replace(/\s{2,}/g, " ");
  const frases = texto.split(/(?<=[.!?])\s+/);
  return frases.slice(0, 3).join(" ");
}

function construirRespuesta(pregunta, fragmentos) {
  if (!fragmentos.length) return randomFrom(dialogosBasicos.confusiones);
  const resumen = fragmentos.map((f) => resumirTexto(f.texto)).join(" ");
  let respuesta = resumen.toLowerCase();
  if (respuesta.length > 600)
    respuesta = respuesta.slice(0, 600).trim() + "...";
  return "💡 " + respuesta;
}

// === CASH FLOW ===
const STORAGE_KEY = "cashFlowData";

function getCashFlowData() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}
function saveCashFlowData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
function registrarMovimiento(tipo, monto, descripcion) {
  const data = getCashFlowData();
  data.push({
    fecha: new Date().toLocaleString(),
    tipo,
    monto: parseFloat(monto),
    descripcion,
  });
  saveCashFlowData(data);
}

// === MEMORIA DE CHAT ===
const CHAT_MEMORY_KEY = "chatHistory";

function getChatHistory() {
  return JSON.parse(localStorage.getItem(CHAT_MEMORY_KEY) || "[]");
}
function saveChatHistory(history) {
  localStorage.setItem(CHAT_MEMORY_KEY, JSON.stringify(history));
}
function addToChatMemory(role, text) {
  const history = getChatHistory();
  history.push({ role, text, time: new Date().toLocaleString() });
  if (history.length > 50) history.shift();
  saveChatHistory(history);
}
function clearChatHistory() {
  localStorage.removeItem(CHAT_MEMORY_KEY);
}

// === FUNCIÓN PRINCIPAL ===
window.getChatResponse = async function (userText) {
  const pregunta = userText.toLowerCase().trim();

  // 🧠 Guardar mensaje del usuario
  addToChatMemory("user", userText);

  // 🧾 Ver historial
  if (
    pregunta.includes("ver historial") ||
    pregunta.includes("mostrar historial")
  ) {
    const history = getChatHistory();
    if (!history.length) return "🕳️ No hay mensajes guardados en la memoria.";
    return (
      "🧠 Historial de conversación:\n" +
      history
        .map((h) => `${h.role === "user" ? "👤" : "🤖"} ${h.text} (${h.time})`)
        .join("\n")
    );
  }

  // 🗑️ Borrar historial
  if (
    pregunta.includes("borrar historial") ||
    pregunta.includes("limpiar memoria")
  ) {
    clearChatHistory();
    return "🗑️ Memoria de chat borrada correctamente.";
  }

  // Esperar datos
  if (!Object.keys(conocimiento).length)
    return "⏳ Cargando el conocimiento...";

  const role = window.userRole || "user";

  // ---- SOLO ADMIN ----
  if (role === "admin") {
    // 🟢 DETECTAR INGRESOS (extendido con flujo continuo)
    if (
      window.ingresoTemporal || // continuar si ya hay flujo activo
      /\b(ingreso|ingresar|registrar ingreso|sumar|agregar ingreso|hacer ingreso|nuevo ingreso)\b/.test(
        pregunta
      )
    ) {
      // Fase 1: iniciar si no existe
      if (!window.ingresoTemporal) {
        window.ingresoTemporal = { etapa: 1, datos: {} };
        return "📥 Creando un nuevo ingreso...\n💰 Ingresá el *monto total* del ingreso:";
      }

      const i = window.ingresoTemporal;

      switch (i.etapa) {
        case 1:
          i.datos.monto = parseFloat(
            pregunta.replace(/[^\d.,]/g, "").replace(",", ".")
          );
          if (isNaN(i.datos.monto))
            return "⚠️ Por favor ingresá un monto válido (solo números).";
          i.etapa++;
          return "💳 ¿Cuál es el *método de pago*? (efectivo, transferencia, tarjeta, etc.)";

        case 2:
          i.datos.metodoPago = pregunta.trim();
          i.etapa++;
          return "🔢 ¿En cuántas *cuotas* se acreditará el ingreso? (si no aplica, escribí 1)";

        case 3:
          i.datos.cuotas = parseInt(pregunta.trim());
          if (isNaN(i.datos.cuotas) || i.datos.cuotas < 1)
            return "⚠️ Ingresá un número de cuotas válido.";
          i.etapa++;
          return "📈 ¿Cuál es el *interés* aplicado (en %)? (ej: 0, 5, 10...)";

        case 4:
          i.datos.interes = parseFloat(
            pregunta.replace(/[^\d.,]/g, "").replace(",", ".")
          );
          if (isNaN(i.datos.interes)) return "⚠️ Ingresá un porcentaje válido.";
          i.etapa++;
          return "🧾 Ingresá el *número de factura* (opcional). Si no hay, escribí 'ninguno'.";

        case 5:
          i.datos.factura = pregunta.toLowerCase().includes("ningun")
            ? null
            : pregunta.trim();
          i.etapa++;
          return "📅 Ingresá la *fecha* del ingreso (ej: 22/10/2025).";

        case 6:
          i.datos.fecha = pregunta.trim();
          i.etapa++;
          return (
            "🤖 Confirmación con Albor...\n" +
            "¿Deseás registrar este ingreso?\n\n" +
            `💰 Monto: $${i.datos.monto}\n` +
            `💳 Método: ${i.datos.metodoPago}\n` +
            `🔢 Cuotas: ${i.datos.cuotas}\n` +
            `📈 Interés: ${i.datos.interes}%\n` +
            `🧾 Factura: ${i.datos.factura || "No aplica"}\n` +
            `📅 Fecha: ${i.datos.fecha}\n\n` +
            "👉 Respondé *Sí* para confirmar con Albor o *No* para cancelar."
          );

        case 7:
          if (/si|sí|confirm/i.test(pregunta)) {
            const aprobado = Math.random() > 0.1; // Simular confirmación
            if (aprobado) {
              registrarMovimiento(
                "ingreso",
                i.datos.monto,
                `${i.datos.metodoPago} - ${i.datos.cuotas} cuotas - ${i.datos.interes}% interés`
              );
              const resumen = `✅ Ingreso registrado correctamente:\n💰 $${i.datos.monto}\n💳 ${i.datos.metodoPago}\n📅 ${i.datos.fecha}`;
              window.ingresoTemporal = null;
              return (
                resumen + "\n📗 Albor confirmó la operación sin observaciones."
              );
            } else {
              window.ingresoTemporal = null;
              return "❌ Albor rechazó temporalmente el ingreso. Revisá los datos e intentá más tarde.";
            }
          } else if (/no|cancel/i.test(pregunta)) {
            window.ingresoTemporal = null;
            return "❎ Ingreso cancelado. No se registró ningún movimiento.";
          } else {
            return "⚠️ Por favor respondé *Sí* para confirmar o *No* para cancelar.";
          }
      }
    }

    // 🔴 EGRESOS (simple)
    // 🕒 VENCIMIENTO DE PAGO (nuevo flujo personalizado)
    if (
      window.vencimientoTemporal ||
      /\b(vencimiento|vencimiento de pago|crear vencimiento|nuevo vencimiento|agendar pago|egreso)\b/.test(
        pregunta
      )
    ) {
      // Si no hay flujo activo, iniciar
      if (!window.vencimientoTemporal) {
        window.vencimientoTemporal = { etapa: 1, datos: {} };
        return "🕒 Creando un nuevo *vencimiento de pago*...\n🏷️ Ingresá un *título o alias* para identificar este vencimiento:";
      }

      const v = window.vencimientoTemporal;

      switch (v.etapa) {
        case 1:
          v.datos.titulo = pregunta.trim();
          v.etapa++;
          return "💰 Ingresá el *monto total* del vencimiento:";

        case 2:
          v.datos.monto = parseFloat(
            pregunta.replace(/[^\d.,]/g, "").replace(",", ".")
          );
          if (isNaN(v.datos.monto))
            return "⚠️ Por favor ingresá un monto válido (solo números).";
          v.etapa++;
          return "📅 Ingresá la *fecha de vencimiento* (ej: 30/11/2025):";

        case 3:
          v.datos.fecha = pregunta.trim();
          v.etapa++;
          return "💳 ¿Deseás especificar un *método de pago* (efectivo, transferencia, tarjeta...)? Si no aplica, escribí 'ninguno'.";

        case 4:
          v.datos.metodoPago = pregunta.toLowerCase().includes("ningun")
            ? null
            : pregunta.trim();
          v.etapa++;
          return (
            "🤖 Confirmación con Albor...\n" +
            "¿Deseás registrar este vencimiento?\n\n" +
            `🏷️ Título: ${v.datos.titulo}\n` +
            `💰 Monto: $${v.datos.monto}\n` +
            `📅 Fecha de vencimiento: ${v.datos.fecha}\n` +
            `💳 Método: ${v.datos.metodoPago || "No especificado"}\n\n` +
            "👉 Respondé *Sí* para confirmar con Albor o *No* para cancelar."
          );

        case 5:
          if (/si|sí|confirm/i.test(pregunta)) {
            const aprobado = Math.random() > 0.1; // Simulación de confirmación
            if (aprobado) {
              registrarMovimiento(
                "vencimiento",
                v.datos.monto,
                `${v.datos.titulo} - vence el ${v.datos.fecha} - ${
                  v.datos.metodoPago || "sin método"
                }`
              );
              window.vencimientoTemporal = null;
              return `✅ Vencimiento registrado correctamente:\n🏷️ ${v.datos.titulo}\n💰 $${v.datos.monto}\n📅 Vence el ${v.datos.fecha}\n📗 Albor confirmó la operación.`;
            } else {
              window.vencimientoTemporal = null;
              return "❌ Albor rechazó temporalmente el registro. Intentá más tarde.";
            }
          } else if (/no|cancel/i.test(pregunta)) {
            window.vencimientoTemporal = null;
            return "❎ Registro de vencimiento cancelado.";
          } else {
            return "⚠️ Respondé *Sí* para confirmar o *No* para cancelar.";
          }
      }
    }

    // 📊 RESUMEN
    if (pregunta.includes("resumen") || pregunta.includes("saldo")) {
      const data = getCashFlowData();
      const ingresos = data
        .filter((d) => d.tipo === "ingreso")
        .reduce((a, d) => a + d.monto, 0);
      const egresos = data
        .filter((d) => d.tipo === "egreso")
        .reduce((a, d) => a + d.monto, 0);
      const saldo = ingresos - egresos;
      return `📊 Resumen actual:\n💰 Ingresos: $${ingresos.toFixed(
        2
      )}\n💸 Egresos: $${egresos.toFixed(2)}\n💵 Saldo: $${saldo.toFixed(2)}`;
    }

    // 🧾 MOVIMIENTOS
    if (
      pregunta.includes("ver movimientos") ||
      pregunta.includes("listar movimientos")
    ) {
      const data = getCashFlowData().slice(-5);
      if (!data.length) return "No hay movimientos registrados.";
      return (
        "🧾 Últimos movimientos:\n" +
        data
          .map(
            (d) =>
              `• [${d.fecha}] ${d.tipo.toUpperCase()}: $${d.monto} (${
                d.descripcion
              })`
          )
          .join("\n")
      );
    }
  }
  // ---- USUARIOS NORMALES ----
  else if (/ingreso|egreso|resumen|saldo|movimiento|cash flow/.test(pregunta)) {
    return "⚠️ Esta función es exclusiva para administradores.";
  }

  // --- RESTO DEL CONOCIMIENTO ---
  if (pregunta.includes("qué es") || pregunta.includes("que es"))
    return conocimiento.que_es;
  if (pregunta.includes("historia")) return conocimiento.historia;
  if (pregunta.includes("valores")) return conocimiento.valores;
  if (pregunta.includes("objetivo")) return conocimiento.objetivos;
  if (pregunta.includes("misión") || pregunta.includes("mision"))
    return conocimiento.mision;
  if (pregunta.includes("visión") || pregunta.includes("vision"))
    return conocimiento.vision;
  if (
    pregunta.includes("sistema") ||
    pregunta.includes("erp") ||
    pregunta.includes("crm")
  )
    return conocimiento.sistemas;

  const intencion = detectarIntencion(userText);
  const respuestaIntencion = responderSegunIntencion(intencion);
  if (respuestaIntencion) {
    addToChatMemory("bot", respuestaIntencion);
    return respuestaIntencion;
  }

  const mejores = buscarFragmentos(userText, 3);
  const respuesta = construirRespuesta(userText, mejores);

  // 🧠 Guardar respuesta del bot
  addToChatMemory("bot", respuesta);
  return respuesta;
};
