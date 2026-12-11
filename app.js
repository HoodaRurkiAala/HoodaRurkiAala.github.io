
// ====================== FIREBASE CONFIG ======================
const firebaseConfig = {
  apiKey: "AIzaSyCoB4-YeXJQ3P_AQS5F132yoU_55WreP3w",
  authDomain: "hoodarurkiaala1.firebaseapp.com",
  databaseURL: "https://hoodarurkiaala1-default-rtdb.firebaseio.com",
  projectId: "hoodarurkiaala1",
  storageBucket: "hoodarurkiaala1.firebasestorage.app",
  messagingSenderId: "825431525385",
  appId: "1:825431525385:web:aa2cdcddfb9b10940a90d8",
  measurementId: "G-4RNKF0BC2H"
};

// Firebase SDK
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getDatabase, ref, set, get, child, remove, onValue } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ====================== SAFE LINKS ======================
var ghBase = "https://github.com/HoodaRurkiAala";
document.getElementById("gh-btn").href = ghBase;
document.getElementById("proj2-link").href = ghBase;
document.getElementById("proj1-link").href = ghBase + "/HoodaRurkiAala.github.io";

// ====================== VISITOR COUNTER ======================
fetch("https://countapi.mileshilliard.com/api/v1/hit/hoodarurkiaala-visits")
  .then(function(r) { return r.json(); })
  .then(function(d) {
    if (d && d.value) {
      document.getElementById("visitor-count").innerText = d.value;
    } else {
      document.getElementById("visitor-count").innerText = "—";
    }
  })
  .catch(function() {
    document.getElementById("visitor-count").innerText = "—";
  });

// ====================== LIVE P2P SYSTEM ======================
let peerConn = null;
let dataChannel = null;
let currentRoomRef = null;
let incomingFileMeta = null;
let incomingChunks = [];
let receivedBytes = 0;

const rtcConfig = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

