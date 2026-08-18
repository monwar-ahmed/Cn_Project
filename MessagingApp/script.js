const loginScreen      = document.getElementById("login-screen");
const chatScreen       = document.getElementById("chat-screen");
const nicknameInput    = document.getElementById("nickname-input");
const joinButton       = document.getElementById("join-button");
const loginError       = document.getElementById("login-error");

const messagesArea     = document.getElementById("messages-area");
const messageInput     = document.getElementById("message-input");
const sendButton       = document.getElementById("send-button");
const clearChatButton  = document.getElementById("clear-chat-button");

const connectionStatus     = document.getElementById("connection-status");
const connectionStatusText = document.getElementById("connection-status-text");
const onlineCountValue     = document.getElementById("online-count-value");

const SERVER_URL = "ws://localhost:8765";

let socket = null;     
let myNickname = "";   

joinButton.addEventListener("click", connectToServer);
nicknameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") connectToServer();
});

function connectToServer() {
  const nickname = nicknameInput.value.trim();

  if (!nickname) {
    loginError.textContent = "Please enter a nickname first.";
    return;
  }

  loginError.textContent = "";
  myNickname = nickname;
  socket = new WebSocket(SERVER_URL);

  socket.onopen = () => {
    socket.send(JSON.stringify({
      type: "join",
      nickname: myNickname
    }));

    loginScreen.classList.add("hidden");
    chatScreen.classList.remove("hidden");

    setConnected(true);
    messageInput.disabled = false;
    sendButton.disabled = false;
    messageInput.focus();
  };

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === "message") {
      addChatBubble(data.nickname, data.text, data.time, false);
    } else if (data.type === "system") {
      addSystemNotice(data.text);
      if (typeof data.online_count === "number") {
        onlineCountValue.textContent = data.online_count;
      }
    }
  };

  socket.onclose = () => {
    setConnected(false);
    messageInput.disabled = true;
    sendButton.disabled = true;
    addSystemNotice("Disconnected from server.");
  };

  socket.onerror = () => {
    loginError.textContent =
      "Could not reach the server. Is server.py running?";
    setConnected(false);
  };
}

sendButton.addEventListener("click", sendMessage);
messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") sendMessage();
});

function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || !socket || socket.readyState !== WebSocket.OPEN) return;

  socket.send(JSON.stringify({
    type: "message",
    text: text
  }));

  const now = new Date();
  const timeString = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  addChatBubble(myNickname, text, timeString, true);

  messageInput.value = "";
  messageInput.focus();
}


function addChatBubble(nickname, text, time, isOwnMessage) {
  const row = document.createElement("div");
  row.className = "message-row " + (isOwnMessage ? "own" : "other");

  const senderLabel = document.createElement("div");
  senderLabel.className = "message-sender";
  senderLabel.textContent = isOwnMessage ? "You" : nickname;

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = text; 

  const timeLabel = document.createElement("div");
  timeLabel.className = "message-time";
  timeLabel.textContent = time;

  row.appendChild(senderLabel);
  row.appendChild(bubble);
  row.appendChild(timeLabel);

  messagesArea.appendChild(row);
  scrollToBottom();
}

function addSystemNotice(text) {
  const notice = document.createElement("div");
  notice.className = "system-message";
  notice.textContent = text;
  messagesArea.appendChild(notice);
  scrollToBottom();
}

function scrollToBottom() {
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function setConnected(isConnected) {
  if (isConnected) {
    connectionStatus.classList.add("online");
    connectionStatus.classList.remove("offline");
    connectionStatusText.textContent = "Connected";
  } else {
    connectionStatus.classList.remove("online");
    connectionStatus.classList.add("offline");
    connectionStatusText.textContent = "Offline";
  }
}

clearChatButton.addEventListener("click", () => {
  messagesArea.innerHTML = '<div class="date-divider"><span>Today</span></div>';
});
