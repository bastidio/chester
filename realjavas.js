

// ==== LOGIN Y ROLES ====
const loginDiv = document.getElementById('login');
const chatDiv = document.getElementById('chat');
const loginButton = document.getElementById('loginButton');
const userInput = document.getElementById('user');
const passInput = document.getElementById('pass');
const loginError = document.getElementById('loginError');
const chatTitle = document.getElementById('chatTitle');

// 🔐 Usuarios predefinidos
const USERS = {
  admin: { user: "admin", pass: "1234", role: "admin" },
  user: { user: "usuario", pass: "0000", role: "user" }
};

// guardamos el rol activo globalmente
window.userRole = null;

loginButton.addEventListener('click', () => {
  const user = userInput.value.trim();
  const pass = passInput.value.trim();

  const match = Object.values(USERS).find(u => u.user === user && u.pass === pass);

  if (match) {
    window.userRole = match.role;

    gsap.to(loginDiv, {
      duration: 0.6,
      opacity: 0,
      y: -30,
      ease: "power2.inOut",
      onComplete: () => {
        loginDiv.style.display = "none";
        chatDiv.style.display = "flex";

        gsap.fromTo(chatDiv,
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }
        );

        document.querySelector(".chat-container h1").textContent =
          match.role === "admin"
            ? "Bienvenido administrador"
            : "Bienvenido al chat de Castro Feijo";
      }
    });
  } else {
    loginError.textContent = "❌ Usuario o contraseña incorrectos";
    gsap.fromTo(loginError, { opacity: 0 }, { opacity: 1, duration: 0.4 });
  }
});



// realjavas.js - controlador principal del chat
// ----------------------------------------------
const input = document.getElementById('messageInput');
const button = document.getElementById('sendButton');
const messages = document.getElementById('messages');

// ======== FUNCIONES DE UI ========

function addUserMessage(text) {
  const msg = document.createElement('div');
  msg.classList.add('message');
  msg.setAttribute('data-role', 'user');

  const content = document.createElement('div');
  content.className = 'content';
  content.textContent = text;
  msg.appendChild(content);

  const checks = document.createElement('span');
  checks.className = 'checks';
  msg.appendChild(checks);

  messages.appendChild(msg);
  messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });

  return { msgElement: msg, checksElement: checks };
}

function addTypingIndicator() {
  const typing = document.createElement('div');
  typing.className = 'typing';
  typing.innerHTML = 'Escribiendo<span class="dot">.</span><span class="dot">.</span><span class="dot">.</span>';
  messages.appendChild(typing);
  messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
  return typing;
}

function addBotMessage(text) {
  const msg = document.createElement('div');
  msg.classList.add('message', 'bot');
  msg.textContent = text;
  messages.appendChild(msg);
  messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
  return msg;
}

function markAsRead(checksElement) {
  checksElement.style.opacity = '1';
  checksElement.classList.add('read');
}

// ======== FLUJO PRINCIPAL ========
async function handleSend() {
  const text = input.value.trim();
  if (!text) return;

  const { msgElement, checksElement } = addUserMessage(text);
  input.value = '';
  input.focus();

  const typing = addTypingIndicator();

  try {
    // ✅ ahora usa la lógica central de logic.js
    const response = await window.getChatResponse(text);

    await new Promise(res => setTimeout(res, 350 + Math.random() * 400));
    typing.remove();
    addBotMessage(response);
    markAsRead(checksElement);
  } catch (err) {
    console.error(err);
    typing.remove();
    addBotMessage("Error al generar respuesta. Intenta de nuevo.");
    checksElement.style.opacity = '1';
  }
}

// ======== EVENTOS ========
button.addEventListener('click', handleSend);
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleSend();
});