function appendP2PLog(sender, text) {
  const log = document.getElementById("p2p-chat-log");
  const div = document.createElement("div");
  div.style.marginBottom = "6px";
  const name = document.createElement("strong");
  name.textContent = sender + ": ";
  div.appendChild(name);
  div.appendChild(document.createTextNode(text));
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function setupDataChannel(channel) {
  dataChannel = channel;
  dataChannel.binaryType = "arraybuffer";

  dataChannel.onopen = () => {
    document.getElementById("p2p-status").style.color = "#059669";
    document.getElementById("p2p-status").innerText = "🟢 Connected Live (Peer-to-Peer)!";
    document.getElementById("p2p-room-box").style.display = "block";
    hideRoomQR();
    if (currentRoomRef) remove(currentRoomRef);
  };

  dataChannel.onclose = () => {
    document.getElementById("p2p-status").style.color = "#dc2626";
    document.getElementById("p2p-status").innerText = "🔴 Peer Disconnected.";
  };

  dataChannel.onmessage = (e) => {
    if (typeof e.data === "string") {
      const msg = JSON.parse(e.data);

      if (msg.type === "chat") {
        appendP2PLog("Peer", msg.text);

      } else if (msg.type === "file-meta") {
        incomingFileMeta = msg;
        incomingChunks = [];
        receivedBytes = 0;
        appendP2PLog("System", `Receiving "${msg.name}" (${(msg.size / (1024 * 1024)).toFixed(2)} MB)...`);

      } else if (msg.type === "file-end" && incomingFileMeta) {
        const blob = new Blob(incomingChunks, { type: incomingFileMeta.mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = incomingFileMeta.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        appendP2PLog("System", `✅ "${incomingFileMeta.name}" downloaded!`);
        incomingFileMeta = null;
      }

    } else if (incomingFileMeta) {
      incomingChunks.push(e.data);
      receivedBytes += e.data.byteLength;
      const pct = Math.round((receivedBytes / incomingFileMeta.size) * 100);
      document.getElementById("p2p-transfer-progress").innerText = `📥 Receiving: ${pct}%`;
    }
  };
}

function waitForIceGathering(pc) {
  return new Promise(resolve => {
    if (pc.iceGatheringState === "complete") return resolve();

    const timer = setTimeout(resolve, 2000);

    pc.onicegatheringstatechange = () => {
      if (pc.iceGatheringState === "complete") {
        clearTimeout(timer);
        resolve();
      }
    };
  });
}

// ====================== QR / INVITE LINK ======================
let currentInviteLink = "";

function showRoomQR(roomCode) {
  const base = location.origin + location.pathname;
  currentInviteLink = base + "?room=" + roomCode + "#p2p-section";

  const box = document.getElementById("p2p-qr-box");
  const qrEl = document.getElementById("p2p-qr");
  qrEl.innerHTML = "";

  // Always show the box and the link first, so something is visible even if QR drawing fails
  document.getElementById("p2p-link-text").innerText = currentInviteLink;
  document.getElementById("p2p-link-status").innerText = "";
  box.style.display = "block";

  try {
    if (typeof qrcode === "undefined") throw new Error("qrcode.js not loaded");
    const qr = qrcode(0, "M");
    qr.addData(currentInviteLink);
    qr.make();
    qrEl.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 4, scalable: true });
    const svg = qrEl.querySelector("svg");
    if (svg) {
      svg.setAttribute("width", "220");
      svg.setAttribute("height", "220");
    }
  } catch (err) {
    console.error(err);
    qrEl.innerText = "QR could not be drawn (" + err.message + "). Use the Copy Invite Link button.";
  }
}

function hideRoomQR() {
  const box = document.getElementById("p2p-qr-box");
  if (box) box.style.display = "none";
}

async function copyP2PLink() {
  const st = document.getElementById("p2p-link-status");
  try {
    await navigator.clipboard.writeText(currentInviteLink);
    st.style.color = "#059669";
    st.innerText = "✅ Invite link copied! Send it to your friend.";
  } catch (e) {
    st.style.color = "#dc2626";
    st.innerText = "❌ Could not copy. Link: " + currentInviteLink;
  }
}

// ====================== CREATE LIVE ROOM ======================
async function createP2PRoom() {
  const status = document.getElementById("p2p-status");

  try {
    status.style.color = "#047857";
    status.innerText = "⏳ Creating Live Room...";

    const roomCode = Math.floor(1000 + Math.random() * 9000).toString();
    currentRoomRef = ref(db, "p2p_rooms/" + roomCode);

    peerConn = new RTCPeerConnection(rtcConfig);
    setupDataChannel(peerConn.createDataChannel("hooda-p2p"));

    const offer = await peerConn.createOffer();
    await peerConn.setLocalDescription(offer);
    await waitForIceGathering(peerConn);

    await set(currentRoomRef, {
      offer: JSON.stringify(peerConn.localDescription)
    });

    status.style.color = "#059669";
    status.innerText = `✅ Room Created! Share Code: [ ${roomCode} ] or let your friend scan the QR — Waiting for friend...`;
    showRoomQR(roomCode);

    onValue(child(currentRoomRef, "answer"), async (snap) => {
      if (snap.exists() && !peerConn.currentRemoteDescription) {
        const answer = JSON.parse(snap.val());
        await peerConn.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

  } catch (err) {
    status.style.color = "#dc2626";
    status.innerText = "❌ Error: " + err.message;
  }
}

// ====================== JOIN LIVE ROOM ======================
async function joinP2PRoom(forcedCode) {
  const code = (typeof forcedCode === "string"
    ? forcedCode
    : document.getElementById("p2p-room-input").value).trim();
  const status = document.getElementById("p2p-status");

  if (code.length !== 4) {
    status.style.color = "#dc2626";
    status.innerText = "❌ Enter valid 4-digit Room Code!";
    return;
  }

  try {
    status.style.color = "#047857";
    status.innerText = "⏳ Searching Room...";

    currentRoomRef = ref(db, "p2p_rooms/" + code);
    const snap = await get(currentRoomRef);

    if (!snap.exists() || !snap.val().offer) {
      status.style.color = "#dc2626";
      status.innerText = "❌ Room not found or expired!";
      return;
    }

    status.innerText = "⏳ Connecting directly to peer...";

    peerConn = new RTCPeerConnection(rtcConfig);
    peerConn.ondatachannel = (e) => setupDataChannel(e.channel);

    const offer = JSON.parse(snap.val().offer);
    await peerConn.setRemoteDescription(new RTCSessionDescription(offer));

    const answer = await peerConn.createAnswer();
    await peerConn.setLocalDescription(answer);
    await waitForIceGathering(peerConn);

    await set(child(currentRoomRef, "answer"), JSON.stringify(peerConn.localDescription));

  } catch (err) {
    status.style.color = "#dc2626";
    status.innerText = "❌ Connection Error: " + err.message;
  }
}

// ====================== SEND MESSAGE ======================
function sendP2PMessage() {
  const input = document.getElementById("p2p-msg-input");
  const text = input.value.trim();

  if (!text || !dataChannel || dataChannel.readyState !== "open") return;

  dataChannel.send(JSON.stringify({ type: "chat", text: text }));
  appendP2PLog("You", text);
  input.value = "";
}

// ====================== SEND FILE ======================
async function sendP2PFile() {
  const fileInput = document.getElementById("p2p-file-input");
  const prog = document.getElementById("p2p-transfer-progress");

  if (!fileInput.files.length || !dataChannel || dataChannel.readyState !== "open") return;

  const file = fileInput.files.item(0);

  dataChannel.send(JSON.stringify({
    type: "file-meta",
    name: file.name,
    size: file.size,
    mime: file.type
  }));

  appendP2PLog("You", `Sending "${file.name}"...`);

  const chunkSize = 65536;
  let offset = 0;
  const buffer = await file.arrayBuffer();

  while (offset < buffer.byteLength) {
    if (dataChannel.bufferedAmount > 8 * 1024 * 1024) {
      await new Promise(r => setTimeout(r, 50));
      continue;
    }

    const slice = buffer.slice(offset, offset + chunkSize);
    dataChannel.send(slice);
    offset += chunkSize;

    const pct = Math.min(100, Math.round((offset / buffer.byteLength) * 100));
    prog.style.color = "#047857";
    prog.innerText = `📤 Sending: ${pct}%`;
  }

  dataChannel.send(JSON.stringify({ type: "file-end" }));
  prog.style.color = "#059669";
  prog.innerText = `✅ "${file.name}" Sent Successfully!`;
}

// ====================== MAKE P2P FUNCTIONS GLOBAL ======================
window.createP2PRoom = createP2PRoom;
window.joinP2PRoom = joinP2PRoom;
window.sendP2PMessage = sendP2PMessage;
window.sendP2PFile = sendP2PFile;
window.copyP2PLink = copyP2PLink;

// ====================== AUTO JOIN FROM QR / INVITE LINK ======================
(function autoJoinFromLink() {
  const room = new URLSearchParams(location.search).get("room");
  if (!room) return;

  // Clean the URL so a refresh does not try to join again
  history.replaceState(null, "", location.pathname + "#p2p-section");

  document.getElementById("p2p-room-input").value = room;
  document.getElementById("p2p-section").scrollIntoView();
  joinP2PRoom(room);
})();
