import React, { useEffect, useRef, useState } from "react";

const API_URL = "https://rcp-ai.onrender.com";
const WS_URL = "wss://rcp-ai.onrender.com/ws/chat";

// =====================================================
// HELPERS
// =====================================================

const getCurrentUser = () => {
  return {
    id: localStorage.getItem("lifeos_user_id") || "",
    name: localStorage.getItem("lifeos_user_name") || "User",
  };
};

const formatTime = (date = new Date()) => {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const normalizeMessage = (message) => {
  return {
    ...message,

    id: String(message.id || ""),
    senderId: String(message.senderId || ""),
    receiverId: String(message.receiverId || ""),

    type: message.type || "message",

    text: message.text || "",

    audioData: message.audioData || "",
    audioUrl: message.audioUrl || "",
    mimeType: message.mimeType || "audio/webm",
    duration: Number(message.duration) || 0,

    fileUrl: message.fileUrl || "",
    fileName: message.fileName || "",
    fileSize: Number(message.fileSize) || 0,
    fileType: message.fileType || "application/octet-stream",
    extension: message.extension || "",

    status: message.status || "sent",

    edited: Boolean(message.edited),
    deleted: Boolean(message.deleted),

    time: message.time || "",
    timestamp: message.timestamp || new Date().toISOString(),

    senderName: message.senderName || "User",
  };
};

// =====================================================
// COMPONENT
// =====================================================

export default function Communication() {
  // ===================================================
  // USER
  // ===================================================

  const currentUser = getCurrentUser();

  const userId = currentUser.id;
  const userName = currentUser.name;
  const currentWorkspace = localStorage.getItem("lifeos_current_workspace") || "My Workspace";

  // ===================================================
  // STATE
  // ===================================================

  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);

  const [messages, setMessages] = useState([]);

  const [text, setText] = useState("");

  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [isConnected, setIsConnected] = useState(false);

  const [typing, setTyping] = useState(false);
  const [remoteTyping, setRemoteTyping] = useState(false);

  const [search, setSearch] = useState("");
  const [messageSearchOpen, setMessageSearchOpen] = useState(false);
  const [messageSearch, setMessageSearch] = useState("");

  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingText, setEditingText] = useState("");

  // ===================================================
  // AI STATE
  // ===================================================

  const [aiOpen, setAiOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState("");
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiResult, setAiResult] = useState("");
  const [aiTasks, setAiTasks] = useState([]);
  const [creatingTasks, setCreatingTasks] = useState(false);
  const [aiEvents, setAiEvents] = useState([]);
  const [creatingEvents, setCreatingEvents] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);

  // WebRTC calls
  const [callState, setCallState] = useState("idle");
  const [callType, setCallType] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callMuted, setCallMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [callHistory, setCallHistory] = useState([]);
  const [showCallHistory, setShowCallHistory] = useState(false);
  const [showContactMenu, setShowContactMenu] = useState(false);
  const [blockedContacts, setBlockedContacts] = useState([]);
  const [chatTheme, setChatTheme] = useState(() => localStorage.getItem("lifeos_chat_theme") || "emerald");
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState("photo");
  const [cameraRecording, setCameraRecording] = useState(false);

  // Profile / contacts / speech-to-text
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profile, setProfile] = useState({ name: userName, email: "", phone: "", about: "", language: "English", avatar: "" });
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [contactQuery, setContactQuery] = useState("");
  const [speechLanguage, setSpeechLanguage] = useState("en-IN");
  const [speechListening, setSpeechListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const profileAvatarInputRef = useRef(null);

  // ===================================================
  // VOICE RECORDING
  // ===================================================

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);

  // ===================================================
  // REFS
  // ===================================================

  const socketRef = useRef(null);

  const messagesEndRef = useRef(null);

  const fileInputRef = useRef(null);

  const onlineUserIdsRef = useRef(new Set());

  const typingTimerRef = useRef(null);

  const selectedContactRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const callPartnerRef = useRef(null);
  const callStartedAtRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const callTimerRef = useRef(null);
  const ringtoneIntervalRef = useRef(null);
  const ringtoneContextRef = useRef(null);
  const screenStreamRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const cameraVideoRef = useRef(null);
  const cameraRecorderRef = useRef(null);
  const cameraChunksRef = useRef([]);
  const messageInputRef = useRef(null);
  const speechRecognitionRef = useRef(null);

  // ===================================================
  // SELECTED CONTACT REF
  // ===================================================

  useEffect(() => {
    selectedContactRef.current = selectedContact;
  }, [selectedContact]);

  useEffect(() => {
    loadCommunicationPreferences();
    loadLifeOSProfile();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRecognition));
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onstart = () => setSpeechListening(true);
      recognition.onend = () => setSpeechListening(false);
      recognition.onerror = () => setSpeechListening(false);
      recognition.onresult = (event) => {
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
        }
        if (finalText) {
          setText((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${finalText}`);
          setTimeout(() => messageInputRef.current?.focus(), 0);
        }
      };
      speechRecognitionRef.current = recognition;
    }
    return () => { try { speechRecognitionRef.current?.stop(); } catch {} };
  }, [userId]);

  useEffect(() => {
    if (selectedContact?.id) loadChatTheme(selectedContact.id);
  }, [selectedContact?.id]);

  // ===================================================
  // COMMUNICATION UX: BLOCKS, THEMES, RINGTONE
  // ===================================================

  const chatThemes = {
    midnight: { name: "Midnight", bg: "#0b1220", mine: "#263b66" },
    ocean: { name: "Ocean", bg: "#071b2a", mine: "#075985" },
    emerald: { name: "Emerald", bg: "#071c17", mine: "#065f46" },
    violet: { name: "Violet", bg: "#160d25", mine: "#5b21b6" },
    graphite: { name: "Graphite", bg: "#151515", mine: "#303030" },
    rose: { name: "Rose", bg: "#220f18", mine: "#831843" },
    whatsapp: { name: "WhatsApp", bg: "#081c15", mine: "#075e54" },
    amoled: { name: "AMOLED", bg: "#000000", mine: "#202c33" },
  };

  const isBlocked = (id) => blockedContacts.includes(String(id));

  const loadCommunicationPreferences = () => {
    try {
      const blocked = JSON.parse(localStorage.getItem(`lifeos_blocked_${userId}`) || "[]");
      setBlockedContacts(Array.isArray(blocked) ? blocked.map(String) : []);
    } catch { setBlockedContacts([]); }
  };

  const toggleBlockContact = () => {
    if (!selectedContact?.id) return;
    const id = String(selectedContact.id);
    const next = isBlocked(id) ? blockedContacts.filter((x) => x !== id) : [...blockedContacts, id];
    setBlockedContacts(next);
    localStorage.setItem(`lifeos_blocked_${userId}`, JSON.stringify(next));
    setShowContactMenu(false);
    if (next.includes(id) && callState !== "idle") finishCall("blocked", true);
  };

  const loadChatTheme = (contactId) => {
    const saved = localStorage.getItem(`lifeos_chat_theme_${userId}_${contactId}`) || "midnight";
    setChatTheme(chatThemes[saved] ? saved : "midnight");
  };

  const changeChatTheme = (theme) => {
    setChatTheme(theme);
    if (selectedContact?.id) localStorage.setItem(`lifeos_chat_theme_${userId}_${selectedContact.id}`, theme);
    setShowThemePicker(false);
  };

  const stopRingtone = () => {
    if (ringtoneIntervalRef.current) clearInterval(ringtoneIntervalRef.current);
    ringtoneIntervalRef.current = null;
    try { ringtoneContextRef.current?.close(); } catch {}
    ringtoneContextRef.current = null;
  };

  // Original premium dual-tone ringtone for incoming calls.
  const playRingtonePulse = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ringtoneContextRef.current) ringtoneContextRef.current = new AudioCtx();
      const ctx = ringtoneContextRef.current;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      [660, 880, 660].forEach((frequency, index) => {
        const start = now + index * 0.16;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = index === 1 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.11, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(start); osc.stop(start + 0.15);
      });
    } catch {}
  };

  const startRingtone = () => {
    stopRingtone();
    playRingtonePulse();
    ringtoneIntervalRef.current = setInterval(playRingtonePulse, 1250);
  };

  const loadLifeOSProfile = async () => {
    try {
      const saved = JSON.parse(localStorage.getItem(`lifeos_profile_${userId}`) || "null");
      if (saved) setProfile((prev) => ({ ...prev, ...saved }));
      const response = await fetch(`${API_URL}/api/users`);
      const data = await response.json();
      const me = (data.users || []).find((u) => String(u.id) === String(userId));
      if (me) {
        const next = { name: me.name || userName, email: me.email || "", phone: me.phone || "", about: me.about || "", language: me.language || "English", avatar: me.avatar || "" };
        setProfile(next);
        localStorage.setItem(`lifeos_profile_${userId}`, JSON.stringify(next));
      }
    } catch (error) { console.warn("Profile load error", error); }
  };

  const uploadProfileAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return alert("Please select an image.");
    try {
      const formData = new FormData(); formData.append("file", file);
      const response = await fetch(`${API_URL}/api/upload`, { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.detail || "Image upload failed");
      setProfile((p) => ({ ...p, avatar: data.file?.url || "" }));
    } catch (error) { alert(error.message || "Unable to upload profile photo"); }
    finally { event.target.value = ""; }
  };

  const saveLifeOSProfile = async () => {
    try {
      setProfileSaving(true);
      const response = await fetch(`${API_URL}/api/users/${userId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Profile update failed");
      const updated = data.user || profile;
      setProfile(updated);
      localStorage.setItem(`lifeos_profile_${userId}`, JSON.stringify(updated));
      localStorage.setItem("lifeos_user_name", updated.name || userName);
      setProfileOpen(false);
      await loadContacts();
    } catch (error) { alert(error.message || "Unable to update profile"); } finally { setProfileSaving(false); }
  };

  const toggleSpeechToText = () => {
    if (!speechRecognitionRef.current) return alert("Speech-to-text is not supported in this browser.");
    try {
      if (speechListening) { speechRecognitionRef.current.stop(); return; }
      speechRecognitionRef.current.lang = speechLanguage;
      speechRecognitionRef.current.start();
    } catch {}
  };

  const addContactBySearch = async () => {
    const q = contactQuery.trim().toLowerCase();
    const found = contacts.find((c) => String(c.email || "").toLowerCase() === q || String(c.phone || "").replace(/\D/g, "") === q.replace(/\D/g, "") || String(c.name || "").toLowerCase() === q);
    if (!found) return alert("No LifeOS user found with that name, Gmail or mobile number.");
    try {
      const response = await fetch(`${API_URL}/api/contacts/${userId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contact_id: String(found.id) }) });
      if (!response.ok) throw new Error("Contact could not be saved");
    } catch (error) { console.warn("Contact API error", error); }
    const key = `lifeos_added_contacts_${userId}`;
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    if (!existing.includes(String(found.id))) { existing.push(String(found.id)); localStorage.setItem(key, JSON.stringify(existing)); }
    setSelectedContact(found); setAddContactOpen(false); setContactQuery("");
  };

  // ===================================================
  // CONTACT / PROFILE / SPEECH
  // ===================================================

  // ===================================================
  // SCROLL
  // ===================================================

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }, 50);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ===================================================
  // WEBRTC CALL ENGINE + CALL HISTORY
  // ===================================================

  const loadCallHistory = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("lifeos_call_history") || "[]");
      setCallHistory(Array.isArray(saved) ? saved : []);
    } catch { setCallHistory([]); }
  };

  const saveCallHistory = (entry) => {
    const old = (() => { try { return JSON.parse(localStorage.getItem("lifeos_call_history") || "[]"); } catch { return []; } })();
    const next = [entry, ...old].slice(0, 100);
    localStorage.setItem("lifeos_call_history", JSON.stringify(next));
    setCallHistory(next);
  };

  const sendCallSignal = (type, payload = {}) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return false;
    const receiverId = payload.receiverId || callPartnerRef.current?.id;
    if (!receiverId) return false;
    socketRef.current.send(JSON.stringify({ type, senderId: userId, senderName: userName, receiverId: String(receiverId), ...payload }));
    return true;
  };

  const cleanupCall = () => {
    stopRingtone();
    localStreamRef.current?.getTracks()?.forEach((t) => t.stop());
    remoteStreamRef.current?.getTracks()?.forEach((t) => t.stop());
    screenStreamRef.current?.getTracks()?.forEach((t) => t.stop());
    localStreamRef.current = null; remoteStreamRef.current = null; screenStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    try { peerConnectionRef.current?.close(); } catch {}
    peerConnectionRef.current = null;
    if (callTimerRef.current) clearInterval(callTimerRef.current);
    callTimerRef.current = null;
  };

  const finishCall = (status = "completed", notify = true) => {
    const partner = callPartnerRef.current;
    if (notify && partner) sendCallSignal("call_end", {});
    if (partner && callState !== "idle") {
      const duration = callStartedAtRef.current ? Math.floor((Date.now() - callStartedAtRef.current) / 1000) : 0;
      saveCallHistory({ id: `call_${Date.now()}`, type: callType || "voice", direction: incomingCall ? "incoming" : "outgoing", status, userId: String(partner.id), userName: partner.name || "User", duration, timestamp: new Date().toISOString() });
    }
    cleanupCall(); callPartnerRef.current = null; callStartedAtRef.current = null;
    setIncomingCall(null); setCallState("idle"); setCallType(null); setCallSeconds(0); setCallMuted(false); setCameraOff(false);
  };

  const createPeer = (partnerId) => {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] });
    pc.onicecandidate = (e) => { if (e.candidate) sendCallSignal("call_ice", { receiverId: partnerId, candidate: e.candidate }); };
    pc.ontrack = (e) => { remoteStreamRef.current = e.streams[0]; if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]; };
    pc.onconnectionstatechange = () => { if (["failed", "closed"].includes(pc.connectionState) && callState !== "idle") finishCall("failed", false); };
    peerConnectionRef.current = pc; return pc;
  };

  const startCall = async (type) => {
    const partner = selectedContactRef.current;
    if (!partner) return;
    if (isBlocked(partner.id)) return alert("This contact is blocked. Unblock them to call.");
    if (!partner.online) return alert("This user is offline.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia(type === "video" ? { audio: true, video: true } : { audio: true, video: false });
      localStreamRef.current = stream; callPartnerRef.current = partner; callStartedAtRef.current = Date.now();
      setCallType(type); setCallState("outgoing"); setCallSeconds(0); startRingtone();
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      const pc = createPeer(String(partner.id)); stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      sendCallSignal("call_offer", { receiverId: String(partner.id), callType: type, offer });
    } catch (e) { console.error(e); cleanupCall(); setCallState("idle"); alert("Please allow microphone/camera permission for calls."); }
  };

  const acceptCall = async () => {
    const incoming = incomingCall; if (!incoming) return;
    stopRingtone();
    try {
      const type = incoming.callType || "voice";
      const stream = await navigator.mediaDevices.getUserMedia(type === "video" ? { audio: true, video: true } : { audio: true, video: false });
      localStreamRef.current = stream; callPartnerRef.current = { id: String(incoming.senderId), name: incoming.senderName || "User" }; callStartedAtRef.current = Date.now();
      setCallType(type); setCallState("active"); setIncomingCall(null);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      const pc = createPeer(String(incoming.senderId)); stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(incoming.offer));
      const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
      sendCallSignal("call_answer", { receiverId: String(incoming.senderId), answer });
      callTimerRef.current = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    } catch (e) { console.error(e); if (incoming) sendCallSignal("call_reject", { receiverId: String(incoming.senderId), reason: "permission_denied" }); finishCall("rejected", false); }
  };

  const rejectCall = () => {
    if (!incomingCall) return;
    stopRingtone();
    const incoming = incomingCall;
    sendCallSignal("call_reject", { receiverId: String(incoming.senderId), reason: "rejected" });
    saveCallHistory({ id: `call_${Date.now()}`, type: incoming.callType || "voice", direction: "incoming", status: "rejected", userId: String(incoming.senderId), userName: incoming.senderName || "User", duration: 0, timestamp: new Date().toISOString() });
    setIncomingCall(null); setCallState("idle"); setCallType(null); callPartnerRef.current = null;
  };

  const toggleMute = () => { const t = localStreamRef.current?.getAudioTracks()?.[0]; if (!t) return; t.enabled = !t.enabled; setCallMuted(!t.enabled); };
  const toggleCamera = () => { const t = localStreamRef.current?.getVideoTracks()?.[0]; if (!t) return; t.enabled = !t.enabled; setCameraOff(!t.enabled); };
  const formatCallDuration = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  useEffect(() => { loadCallHistory(); }, []);

  // ===================================================
  // LOAD CONTACTS
  // ===================================================

  useEffect(() => {
    loadContacts();

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      stopVoiceRecording(true);
      stopRingtone();
      cameraStreamRef.current?.getTracks()?.forEach((t) => t.stop());
    };
  }, []);

  const loadContacts = async () => {
    try {
      setLoadingContacts(true);

      const response = await fetch(`${API_URL}/api/users`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load users");
      }

      const users = Array.isArray(data.users) ? data.users : [];

      const otherUsers = users
        .filter(
          (user) =>
            String(user.id) !== String(userId)
        )
        .map((user) => ({
          ...user,
          id: String(user.id),

          online: onlineUserIdsRef.current.has(
            String(user.id)
          ),
        }));

      setContacts(otherUsers);

      if (
        !selectedContactRef.current &&
        otherUsers.length > 0
      ) {
        setSelectedContact(otherUsers[0]);
      }
    } catch (error) {
      console.error("Contact loading error:", error);
    } finally {
      setLoadingContacts(false);
    }
  };

  // ===================================================
  // WEBSOCKET
  // ===================================================

  useEffect(() => {
    if (!userId) {
      return;
    }

    connectWebSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [userId]);

  const connectWebSocket = () => {
    try {
      const socket = new WebSocket(WS_URL);

      socketRef.current = socket;

      socket.onopen = () => {
        console.log("🟢 LifeOS WebSocket connected");

        setIsConnected(true);

        socket.send(
          JSON.stringify({
            type: "user_join",
            userId,
            name: userName,
          })
        );
      };

      socket.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);

          handleSocketMessage(data);
        } catch (error) {
          console.error("WebSocket JSON error:", error);
        }
      };

      socket.onerror = (error) => {
        console.error("WebSocket error:", error);

        setIsConnected(false);
      };

      socket.onclose = () => {
        console.log("🔴 LifeOS WebSocket disconnected");

        setIsConnected(false);

        setTimeout(() => {
          if (socketRef.current === socket) {
            connectWebSocket();
          }
        }, 3000);
      };
    } catch (error) {
      console.error("WebSocket connection failed:", error);
    }
  };

  // ===================================================
  // SOCKET MESSAGE HANDLER
  // ===================================================

  const handleSocketMessage = async (data) => {
    // CONNECTION
    if (data.type === "connection_success") {
      console.log("Connected as:", data.userId);
      return;
    }

    // USER LIST
    if (data.type === "user_list") {
      const onlineIds = new Set(
        (data.users || []).map((user) => String(user.id))
      );

      onlineUserIdsRef.current = onlineIds;

      setContacts((prev) =>
        prev.map((contact) => ({
          ...contact,
          online: onlineIds.has(String(contact.id)),
        }))
      );

      return;
    }

    // USER STATUS
    if (data.type === "user_status") {
      const changedId = String(data.userId);

      if (data.status === "online") {
        onlineUserIdsRef.current.add(changedId);
      } else {
        onlineUserIdsRef.current.delete(changedId);
      }

      setContacts((prev) =>
        prev.map((contact) =>
          String(contact.id) === changedId
            ? {
                ...contact,
                online: data.status === "online",
              }
            : contact
        )
      );

      return;
    }

    // NORMAL MESSAGE
    if (data.type === "call_offer") {
      if (isBlocked(data.senderId)) {
        sendCallSignal("call_reject", { receiverId: String(data.senderId), reason: "blocked" });
        return;
      }
      setIncomingCall(data); callPartnerRef.current = { id: String(data.senderId), name: data.senderName || "User" }; setCallType(data.callType || "voice"); setCallState("incoming"); startRingtone(); return;
    }
    if (data.type === "call_answer") {
      if (peerConnectionRef.current && data.answer) { stopRingtone(); await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer)); setCallState("active"); if (!callTimerRef.current) callTimerRef.current = setInterval(() => setCallSeconds((s) => s + 1), 1000); } return;
    }
    if (data.type === "call_ice") {
      if (peerConnectionRef.current && data.candidate) { try { await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (e) { console.warn(e); } } return;
    }
    if (data.type === "call_reject") { alert(`${data.senderName || "User"} rejected the call.`); finishCall("rejected", false); return; }
    if (data.type === "call_end") { finishCall("completed", false); return; }

    if (data.type === "message") {
      const message = normalizeMessage(data);

      const selected = selectedContactRef.current;

      if (
        selected &&
        String(message.senderId) === String(selected.id)
      ) {
        setMessages((prev) => {
          if (
            prev.some(
              (item) =>
                String(item.id) === String(message.id)
            )
          ) {
            return prev;
          }

          return [...prev, message];
        });

        sendReadReceipt(
          message.id,
          message.senderId
        );
      }

      return;
    }

    // MESSAGE SENT
    if (data.type === "message_sent") {
      const message = normalizeMessage(data);

      setMessages((prev) => {
        const index = prev.findIndex(
          (item) =>
            String(item.id) === String(message.id)
        );

        if (index === -1) {
          return [...prev, message];
        }

        const updated = [...prev];

        updated[index] = message;

        return updated;
      });

      return;
    }

    // VOICE RECEIVED
    if (data.type === "voice_message") {
      const message = normalizeMessage({
        ...data,
        type: "voice_message",
      });

      const selected = selectedContactRef.current;

      if (
        selected &&
        String(message.senderId) === String(selected.id)
      ) {
        setMessages((prev) => {
          if (
            prev.some(
              (item) =>
                String(item.id) === String(message.id)
            )
          ) {
            return prev;
          }

          return [...prev, message];
        });

        sendReadReceipt(
          message.id,
          message.senderId
        );
      }

      return;
    }

    // VOICE SENT
    if (data.type === "voice_message_sent") {
      const message = normalizeMessage({
        ...data,
        type: "voice_message",
      });

      setMessages((prev) => {
        const index = prev.findIndex(
          (item) =>
            String(item.id) === String(message.id)
        );

        if (index === -1) {
          return [...prev, message];
        }

        const updated = [...prev];

        updated[index] = message;

        return updated;
      });

      return;
    }

    // FILE RECEIVED
    if (data.type === "file_message") {
      const message = normalizeMessage({
        ...data,
        type: "file_message",
      });

      const selected = selectedContactRef.current;

      if (
        selected &&
        String(message.senderId) === String(selected.id)
      ) {
        setMessages((prev) => {
          if (
            prev.some(
              (item) =>
                String(item.id) === String(message.id)
            )
          ) {
            return prev;
          }

          return [...prev, message];
        });

        sendReadReceipt(
          message.id,
          message.senderId
        );
      }

      return;
    }

    // FILE SENT
    if (data.type === "file_message_sent") {
      const message = normalizeMessage({
        ...data,
        type: "file_message",
      });

      setMessages((prev) => {
        const index = prev.findIndex(
          (item) =>
            String(item.id) === String(message.id)
        );

        if (index === -1) {
          return [...prev, message];
        }

        const updated = [...prev];

        updated[index] = message;

        return updated;
      });

      return;
    }

    // READ
    if (data.type === "message_read") {
      setMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(data.messageId)
            ? {
                ...message,
                status: "read",
              }
            : message
        )
      );

      return;
    }

    // TYPING
    if (data.type === "typing") {
      const selected = selectedContactRef.current;

      if (
        selected &&
        String(data.senderId) === String(selected.id)
      ) {
        setRemoteTyping(Boolean(data.isTyping));
      }

      return;
    }

    // EDIT
    if (data.type === "message_edited") {
      const edited = normalizeMessage(data.message);

      setMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(edited.id)
            ? edited
            : message
        )
      );

      return;
    }

    // DELETE
    if (data.type === "message_deleted") {
      setMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(data.messageId)
            ? {
                ...message,
                deleted: true,
                text: "This message was deleted.",
                audioData: "",
                fileUrl: "",
              }
            : message
        )
      );

      return;
    }
  };

  // ===================================================
  // SELECT CONTACT
  // ===================================================

  useEffect(() => {
    if (selectedContact?.id) {
      const latest = contacts.find((contact) => String(contact.id) === String(selectedContact.id));
      if (latest && latest.online !== selectedContact.online) {
        setSelectedContact(latest);
      }
      loadChatHistory(selectedContact.id);

      setRemoteTyping(false);

      // Reset AI when contact changes
      setAiResult("");
      setAiMode("");
    }
  }, [selectedContact?.id]);

  const selectContact = (contact) => {
    setSelectedContact(contact);
    setShowContactMenu(false);
    setShowThemePicker(false);

    setMessages([]);

    setEditingMessageId(null);
    setEditingText("");

    setRemoteTyping(false);

    setAiResult("");
    setAiMode("");
    loadChatTheme(contact.id);
  };

  // ===================================================
  // LOAD CHAT HISTORY
  // ===================================================

  const loadChatHistory = async (contactId) => {
    try {
      setLoadingMessages(true);

      const response = await fetch(
        `${API_URL}/api/messages/${userId}/${contactId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load messages"
        );
      }

      const history = Array.isArray(data.messages)
        ? data.messages
        : [];

      setMessages(history.map(normalizeMessage));
    } catch (error) {
      console.error("Chat history error:", error);

      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  };

  // ===================================================
  // SEND TEXT MESSAGE
  // ===================================================

  const sendMessage = () => {
    const messageText = text.trim();

    if (!messageText) {
      return;
    }

    if (!selectedContact?.id) {
      alert("Please select a contact.");
      return;
    }

    if (isBlocked(selectedContact.id)) {
      alert("This contact is blocked. Unblock them to send messages.");
      return;
    }

    if (
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      alert("Not connected to server.");
      return;
    }

    const now = new Date();

    const message = {
      type: "message",

      id: "msg_" + crypto.randomUUID(),

      senderId: userId,
      senderName: userName,

      receiverId: selectedContact.id,

      text: messageText,

      time: formatTime(now),

      timestamp: now.toISOString(),
    };

    setMessages((prev) => [
      ...prev,
      normalizeMessage(message),
    ]);

    socketRef.current.send(
      JSON.stringify(message)
    );

    setText("");

    sendTypingStatus(false);

    scrollToBottom();
  };


  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("ai") === "1") {
      setAiOpen(true);
      setAiMode("ask");
      window.history.replaceState({}, "", "/communication");
    }
  }, []);

  useEffect(() => {
    if (selectedContact && messageInputRef.current) {
      const timer = window.setTimeout(() => messageInputRef.current?.focus(), 120);
      return () => window.clearTimeout(timer);
    }
  }, [selectedContact]);

  // ===================================================
  // ENTER SEND
  // ===================================================

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      sendMessage();
    }
  };

  // ===================================================
  // TYPING
  // ===================================================

  const handleTextChange = (event) => {
    const value = event.target.value;

    setText(value);

    if (!selectedContact) {
      return;
    }

    sendTypingStatus(value.length > 0);

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    typingTimerRef.current = setTimeout(() => {
      sendTypingStatus(false);
    }, 1200);
  };

  const sendTypingStatus = (isTyping) => {
    if (!selectedContact?.id) {
      return;
    }

    if (
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    socketRef.current.send(
      JSON.stringify({
        type: "typing",

        senderId: userId,
        senderName: userName,

        receiverId: selectedContact.id,

        isTyping,
      })
    );
  };

  // ===================================================
  // READ RECEIPT
  // ===================================================

  const sendReadReceipt = (messageId, receiverId) => {
    if (
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    socketRef.current.send(
      JSON.stringify({
        type: "read",

        messageId,

        receiverId,

        readerId: userId,
      })
    );
  };

  // ===================================================
  // VOICE RECORDING
  // ===================================================

  const startVoiceRecording = async () => {
    try {
      if (!selectedContact?.id) {
        alert("Please select a contact first.");
        return;
      }

      if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        alert(
          "Microphone is not supported by this browser."
        );

        return;
      }

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

      const recorder = new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(
            event.data
          );
        }
      };

      recorder.onstop = async () => {
        stream
          .getTracks()
          .forEach((track) => track.stop());
      };

      recorder.start();

      setIsRecording(true);

      setRecordingTime(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(
          (prev) => prev + 1
        );
      }, 1000);
    } catch (error) {
      console.error(
        "Microphone error:",
        error
      );

      alert(
        "Microphone permission is required."
      );
    }
  };

  const stopVoiceRecording = (silent = false) => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    if (recordingTimerRef.current) {
      clearInterval(
        recordingTimerRef.current
      );

      recordingTimerRef.current = null;
    }

    setIsRecording(false);

    if (!silent) {
      setTimeout(
        sendVoiceMessage,
        200
      );
    }
  };

  const cancelVoiceRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    if (recordingTimerRef.current) {
      clearInterval(
        recordingTimerRef.current
      );

      recordingTimerRef.current = null;
    }

    audioChunksRef.current = [];

    setIsRecording(false);

    setRecordingTime(0);
  };

  // ===================================================
  // BLOB -> BASE64
  // ===================================================

  const blobToBase64 = (blob) => {
    return new Promise(
      (resolve, reject) => {
        const reader = new FileReader();

        reader.onloadend = () => {
          resolve(reader.result);
        };

        reader.onerror = reject;

        reader.readAsDataURL(blob);
      }
    );
  };

  // ===================================================
  // SEND VOICE
  // ===================================================

  const sendVoiceMessage = async () => {
    try {
      const chunks = audioChunksRef.current;

      if (!chunks.length) {
        return;
      }

      if (!selectedContact?.id) {
        return;
      }

      if (
        !socketRef.current ||
        socketRef.current.readyState !== WebSocket.OPEN
      ) {
        alert("Not connected to server.");
        return;
      }

      setSending(true);

      const blob = new Blob(
        chunks,
        {
          type: "audio/webm",
        }
      );

      const audioData =
        await blobToBase64(blob);

      const now = new Date();

      const message = {
        type: "voice_message",

        id:
          "voice_" +
          crypto.randomUUID(),

        senderId: userId,
        senderName: userName,

        receiverId:
          selectedContact.id,

        audioData,

        mimeType: blob.type,

        duration: recordingTime,

        time: formatTime(now),

        timestamp: now.toISOString(),
      };

      setMessages((prev) => [
        ...prev,
        normalizeMessage(message),
      ]);

      socketRef.current.send(
        JSON.stringify(message)
      );

      audioChunksRef.current = [];

      setRecordingTime(0);
    } catch (error) {
      console.error(
        "Voice message error:",
        error
      );

      alert(
        "Unable to send voice message."
      );
    } finally {
      setSending(false);
    }
  };

  // ===================================================
  // CAMERA + LIVE MEDIA SHARING
  // ===================================================

  const openCamera = async (mode = "photo") => {
    if (!selectedContact?.id) return alert("Please select a contact first.");
    if (isBlocked(selectedContact.id)) return alert("This contact is blocked.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: mode === "video" });
      cameraStreamRef.current = stream;
      setCameraMode(mode);
      setCameraOpen(true);
      setCameraRecording(false);
      setTimeout(() => { if (cameraVideoRef.current) cameraVideoRef.current.srcObject = stream; }, 50);
    } catch (error) {
      console.error(error);
      alert("Camera permission is required. Please allow camera access in the browser.");
    }
  };

  const closeCamera = () => {
    cameraRecorderRef.current?.state !== "inactive" && cameraRecorderRef.current?.stop?.();
    cameraStreamRef.current?.getTracks()?.forEach((t) => t.stop());
    cameraStreamRef.current = null;
    if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null;
    setCameraOpen(false); setCameraRecording(false);
  };

  const uploadMediaBlob = async (blob, filename) => {
    const file = new File([blob], filename, { type: blob.type || "application/octet-stream" });
    const formData = new FormData(); formData.append("file", file);
    const response = await fetch(`${API_URL}/api/upload`, { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Upload failed");
    const message = { type: "file_message", id: `media_${crypto.randomUUID()}`, senderId: userId, senderName: userName, receiverId: selectedContact.id, fileUrl: data.url, fileName: filename, fileSize: file.size, fileType: file.type, extension: filename.split(".").pop() || "", time: formatTime(), timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, normalizeMessage(message)]);
    if (socketRef.current?.readyState === WebSocket.OPEN) socketRef.current.send(JSON.stringify(message));
  };

  const capturePhoto = async () => {
    const video = cameraVideoRef.current;
    if (!video || video.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280; canvas.height = video.videoHeight || 720;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try { setSending(true); await uploadMediaBlob(blob, `lifeos_photo_${Date.now()}.jpg`); closeCamera(); }
      catch (e) { alert(e.message || "Unable to send photo."); }
      finally { setSending(false); }
    }, "image/jpeg", 0.9);
  };

  const startLiveVideoRecording = () => {
    const stream = cameraStreamRef.current;
    if (!stream) return;
    try {
      const options = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? { mimeType: "video/webm;codecs=vp9,opus" } : { mimeType: "video/webm" };
      const recorder = new MediaRecorder(stream, options);
      cameraChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size) cameraChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        const blob = new Blob(cameraChunksRef.current, { type: recorder.mimeType || "video/webm" });
        try { setSending(true); await uploadMediaBlob(blob, `lifeos_video_${Date.now()}.webm`); closeCamera(); }
        catch (e) { alert(e.message || "Unable to send video."); }
        finally { setSending(false); }
      };
      cameraRecorderRef.current = recorder; recorder.start(250); setCameraRecording(true);
    } catch (e) { alert("Video recording is not supported by this browser."); }
  };

  const stopLiveVideoRecording = () => {
    if (cameraRecorderRef.current?.state !== "inactive") cameraRecorderRef.current.stop();
    setCameraRecording(false);
  };

  const toggleScreenShare = async () => {
    if (callType !== "video" || !peerConnectionRef.current) return;
    try {
      const sender = peerConnectionRef.current.getSenders().find((s) => s.track?.kind === "video");
      if (!sender) return;
      if (screenSharing) {
        const cameraTrack = localStreamRef.current?.getVideoTracks()?.[0];
        if (cameraTrack) {
          await sender.replaceTrack(cameraTrack);
          if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
        }
        screenStreamRef.current?.getTracks()?.forEach((t) => t.stop());
        screenStreamRef.current = null;
        setScreenSharing(false);
        return;
      }
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const screenTrack = display.getVideoTracks()[0];
      screenStreamRef.current = display;
      await sender.replaceTrack(screenTrack);
      if (localVideoRef.current) localVideoRef.current.srcObject = display;
      screenTrack.onended = async () => {
        try {
          const cameraTrack = localStreamRef.current?.getVideoTracks()?.[0];
          if (cameraTrack && peerConnectionRef.current) {
            const videoSender = peerConnectionRef.current.getSenders().find((item) => item.track?.kind === "video");
            if (videoSender) await videoSender.replaceTrack(cameraTrack);
            if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
          }
        } catch {}
        screenStreamRef.current = null;
        setScreenSharing(false);
      };
      setScreenSharing(true);
    } catch (e) { console.warn("Screen share cancelled", e); }
  };

  // ===================================================
  // FILE SHARING
  // ===================================================

  const openFilePicker = () => {
    if (!selectedContact?.id) {
      alert("Please select a contact first.");
      return;
    }

    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const MAX_FILE_SIZE =
      25 * 1024 * 1024;

    if (file.size > MAX_FILE_SIZE) {
      alert(
        "File is too large. Maximum size is 25 MB."
      );

      event.target.value = "";

      return;
    }

    if (!selectedContact?.id) {
      alert("Please select a contact first.");

      event.target.value = "";

      return;
    }

    try {
      setSending(true);

      const formData = new FormData();

      formData.append("file", file);

      const uploadResponse = await fetch(
        `${API_URL}/api/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData =
        await uploadResponse.json();

      if (
        !uploadResponse.ok ||
        !uploadData.success
      ) {
        throw new Error(
          uploadData.detail ||
            "File upload failed."
        );
      }

      const uploadedFile =
        uploadData.file;

      const now = new Date();

      const fileMessage = {
        type: "file_message",

        id:
          "file_" +
          crypto.randomUUID(),

        senderId: userId,

        senderName: userName,

        receiverId:
          selectedContact.id,

        fileUrl:
          uploadedFile.url,

        fileName:
          uploadedFile.originalName,

        fileSize:
          uploadedFile.size,

        fileType:
          file.type ||
          "application/octet-stream",

        extension:
          uploadedFile.extension,

        text:
          uploadedFile.originalName,

        time:
          formatTime(now),

        timestamp:
          now.toISOString(),
      };

      setMessages((prev) => [
        ...prev,
        normalizeMessage(
          fileMessage
        ),
      ]);

      if (
        socketRef.current &&
        socketRef.current.readyState ===
          WebSocket.OPEN
      ) {
        socketRef.current.send(
          JSON.stringify(
            fileMessage
          )
        );
      } else {
        throw new Error(
          "WebSocket is not connected."
        );
      }
    } catch (error) {
      console.error(
        "File sharing error:",
        error
      );

      alert(
        error.message ||
          "Unable to send file."
      );
    } finally {
      setSending(false);

      event.target.value = "";
    }
  };

  // ===================================================
  // EDIT MESSAGE
  // ===================================================

  const startEditing = (message) => {
    if (
      message.senderId !==
      userId
    ) {
      return;
    }

    if (
      message.type !==
      "message"
    ) {
      return;
    }

    setEditingMessageId(
      message.id
    );

    setEditingText(
      message.text
    );
  };

  const cancelEditing = () => {
    setEditingMessageId(null);

    setEditingText("");
  };

  const saveEditedMessage = () => {
    const newText =
      editingText.trim();

    if (!newText) {
      return;
    }

    if (
      !socketRef.current ||
      socketRef.current.readyState !==
        WebSocket.OPEN
    ) {
      return;
    }

    socketRef.current.send(
      JSON.stringify({
        type:
          "edit_message",

        messageId:
          editingMessageId,

        text: newText,
      })
    );

    setMessages((prev) =>
      prev.map((message) =>
        String(message.id) ===
        String(editingMessageId)
          ? {
              ...message,
              text: newText,
              edited: true,
            }
          : message
      )
    );

    cancelEditing();
  };

  // ===================================================
  // DELETE MESSAGE
  // ===================================================

  const deleteMessage = (
    messageId
  ) => {
    const confirmDelete =
      window.confirm(
        "Delete this message?"
      );

    if (!confirmDelete) {
      return;
    }

    if (
      !socketRef.current ||
      socketRef.current.readyState !==
        WebSocket.OPEN
    ) {
      return;
    }

    socketRef.current.send(
      JSON.stringify({
        type:
          "delete_message",

        messageId,
      })
    );

    setMessages((prev) =>
      prev.map((message) =>
        String(message.id) ===
        String(messageId)
          ? {
              ...message,
              deleted: true,
              text:
                "This message was deleted.",
              audioData: "",
              fileUrl: "",
            }
          : message
      )
    );
  };

  // ===================================================
  // CLEAR CHAT
  // ===================================================

  const clearChat = async () => {
    if (!selectedContact?.id) {
      return;
    }

    const confirmClear =
      window.confirm(
        "Clear this entire chat?"
      );

    if (!confirmClear) {
      return;
    }

    try {
      const response =
        await fetch(
          `${API_URL}/api/chat/${userId}/${selectedContact.id}`,
          {
            method: "DELETE",
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Unable to clear chat."
        );
      }

      setMessages([]);

      setAiResult("");
      setAiMode("");
    } catch (error) {
      console.error(
        "Clear chat error:",
        error
      );

      alert(
        "Unable to clear chat."
      );
    }
  };

  // ===================================================
  // AI ASSISTANT
  // ===================================================

  const getTextMessagesForAI = () => {
    return messages
      .filter(
        (message) =>
          !message.deleted &&
          message.type === "message" &&
          message.text?.trim()
      )
      .map((message) => ({
        sender:
          String(message.senderId) ===
          String(userId)
            ? "You"
            : message.senderName ||
              selectedContact?.name ||
              "Contact",
        text: message.text.trim(),
        timestamp: message.timestamp,
      }));
  };

  const runAIAnalysis = async (mode) => {
    setAiOpen(true);
    setAiMode(mode);
    setAiLoading(true);
    setAiResult("");
    setAiTasks([]);

    const chatMessages = getTextMessagesForAI();

    if (chatMessages.length === 0) {
      setAiResult(
        "या chat मध्ये analyze करण्यासाठी text messages उपलब्ध नाहीत."
      );
      setAiLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/ai/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode,
          messages: chatMessages.slice(-100),
        }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok || !data.success) {
        throw new Error(data.detail || "Gemini AI request failed.");
      }

      setAiResult(
        data.result?.trim() ||
          "Gemini AI ने कोणताही result return केला नाही."
      );
    } catch (error) {
      console.error("Gemini AI analysis error:", error);
      setAiResult(
        error.message || "Gemini AI analysis करण्यात problem आली."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const askLifeOSAI = async () => {
    const question = aiQuestion.trim();
    if (!question) return;
    setAiOpen(true);
    setAiMode("ask");
    setAiLoading(true);
    setAiResult("");
    try {
      const response = await fetch(`${API_URL}/api/ai/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, messages: getTextMessagesForAI().slice(-100) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.detail || "AI request failed.");
      setAiResult(data.result || "AI returned no answer.");
      setAiQuestion("");
    } catch (error) {
      setAiResult(error.message || "Unable to ask LifeOS AI.");
    } finally {
      setAiLoading(false);
    }
  };

  const generateAITasks = async () => {
    setAiOpen(true);
    setAiMode("tasks");
    setAiLoading(true);
    setAiResult("");
    setAiTasks([]);

    const chatMessages = getTextMessagesForAI();

    if (chatMessages.length === 0) {
      setAiResult(
        "या chat मध्ये tasks तयार करण्यासाठी text messages उपलब्ध नाहीत."
      );
      setAiLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/ai/actions/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: chatMessages.slice(-100),
        }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok || !data.success) {
        throw new Error(data.detail || "AI task generation failed.");
      }

      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      setAiTasks(tasks);

      if (tasks.length === 0) {
        setAiResult(
          "Gemini ला या conversation मधून कोणतेही clear tasks सापडले नाहीत."
        );
      } else {
        setAiResult(`${tasks.length} task(s) Gemini ने identify केले.`);
      }
    } catch (error) {
      console.error("AI task generation error:", error);
      setAiResult(
        error.message || "AI tasks generate करण्यात problem आली."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const generateAIEvents = async () => {
    setAiOpen(true);
    setAiMode("events");
    setAiLoading(true);
    setAiResult("");
    setAiEvents([]);

    const chatMessages = getTextMessagesForAI();
    if (chatMessages.length === 0) {
      setAiResult("या chat मध्ये events शोधण्यासाठी text messages उपलब्ध नाहीत.");
      setAiLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/ai/actions/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatMessages.slice(-100) }),
      });
      let data = {};
      try { data = await response.json(); } catch { data = {}; }
      if (!response.ok || !data.success) {
        throw new Error(data.detail || "AI event generation failed.");
      }
      const events = Array.isArray(data.events) ? data.events : [];
      setAiEvents(events);
      setAiResult(events.length ? `${events.length} event(s) Gemini ने identify केले.` : "Gemini ला या conversation मधून कोणतेही clear events सापडले नाहीत.");
    } catch (error) {
      console.error("AI event generation error:", error);
      setAiResult(error.message || "AI events generate करण्यात problem आली.");
    } finally {
      setAiLoading(false);
    }
  };

  const createAIEvents = () => {
    if (!aiEvents.length) return;
    setCreatingEvents(true);
    try {
      let existingEvents = [];
      try {
        const stored = JSON.parse(localStorage.getItem("lifeos_events") || "[]");
        existingEvents = Array.isArray(stored) ? stored : [];
      } catch { existingEvents = []; }

      const newEvents = aiEvents.map((event) => ({
        id: `ai_event_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: event.title || "AI Generated Event",
        description: event.description || "",
        date: event.date || "",
        time: event.time || "",
        endTime: event.endTime || "",
        location: event.location || "",
        participants: Array.isArray(event.participants) ? event.participants : [],
        workspace: currentWorkspace,
        source: "AI",
        aiGenerated: true,
        createdAt: new Date().toISOString(),
      }));

      const merged = [...existingEvents];
      newEvents.forEach((newEvent) => {
        const duplicate = merged.some((old) =>
          old.title === newEvent.title && old.date === newEvent.date && old.time === newEvent.time && old.workspace === newEvent.workspace
        );
        if (!duplicate) merged.push(newEvent);
      });
      localStorage.setItem("lifeos_events", JSON.stringify(merged));
      window.dispatchEvent(new Event("lifeos_events_updated"));
      window.dispatchEvent(new CustomEvent("lifeos_ai_event_created", { detail: newEvents }));
      setAiResult(`✅ ${newEvents.length} event(s) successfully added to LifeOS Calendar.`);
      setAiEvents([]);
    } catch (error) {
      console.error("Create AI events error:", error);
      setAiResult(error.message || "AI events save करण्यात problem आली.");
    } finally {
      setCreatingEvents(false);
    }
  };

  const createAITasks = () => {
    if (!aiTasks.length) return;

    setCreatingTasks(true);

    try {
      let existingTasks = [];

      try {
        const storedTasks = JSON.parse(
          localStorage.getItem("lifeos_tasks") || "[]"
        );
        existingTasks = Array.isArray(storedTasks) ? storedTasks : [];
      } catch (parseError) {
        console.error("Existing tasks JSON error:", parseError);
        existingTasks = [];
      }

      const newTasks = aiTasks.map((task) => ({
        id: `ai_task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: task.title || "AI Generated Task",
        description: task.description || "",
        priority: task.priority || "low",
        deadline: task.deadline || "",
        status: "pending",
        completed: false,
        source: "AI",
        createdAt: new Date().toISOString(),
      }));

      localStorage.setItem(
        "lifeos_tasks",
        JSON.stringify([...existingTasks, ...newTasks])
      );

      window.dispatchEvent(new Event("tasksUpdated"));

      setAiResult(
        `✅ ${newTasks.length} task(s) successfully added to LifeOS Tasks.`
      );
      setAiTasks([]);
    } catch (error) {
      console.error("Create AI tasks error:", error);
      setAiResult("Tasks save करण्यात problem आली.");
    } finally {
      setCreatingTasks(false);
    }
  };

  // ===================================================
  // FILTER CONTACTS
  // ===================================================

  const filteredContacts =
    contacts.filter(
      (contact) =>
        contact.name
          ?.toLowerCase()
          .includes(
            search.toLowerCase()
          ) ||
        contact.email
          ?.toLowerCase()
          .includes(
            search.toLowerCase()
          )
    );

  // ===================================================
  // FILE URL
  // ===================================================

  const getFileUrl = (
    fileUrl
  ) => {
    if (!fileUrl) {
      return "";
    }

    if (
      fileUrl.startsWith(
        "http://"
      ) ||
      fileUrl.startsWith(
        "https://"
      )
    ) {
      return fileUrl;
    }

    return `${API_URL}${fileUrl}`;
  };

  // ===================================================
  // FILE ICON
  // ===================================================

  const getFileIcon = (
    extension = "",
    type = ""
  ) => {
    const ext =
      extension.toLowerCase();

    if (
      type.startsWith("image/") ||
      [
        ".jpg",
        ".jpeg",
        ".png",
        ".gif",
        ".webp",
        ".bmp",
      ].includes(ext)
    ) {
      return "🖼️";
    }

    if (
      type.includes("pdf") ||
      ext === ".pdf"
    ) {
      return "📕";
    }

    if (
      type.includes("word") ||
      [".doc", ".docx"].includes(ext)
    ) {
      return "📘";
    }

    if (
      type.includes("sheet") ||
      [
        ".xls",
        ".xlsx",
        ".csv",
      ].includes(ext)
    ) {
      return "📗";
    }

    if (
      type.includes("presentation") ||
      [".ppt", ".pptx"].includes(ext)
    ) {
      return "📙";
    }

    if (
      type.startsWith("audio/") ||
      [
        ".mp3",
        ".wav",
        ".ogg",
        ".m4a",
      ].includes(ext)
    ) {
      return "🎵";
    }

    if (
      type.startsWith("video/") ||
      [
        ".mp4",
        ".webm",
        ".mov",
      ].includes(ext)
    ) {
      return "🎬";
    }

    if (
      [
        ".zip",
        ".rar",
        ".7z",
      ].includes(ext)
    ) {
      return "🗜️";
    }

    return "📄";
  };

  // ===================================================
  // FORMAT VOICE DURATION
  // ===================================================

  const formatDuration = (
    seconds
  ) => {
    const sec =
      Number(seconds || 0);

    const minutes =
      Math.floor(sec / 60);

    const remaining =
      Math.floor(sec % 60);

    return `${String(
      minutes
    ).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  // ===================================================
  // RENDER
  // ===================================================

  const visibleMessages = messageSearch.trim()
    ? messages.filter((message) =>
        `${message.text || ""} ${message.fileName || ""}`
          .toLowerCase()
          .includes(messageSearch.trim().toLowerCase())
      )
    : messages;

  return (
    <div className="communication-page">

      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className="communication-sidebar">

        <div className="sidebar-header">

          <div>
            <h2>Communication</h2>

            <div className="connection-status">

              <span
                className={
                  isConnected
                    ? "status-dot online"
                    : "status-dot offline"
                }
              />

              {isConnected
                ? "Connected"
                : "Connecting..."}
            </div>
          </div>

        </div>

        <div className="sidebar-quick-actions">
          <button onClick={() => { window.location.href = "/dashboard"; }}>🏠 <span>Home</span></button>
          <button onClick={() => setProfileOpen(true)}>👤 <span>My Profile</span></button>
          <button onClick={() => setAddContactOpen(true)}>＋ <span>Add Contact</span></button>
        </div>

        {/* SEARCH */}

        <div className="contact-search">

          <span>🔎</span>

          <input
            type="text"
            placeholder="Search contacts..."
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
          />

        </div>

        {/* CONTACTS */}

        <div className="contacts-list">

          {loadingContacts ? (
            <div className="empty-state">
              Loading contacts...
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="empty-state">
              No contacts found.
            </div>
          ) : (
            filteredContacts.map(
              (contact) => (
                <button
                  key={contact.id}
                  className={
                    selectedContact?.id ===
                    contact.id
                      ? "contact-item active"
                      : "contact-item"
                  }
                  onClick={() =>
                    selectContact(
                      contact
                    )
                  }
                >

                  <div className="avatar">

                    {contact.avatar ? <img src={getFileUrl(contact.avatar)} alt="" className="avatar-image" /> : contact.name
                      ?.charAt(0)
                      ?.toUpperCase() ||
                      "U"}

                    <span
                      className={
                        contact.online
                          ? "presence online"
                          : "presence offline"
                      }
                    />

                  </div>

                  <div className="contact-info">

                    <div className="contact-name">
                      {contact.name}
                    </div>

                    <div className="contact-email">
                      {contact.online
                        ? "Online"
                        : "Offline"}
                    </div>

                  </div>

                </button>
              )
            )
          )}

        </div>

      </aside>

      {/* =================================================
          CHAT AREA
      ================================================= */}

      <main className={`communication-chat chat-theme-${chatTheme}`}>

        {!selectedContact ? (
          <div className="welcome-chat">

            <div className="welcome-icon">
              💬
            </div>

            <h2>
              Welcome to LifeOS AI
            </h2>

            <p>
              Select a contact to start communicating.
            </p>

          </div>
        ) : (
          <>
            {/* ===========================================
                CHAT HEADER
            =========================================== */}

            <header className="chat-header">

              <div className="chat-user">

                <div className="avatar large">

                  {selectedContact.name
                    ?.charAt(0)
                    ?.toUpperCase() ||
                    "U"}

                  <span
                    className={
                      selectedContact.online
                        ? "presence online"
                        : "presence offline"
                    }
                  />

                </div>

                <div>

                  <h3>
                    {selectedContact.name}
                  </h3>

                  <span className="chat-user-status">

                    {remoteTyping
                      ? "typing a message..."
                      : selectedContact.online
                      ? "Online"
                      : "Offline"}

                  </span>

                </div>

              </div>

              {/* CHAT ACTIONS */}

              <div className="chat-actions">

                <button
                  title="Search messages"
                  className={messageSearchOpen ? "header-menu-button active" : "header-menu-button"}
                  onClick={() => setMessageSearchOpen((value) => !value)}
                >
                  🔎
                </button>

                <button
                  title="Voice Call"
                  onClick={() => startCall("voice")}
                >
                  📞
                </button>

                <button
                  title="Video Call"
                  onClick={() => startCall("video")}
                >
                  🎥
                </button>

                <button
                  title="Call History"
                  onClick={() => { loadCallHistory(); setShowCallHistory(true); }}
                >
                  🕘
                </button>

                <button
                  title="Contact options"
                  onClick={() => setShowContactMenu((v) => !v)}
                  className={showContactMenu ? "header-menu-button active" : "header-menu-button"}
                >
                  ⋯
                </button>

                {/* AI BUTTON */}

                <button
                  className={
                    aiOpen
                      ? "ai-header-button active"
                      : "ai-header-button"
                  }
                  title="LifeOS AI Assistant"
                  onClick={() => {
                    setAiOpen(
                      (prev) => !prev
                    );

                    if (aiOpen) {
                      setAiResult("");
                      setAiMode("");
                    }
                  }}
                >
                  🤖
                </button>

                <button
                  title="Clear Chat"
                  onClick={
                    clearChat
                  }
                >
                  🗑️
                </button>

              </div>

            </header>

            {showContactMenu && (
              <div className="contact-options-menu">
                <button onClick={toggleBlockContact}>{isBlocked(selectedContact.id) ? "🔓 Unblock contact" : "🚫 Block contact"}</button>
                <button onClick={() => { setShowThemePicker((v) => !v); setShowContactMenu(false); }}>🎨 Chat theme</button>
              </div>
            )}

            {showThemePicker && (
              <div className="theme-picker-popover">
                {Object.entries(chatThemes).map(([key, theme]) => (
                  <button key={key} className={chatTheme === key ? "theme-choice active" : "theme-choice"} onClick={() => changeChatTheme(key)}>
                    <span className={`theme-dot theme-${key}`} /> {theme.name}
                  </button>
                ))}
              </div>
            )}

            {/* ===========================================
                CHAT BODY + AI PANEL
            =========================================== */}

            {messageSearchOpen && (
              <div className="message-search-strip">
                <span>🔎</span>
                <input
                  autoFocus
                  value={messageSearch}
                  onChange={(event) => setMessageSearch(event.target.value)}
                  placeholder="Search messages in this conversation..."
                />
                <small>{messageSearch.trim() ? `${visibleMessages.length} result${visibleMessages.length === 1 ? "" : "s"}` : "Search"}</small>
                <button onClick={() => { setMessageSearch(""); setMessageSearchOpen(false); }}>✕</button>
              </div>
            )}

            <div className="chat-content-wrapper">

              {/* MESSAGES */}

              <section className="messages-area">

                {loadingMessages ? (
                  <div className="loading-messages">
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="empty-chat">

                    <div className="empty-chat-icon">
                      💬
                    </div>

                    <h3>
                      No messages yet
                    </h3>

                    <p>
                      Start a conversation with{" "}
                      {selectedContact.name}
                    </p>

                  </div>
                ) : (
                  visibleMessages.map(
                    (message) => {

                      const isMine =
                        String(
                          message.senderId
                        ) ===
                        String(userId);

                      return (
                        <div
                          key={
                            message.id
                          }
                          className={
                            isMine
                              ? "message-row mine"
                              : "message-row"
                          }
                        >

                          <div
                            className={
                              isMine
                                ? "message-bubble mine"
                                : "message-bubble"
                            }
                          >

                            {/* DELETED */}

                            {message.deleted ? (
                              <div className="deleted-message">
                                🚫 This message was deleted.
                              </div>
                            ) : message.type ===
                              "voice_message" ? (

                              /* VOICE */

                              <div className="voice-message">

                                <div className="voice-icon">
                                  🎙️
                                </div>

                                <div className="voice-content">

                                  <audio
                                    controls
                                    src={
                                      message.audioData ||
                                      message.audioUrl
                                    }
                                  />

                                  <div className="voice-duration">
                                    {formatDuration(
                                      message.duration
                                    )}
                                  </div>

                                </div>

                              </div>

                            ) : message.type ===
                              "file_message" ? (

                              /* FILE */

                              <div className="file-message">

                                {message.fileType?.startsWith(
                                  "image/"
                                ) ? (
                                  <div className="shared-media-preview">
                                    <a
                                      href={getFileUrl(
                                        message.fileUrl
                                      )}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <img
                                        src={getFileUrl(
                                          message.fileUrl
                                        )}
                                        alt={message.fileName}
                                        className="file-image-preview"
                                      />
                                    </a>
                                    <span className="media-badge">📷 Live photo</span>
                                  </div>
                                ) : message.fileType?.startsWith(
                                  "video/"
                                ) ? (
                                  <div className="shared-media-preview">
                                    <video
                                      src={getFileUrl(message.fileUrl)}
                                      controls
                                      playsInline
                                      className="file-video-preview"
                                    />
                                    <span className="media-badge">🎬 Live video</span>
                                  </div>
                                ) : (
                                  <div className="file-card">

                                    <div className="file-icon">
                                      {getFileIcon(
                                        message.extension,
                                        message.fileType
                                      )}
                                    </div>

                                    <div className="file-details">

                                      <div className="file-name">
                                        {
                                          message.fileName
                                        }
                                      </div>

                                      <div className="file-meta">
                                        {
                                          message.extension
                                        }{" "}
                                        •{" "}
                                        {formatFileSize(
                                          message.fileSize
                                        )}
                                      </div>

                                    </div>

                                  </div>
                                )}

                                <a
                                  href={getFileUrl(
                                    message.fileUrl
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="file-open-button"
                                >
                                  Open / Download
                                </a>

                              </div>

                            ) : (

                              /* TEXT */

                              <>
                                {editingMessageId ===
                                message.id ? (
                                  <div className="edit-box">

                                    <textarea
                                      value={
                                        editingText
                                      }
                                      onChange={(
                                        event
                                      ) =>
                                        setEditingText(
                                          event
                                            .target
                                            .value
                                        )
                                      }
                                      autoFocus
                                    />

                                    <div className="edit-actions">

                                      <button
                                        onClick={
                                          saveEditedMessage
                                        }
                                      >
                                        Save
                                      </button>

                                      <button
                                        onClick={
                                          cancelEditing
                                        }
                                      >
                                        Cancel
                                      </button>

                                    </div>

                                  </div>
                                ) : (
                                  <div className="message-text">

                                    {
                                      message.text
                                    }

                                    {message.edited && (
                                      <span className="edited-label">
                                        {" "}
                                        (edited)
                                      </span>
                                    )}

                                  </div>
                                )}

                              </>
                            )}

                            {/* MESSAGE FOOTER */}

                            <div className="message-footer">

                              <span>
                                {message.time ||
                                  formatTime(
                                    new Date(
                                      message.timestamp
                                    )
                                  )}
                              </span>

                              {isMine && (
                                <span
                                  className={
                                    message.status ===
                                    "read"
                                      ? "message-status read"
                                      : "message-status"
                                  }
                                >
                                  {message.status ===
                                  "read"
                                    ? "✓✓"
                                    : message.status ===
                                      "delivered"
                                    ? "✓✓"
                                    : "✓"}
                                </span>
                              )}

                            </div>

                            {/* MESSAGE TOOLS */}

                            {isMine &&
                              !message.deleted &&
                              editingMessageId !==
                                message.id && (
                                <div className="message-tools">

                                  {message.type ===
                                    "message" && (
                                    <button
                                      title="Edit"
                                      onClick={() =>
                                        startEditing(
                                          message
                                        )
                                      }
                                    >
                                      ✏️
                                    </button>
                                  )}

                                  <button
                                    title="Delete"
                                    onClick={() =>
                                      deleteMessage(
                                        message.id
                                      )
                                    }
                                  >
                                    🗑️
                                  </button>

                                </div>
                              )}

                          </div>

                        </div>
                      );
                    }
                  )
                )}

                <div
                  ref={
                    messagesEndRef
                  }
                />

              </section>

              {/* =========================================
                  AI PANEL
              ========================================= */}

              {aiOpen && (
                <aside className="ai-panel">

                  {/* AI HEADER */}

                  <div className="ai-panel-header">

                    <div className="ai-title">

                      <div className="ai-logo">
                        🤖
                      </div>

                      <div>
                        <h3>
                          LifeOS AI
                        </h3>

                        <span>
                          Conversation Assistant
                        </span>
                      </div>

                    </div>

                    <button
                      className="ai-close"
                      onClick={() => {
                        setAiOpen(false);
                        setAiResult("");
                        setAiMode("");
                      }}
                    >
                      ✕
                    </button>

                  </div>

                  {/* AI DESCRIPTION */}

                  <div className="ai-intro">

                    <div className="ai-intro-icon">
                      ✨
                    </div>

                    <div>

                      <strong>
                        Understand this conversation
                      </strong>

                      <p>
                        Select an action below to analyze
                        the current chat.
                      </p>

                    </div>

                  </div>

                  {/* AI ACTIONS */}

                  <div className="ai-actions">

                    <button
                      className={
                        aiMode === "summary"
                          ? "ai-action active"
                          : "ai-action"
                      }
                      onClick={() =>
                        runAIAnalysis(
                          "summary"
                        )
                      }
                      disabled={aiLoading}
                    >

                      <span>
                        📝
                      </span>

                      <div>
                        <strong>
                          Summarize Chat
                        </strong>

                        <small>
                          Get a quick overview
                        </small>
                      </div>

                    </button>

                    <button
                      className={
                        aiMode === "key_points"
                          ? "ai-action active"
                          : "ai-action"
                      }
                      onClick={() =>
                        runAIAnalysis(
                          "key_points"
                        )
                      }
                      disabled={aiLoading}
                    >

                      <span>
                        💡
                      </span>

                      <div>
                        <strong>
                          Key Points
                        </strong>

                        <small>
                          Find important points
                        </small>
                      </div>

                    </button>

                    <button
                      className={
                        aiMode === "tasks"
                          ? "ai-action active"
                          : "ai-action"
                      }
                      onClick={() =>
                        generateAITasks()
                      }
                      disabled={aiLoading}
                    >

                      <span>
                        ✅
                      </span>

                      <div>
                        <strong>
                          Extract Tasks
                        </strong>

                        <small>
                          Find possible action items
                        </small>
                      </div>

                    </button>

                    <button
                      className={aiMode === "events" ? "ai-action active" : "ai-action"}
                      onClick={generateAIEvents}
                      disabled={aiLoading}
                    >
                      <span>📅</span>
                      <div>
                        <strong>Detect Events</strong>
                        <small>Find meetings & scheduled plans</small>
                      </div>
                    </button>

                  </div>

                  {/* AI RESULT */}

                  <div className="ai-result">

                    {aiLoading ? (
                      <div className="ai-loading">

                        <div className="ai-spinner">
                          ⟳
                        </div>

                        <strong>
                          LifeOS AI is analyzing...
                        </strong>

                        <span>
                          Processing conversation
                        </span>

                      </div>
                    ) : aiResult ? (
                      <div className="ai-result-content">

                        <div className="ai-result-heading">
                          <span>
                            ✨
                          </span>

                          <strong>
                            {aiMode ===
                            "summary"
                              ? "Chat Summary"
                              : aiMode ===
                                "key_points"
                              ? "Key Points"
                              : aiMode === "events"
                                ? "Detected Events"
                                : "Possible Tasks"}
                          </strong>
                        </div>


                        {aiEvents.length > 0 && (
                          <div className="ai-generated-tasks">
                            <div className="generated-task-title">📅 Detected Events</div>
                            {aiEvents.map((event, index) => (
                              <div key={index} className="generated-task-card">
                                <strong>{event.title || "Untitled Event"}</strong>
                                {event.description && <p>{event.description}</p>}
                                <div className="generated-task-meta">
                                  {event.date && <span>📅 {event.date}</span>}
                                  {event.time && <span>🕐 {event.time}</span>}
                                  {event.endTime && <span>→ {event.endTime}</span>}
                                  {event.location && <span>📍 {event.location}</span>}
                                  {event.participants?.length > 0 && <span>👥 {event.participants.join(", ")}</span>}
                                </div>
                              </div>
                            ))}
                            <button className="create-ai-tasks-button" onClick={createAIEvents} disabled={creatingEvents}>
                              {creatingEvents ? "Creating Events..." : "➕ Add Events to LifeOS Calendar"}
                            </button>
                          </div>
                        )}

                        {aiTasks.length > 0 && (
                          <div className="ai-generated-tasks">
                            <div className="generated-task-title">📋 Generated Tasks</div>

                            {aiTasks.map((task, index) => (
                              <div key={index} className="generated-task-card">
                                <strong>{task.title || "Untitled Task"}</strong>

                                {task.description && (
                                  <p>{task.description}</p>
                                )}

                                <div className="generated-task-meta">
                                  <span>Priority: {task.priority || "low"}</span>
                                  {task.assignee && <span>Assignee: {task.assignee}</span>}
                                  {task.deadline && <span>Deadline: {task.deadline}</span>}
                                </div>
                              </div>
                            ))}

                            <button
                              className="create-ai-tasks-button"
                              onClick={createAITasks}
                              disabled={creatingTasks}
                            >
                              {creatingTasks ? "Creating Tasks..." : "➕ Create Tasks in LifeOS"}
                            </button>
                          </div>
                        )}
                        <div className="ai-result-text">
                          {aiResult
                            .split("\n")
                            .map(
                              (
                                line,
                                index
                              ) => (
                                <div
                                  key={
                                    index
                                  }
                                >
                                  {line ||
                                    "\u00A0"}
                                </div>
                              )
                            )}
                        </div>

                      </div>
                    ) : (
                      <div className="ai-empty">

                        <div>
                          🤖
                        </div>

                        <strong>
                          AI is ready
                        </strong>

                        <p>
                          Choose an action above to
                          understand this conversation.
                        </p>

                      </div>
                    )}

                  </div>

                  <div className="ai-question-box">
                    <div className="ai-question-title">💡 Ask LifeOS AI</div>
                    <div className="ai-question-row">
                      <input
                        value={aiQuestion}
                        onChange={(e) => setAiQuestion(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") askLifeOSAI(); }}
                        placeholder="Ask anything about this conversation..."
                      />
                      <button onClick={askLifeOSAI} disabled={aiLoading || !aiQuestion.trim()}>➤</button>
                    </div>
                  </div>

                  {/* AI FOOTER */}

                  <div className="ai-panel-footer">

                    <span>
                      ⚡ LifeOS Conversation Intelligence
                    </span>

                  </div>

                </aside>
              )}

            </div>

            {/* ===========================================
                VOICE RECORDING
            =========================================== */}

            {isRecording && (
              <div className="recording-bar">

                <div className="recording-left">

                  <span className="recording-dot" />

                  <span>
                    Recording...
                  </span>

                  <strong>
                    {formatDuration(
                      recordingTime
                    )}
                  </strong>

                </div>

                <div className="recording-actions">

                  <button
                    className="cancel-recording"
                    onClick={
                      cancelVoiceRecording
                    }
                  >
                    Cancel
                  </button>

                  <button
                    className="send-recording"
                    onClick={() =>
                      stopVoiceRecording(
                        false
                      )
                    }
                  >
                    Send 🎙️
                  </button>

                </div>

              </div>
            )}

            {/* ===========================================
                INPUT
            =========================================== */}

            {!isRecording && (
              <div className="message-input-area">

                <button
                  className="input-action camera-action"
                  title="Camera photo"
                  onClick={() => openCamera("photo")}
                  disabled={sending}
                >
                  📷
                </button>

                <button
                  className="input-action camera-action"
                  title="Record live video"
                  onClick={() => openCamera("video")}
                  disabled={sending}
                >
                  🎬
                </button>

                <button
                  className="input-action"
                  title="Attach File"
                  onClick={
                    openFilePicker
                  }
                  disabled={sending}
                >
                  📎
                </button>

                <input
                  ref={
                    fileInputRef
                  }
                  type="file"
                  style={{
                    display:
                      "none",
                  }}
                  onChange={
                    handleFileSelect
                  }
                />

                <button
                  className="input-action"
                  title="Emoji"
                  onClick={() =>
                    setText(
                      (prev) =>
                        prev + " 😊"
                    )
                  }
                >
                  😊
                </button>

                <div className="speech-tools">
                  <select value={speechLanguage} onChange={(e) => setSpeechLanguage(e.target.value)} title="Speech language">
                    <option value="en-IN">English</option>
                    <option value="hi-IN">हिन्दी</option>
                    <option value="mr-IN">मराठी</option>
                    <option value="kn-IN">ಕನ್ನಡ</option>
                  </select>
                  <button className={`input-action speech-action ${speechListening ? "listening" : ""}`} onClick={toggleSpeechToText} title="Speech to text" disabled={!speechSupported}>
                    {speechListening ? "⏹" : "🎤"}
                  </button>
                </div>

                <textarea
                  ref={messageInputRef}
                  inputMode="text"
                  autoComplete="off"
                  value={text}
                  onChange={
                    handleTextChange
                  }
                  onKeyDown={
                    handleKeyDown
                  }
                  placeholder={
                    "Type a message..."
                  }
                  rows={1}
                />

                {text.trim() ? (
                  <button
                    className="send-button"
                    onClick={
                      sendMessage
                    }
                    disabled={
                      sending
                    }
                    title="Send"
                  >
                    ➤
                  </button>
                ) : (
                  <button
                    className="voice-button"
                    onClick={
                      startVoiceRecording
                    }
                    disabled={
                      sending
                    }
                    title="Record voice"
                  >
                    🎙️
                  </button>
                )}

              </div>
            )}

          </>
        )}

      </main>

      {/* =================================================
          INTERNAL STYLES
      ================================================= */}

      <style>{`

        * {
          box-sizing: border-box;
        }

        .communication-page {
          width: 100%;
          height: 100vh;
          display: flex;
          background:
            radial-gradient(circle at 8% 8%, rgba(34,197,94,.09), transparent 24%),
            radial-gradient(circle at 88% 16%, rgba(99,102,241,.12), transparent 28%),
            #070b12;
          color: #f8fafc;
          overflow: hidden;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        /* ================================================
           SIDEBAR
        ================================================ */

        .communication-sidebar {
          width: 318px;
          min-width: 318px;
          height: 100%;
          background: linear-gradient(180deg, rgba(14,20,31,.96), rgba(8,13,21,.98));
          border-right: 1px solid rgba(148,163,184,.13);
          display: flex;
          flex-direction: column;
          position: relative;
          box-shadow: 18px 0 50px rgba(0,0,0,.18);
          z-index: 5;
        }

        .communication-sidebar::before {
          content: "LIFEOS • REAL-TIME WORKSPACE";
          display: block;
          position: absolute;
          top: 10px;
          right: 16px;
          color: rgba(148,163,184,.45);
          font-size: 8px;
          letter-spacing: .13em;
          font-weight: 800;
          pointer-events: none;
        }

        .sidebar-header {
          padding: 31px 20px 17px;
          border-bottom: 1px solid rgba(148,163,184,.11);
          background: linear-gradient(180deg, rgba(30,41,59,.28), transparent);
        }

        .sidebar-header h2 {
          margin: 0;
          font-size: 21px;
          line-height: 1.1;
          font-weight: 850;
          letter-spacing: -.035em;
        }

        .sidebar-header h2::before {
          content: "";
          display: inline-block;
          width: 8px;
          height: 8px;
          margin-right: 8px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 14px rgba(34,197,94,.7);
          vertical-align: 3px;
        }

        .connection-status {
          margin-top: 8px;
          font-size: 11px;
          color: #7f8ea3;
          display: flex;
          align-items: center;
          gap: 7px;
          padding-left: 17px;
        }

        .status-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
        .status-dot.online { background:#22c55e; box-shadow:0 0 10px rgba(34,197,94,.55); }
        .status-dot.offline { background:#64748b; }

        .sidebar-quick-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          padding: 13px 14px 4px;
        }

        .sidebar-quick-actions button {
          min-height: 39px;
          border: 1px solid rgba(148,163,184,.13);
          border-radius: 11px;
          background: rgba(30,41,59,.56);
          color: #dbeafe;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition: .2s ease;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.03);
        }

        .sidebar-quick-actions button:first-child {
          background: linear-gradient(135deg, rgba(79,70,229,.22), rgba(30,41,59,.68));
        }

        .sidebar-quick-actions button:hover {
          transform: translateY(-1px);
          border-color: rgba(129,140,248,.45);
          background: rgba(51,65,85,.72);
        }

        .contact-search {
          margin: 13px 14px 12px;
          height: 45px;
          border-radius: 13px;
          background: rgba(30,41,59,.72);
          border: 1px solid rgba(148,163,184,.14);
          display: flex;
          align-items: center;
          padding: 0 13px;
          gap: 9px;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.025), 0 8px 24px rgba(0,0,0,.12);
          transition: .2s ease;
        }

        .contact-search:focus-within {
          border-color: rgba(99,102,241,.65);
          box-shadow: 0 0 0 3px rgba(99,102,241,.08);
        }

        .contact-search input { width:100%; border:none; outline:none; background:transparent; color:#f8fafc; font-size:12px; }
        .contact-search input::placeholder { color:#64748b; }

        .contacts-list { flex:1; overflow-y:auto; padding:0 10px 15px; scrollbar-width:thin; scrollbar-color:#334155 transparent; }

        .contact-item {
          width:100%;
          padding:11px 10px;
          background:transparent;
          border:1px solid transparent;
          color:white;
          border-radius:13px;
          font-size:12px;
          font-weight:700;
          cursor:pointer;
          display:flex;
          align-items:center;
          gap:11px;
          text-align:left;
          margin-bottom:5px;
          transition:.2s ease;
        }

        .contact-item:hover { background:rgba(30,41,59,.62); border-color:rgba(148,163,184,.08); }
        .contact-item.active { background:linear-gradient(135deg, rgba(79,70,229,.28), rgba(30,41,59,.86)); border-color:rgba(99,102,241,.28); box-shadow:0 8px 24px rgba(0,0,0,.16), inset 0 1px 0 rgba(255,255,255,.03); }

        .avatar {
          width:43px; height:43px; min-width:43px; border-radius:50%;
          background:linear-gradient(145deg,#4f46e5,#7c3aed 55%,#0ea5e9);
          display:flex; align-items:center; justify-content:center; font-weight:800; position:relative;
          border:1px solid rgba(255,255,255,.16); box-shadow:0 8px 20px rgba(79,70,229,.18);
        }
        .avatar.large { width:48px; height:48px; min-width:48px; }
        .presence { width:11px; height:11px; border-radius:50%; border:2px solid #111827; position:absolute; right:-1px; bottom:0; }
        .presence.online { background:#22c55e; box-shadow:0 0 8px rgba(34,197,94,.55); }
        .presence.offline { background:#64748b; }
        .contact-info { min-width:0; flex:1; }
        .contact-name { font-size:13px; font-weight:750; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .contact-email { margin-top:4px; color:#718096; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .empty-state { text-align:center; color:#64748b; padding:30px 15px; font-size:12px; }

        /* ================================================
           CHAT
        ================================================ */

        .communication-chat {
          flex:1; min-width:0; height:100%; display:flex; flex-direction:column;
          background:#080c13; position:relative; overflow:hidden;
        }

        .communication-chat::before {
          content:""; position:absolute; inset:0; pointer-events:none;
          background:radial-gradient(circle at 70% 0%, rgba(79,70,229,.09), transparent 32%), radial-gradient(circle at 35% 100%, rgba(34,197,94,.045), transparent 30%);
        }

        .welcome-chat,.empty-chat {
          flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#8492a6; text-align:center; position:relative; z-index:1;
        }
        .welcome-chat h2,.empty-chat h3 { color:#f8fafc; margin:12px 0 5px; font-size:18px; letter-spacing:-.02em; }
        .welcome-chat p,.empty-chat p { margin:0; font-size:12px; color:#64748b; }
        .welcome-icon,.empty-chat-icon {
          width:72px; height:72px; border-radius:24px; display:flex; align-items:center; justify-content:center; font-size:31px;
          background:linear-gradient(145deg, rgba(79,70,229,.22), rgba(14,165,233,.08));
          border:1px solid rgba(129,140,248,.18); box-shadow:0 20px 60px rgba(79,70,229,.12);
        }

        .chat-header {
          min-height:78px; padding:12px 18px; border-bottom:1px solid rgba(148,163,184,.11);
          background:rgba(12,18,29,.84); backdrop-filter:blur(22px); display:flex; align-items:center; justify-content:space-between;
          position:relative; z-index:3; box-shadow:0 8px 25px rgba(0,0,0,.12);
        }

        .chat-user { display:flex; align-items:center; gap:12px; min-width:0; }
        .chat-user h3 { margin:0; font-size:15px; font-weight:800; letter-spacing:-.015em; }
        .chat-user-status { display:block; margin-top:4px; font-size:10px; color:#7f8ea3; }
        .chat-user-status::before { content:""; display:inline-block; width:6px; height:6px; border-radius:50%; background:#64748b; margin-right:6px; vertical-align:1px; }
        .chat-actions { display:flex; gap:7px; }
        .chat-actions button,.input-action {
          border:1px solid rgba(148,163,184,.1); background:rgba(30,41,59,.72); color:white; width:38px; height:38px; border-radius:11px;
          cursor:pointer; font-size:15px; transition:.2s ease; box-shadow:inset 0 1px 0 rgba(255,255,255,.03);
        }
        .chat-actions button:hover,.input-action:hover { background:#263449; border-color:rgba(129,140,248,.3); transform:translateY(-1px); }

        /* ================================================
           AI HEADER BUTTON
        ================================================ */

        .chat-actions .ai-header-button {
          background: linear-gradient(
            135deg,
            #4f46e5,
            #7c3aed
          );
          border: 1px solid #6366f1;
          box-shadow:
            0 0 12px rgba(
              99,
              102,
              241,
              0.25
            );
        }

        .chat-actions .ai-header-button:hover {
          background: linear-gradient(
            135deg,
            #6366f1,
            #8b5cf6
          );
          box-shadow:
            0 0 18px rgba(
              139,
              92,
              246,
              0.4
            );
        }

        .chat-actions .ai-header-button.active {
          background: linear-gradient(
            135deg,
            #7c3aed,
            #a855f7
          );
        }

        /* ================================================
           CHAT CONTENT WRAPPER
        ================================================ */

        .chat-content-wrapper {
          flex: 1;
          min-height: 0;
          display: flex;
          overflow: hidden;
        }

        /* ================================================
           MESSAGES
        ================================================ */

        .messages-area {
          flex:1; min-width:0; overflow-y:auto; padding:26px 28px 30px; position:relative;
          background-image:radial-gradient(rgba(255,255,255,.022) 1px, transparent 1px); background-size:22px 22px;
          scrollbar-width:thin; scrollbar-color:#334155 transparent;
        }

        .loading-messages {
          text-align: center;
          color: #64748b;
          padding: 30px;
        }

        .message-row {
          display: flex;
          justify-content: flex-start;
          margin-bottom: 12px;
        }

        .message-row.mine {
          justify-content: flex-end;
        }

        .message-bubble {
          max-width:min(650px,76%); background:rgba(24,34,50,.92); border:1px solid rgba(148,163,184,.13);
          border-radius:17px 17px 17px 5px; padding:11px 13px 7px; position:relative; box-shadow:0 8px 24px rgba(0,0,0,.12);
          backdrop-filter:blur(10px);
        }
        .message-bubble.mine {
          background:linear-gradient(145deg, rgba(53,63,126,.95), rgba(45,52,92,.96)); border-color:rgba(129,140,248,.26);
          border-radius:17px 17px 5px 17px;
        }

        .message-text {
          white-space: pre-wrap;
          word-break: break-word;
          font-size: 14px;
          line-height: 1.5;
          padding-right: 25px;
        }

        .edited-label {
          color: #94a3b8;
          font-size: 10px;
        }

        .message-footer {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 5px;
          margin-top: 5px;
          color: #94a3b8;
          font-size: 10px;
        }

        .message-status {
          color: #94a3b8;
        }

        .message-status.read {
          color: #38bdf8;
        }

        .message-tools {
          position: absolute;
          top: -34px;
          right: 0;
          background: #111827;
          border: 1px solid #334155;
          border-radius: 8px;
          display: flex;
          padding: 3px;
          gap: 2px;
          opacity: 0;
          transition: 0.2s;
        }

        .message-bubble:hover .message-tools {
          opacity: 1;
        }

        .message-tools button {
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 5px;
        }

        .deleted-message {
          color: #94a3b8;
          font-style: italic;
          font-size: 13px;
        }

        /* ================================================
           VOICE
        ================================================ */

        .voice-message {
          min-width: 280px;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .voice-icon {
          font-size: 25px;
        }

        .voice-content {
          flex: 1;
        }

        .voice-content audio {
          width: 100%;
          height: 38px;
        }

        .voice-duration {
          color: #94a3b8;
          font-size: 10px;
          margin-top: 2px;
        }

        /* ================================================
           FILE
        ================================================ */

        .file-message {
          min-width: 260px;
          max-width: 390px;
        }

        .file-card {
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(
            15,
            23,
            42,
            0.45
          );
          border: 1px solid #3a4b66;
          border-radius: 10px;
          padding: 12px;
        }

        .file-icon {
          width: 42px;
          height: 42px;
          border-radius: 9px;
          background: #334155;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
        }

        .file-details {
          min-width: 0;
        }

        .file-name {
          font-size: 13px;
          font-weight: 600;
          word-break: break-word;
        }

        .file-meta {
          margin-top: 4px;
          color: #94a3b8;
          font-size: 11px;
        }

        .shared-media-preview { position:relative; display:inline-block; max-width:320px; overflow:hidden; border-radius:12px; }
        .file-video-preview { width:100%; max-width:320px; max-height:320px; display:block; border-radius:12px; background:#020617; }
        .media-badge { position:absolute; left:8px; bottom:8px; background:rgba(2,6,23,.78); color:#fff; border:1px solid rgba(255,255,255,.12); border-radius:7px; padding:4px 7px; font-size:9px; backdrop-filter:blur(6px); }

        .file-image-preview {
          display: block;
          max-width: 300px;
          max-height: 300px;
          border-radius: 10px;
          object-fit: cover;
        }

        .file-open-button {
          display: inline-block;
          margin-top: 8px;
          color: #60a5fa;
          text-decoration: none;
          font-size: 12px;
          font-weight: 600;
        }

        .file-open-button:hover {
          text-decoration: underline;
        }

        /* ================================================
           EDIT
        ================================================ */

        .edit-box {
          min-width: 260px;
        }

        .edit-box textarea {
          width: 100%;
          min-height: 70px;
          resize: vertical;
          background: #0f172a;
          border: 1px solid #475569;
          border-radius: 8px;
          padding: 8px;
          color: white;
          outline: none;
        }

        .edit-actions {
          display: flex;
          justify-content: flex-end;
          gap: 6px;
          margin-top: 6px;
        }

        .edit-actions button {
          border: none;
          border-radius: 6px;
          padding: 6px 10px;
          cursor: pointer;
        }

        .edit-actions button:first-child {
          background: #2563eb;
          color: white;
        }

        .edit-actions button:last-child {
          background: #334155;
          color: white;
        }

        /* ================================================
           AI PANEL
        ================================================ */

        .ai-panel {
          width:360px; min-width:360px; height:100%;
          background:linear-gradient(180deg,rgba(17,24,39,.97),rgba(8,13,21,.98));
          border-left:1px solid rgba(148,163,184,.13);
          display: flex;
          flex-direction: column;
          animation: aiPanelOpen 0.22s ease;
        }

        @keyframes aiPanelOpen {
          from {
            width: 0;
            min-width: 0;
            opacity: 0;
            transform: translateX(15px);
          }

          to {
            width: 360px;
            min-width: 360px;
            opacity: 1;
            transform: translateX(0);
          }
        }

        .ai-panel-header {
          min-height: 76px;
          padding: 13px 15px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #273449;
          background: #151e2f;
        }

        .ai-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ai-logo {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          background: linear-gradient(
            135deg,
            #4f46e5,
            #9333ea
          );
          box-shadow:
            0 5px 18px rgba(
              99,
              102,
              241,
              0.25
            );
        }

        .ai-title h3 {
          margin: 0;
          font-size: 15px;
        }

        .ai-title span {
          display: block;
          margin-top: 3px;
          color: #94a3b8;
          font-size: 10px;
        }

        .ai-close {
          width: 32px;
          height: 32px;
          border: none;
          border-radius: 8px;
          background: #1e293b;
          color: #94a3b8;
          cursor: pointer;
          font-size: 14px;
        }

        .ai-close:hover {
          color: white;
          background: #334155;
        }

        .ai-intro {
          margin: 15px;
          padding: 13px;
          border-radius: 12px;
          display: flex;
          gap: 10px;
          background:
            linear-gradient(
              135deg,
              rgba(79, 70, 229, 0.12),
              rgba(124, 58, 237, 0.08)
            );
          border: 1px solid #303b68;
        }

        .ai-intro-icon {
          font-size: 20px;
        }

        .ai-intro strong {
          font-size: 12px;
        }

        .ai-intro p {
          margin: 4px 0 0;
          color: #94a3b8;
          font-size: 11px;
          line-height: 1.5;
        }

        .ai-actions {
          padding: 0 15px 14px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .ai-action {
          width: 100%;
          border: 1px solid #29364c;
          background: #182235;
          color: white;
          border-radius: 11px;
          padding: 11px;
          display: flex;
          align-items: center;
          gap: 11px;
          text-align: left;
          cursor: pointer;
          transition: 0.2s;
        }

        .ai-action:hover {
          background: #202d45;
          border-color: #4f46e5;
          transform: translateY(-1px);
        }

        .ai-action.active {
          background: #242d55;
          border-color: #6366f1;
        }

        .ai-action > span {
          width: 35px;
          height: 35px;
          min-width: 35px;
          border-radius: 9px;
          background: #273449;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 17px;
        }

        .ai-action strong {
          display: block;
          font-size: 12px;
        }

        .ai-action small {
          display: block;
          margin-top: 3px;
          color: #94a3b8;
          font-size: 10px;
        }

        .ai-result {
          flex: 1;
          min-height: 0;
          margin: 0 15px 15px;
          overflow-y: auto;
          border-radius: 12px;
          border: 1px solid #29364c;
          background: #0b1220;
        }

        .ai-loading {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 25px;
        }

        .ai-spinner {
          font-size: 35px;
          color: #818cf8;
          animation: spin 1s linear infinite;
          margin-bottom: 10px;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        .ai-loading strong {
          font-size: 12px;
        }

        .ai-loading span {
          margin-top: 5px;
          color: #64748b;
          font-size: 10px;
        }

        .ai-empty {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 25px;
          color: #94a3b8;
        }

        .ai-empty > div {
          font-size: 40px;
          margin-bottom: 12px;
        }

        .ai-empty strong {
          color: #f8fafc;
          font-size: 13px;
        }

        .ai-empty p {
          max-width: 230px;
          margin: 6px 0 0;
          font-size: 11px;
          line-height: 1.5;
        }

        .ai-result-content {
          padding: 15px;
        }

        .ai-result-heading {
          display: flex;
          align-items: center;
          gap: 7px;
          padding-bottom: 11px;
          border-bottom: 1px solid #273449;
        }

        .ai-result-heading span {
          font-size: 16px;
        }

        .ai-result-heading strong {
          font-size: 13px;
        }

        .ai-result-text {
          margin-top: 13px;
          color: #cbd5e1;
          font-size: 12px;
          line-height: 1.7;
          word-break: break-word;
        }

        .ai-result-text div {
          min-height: 5px;
        }

        .ai-panel-footer {
          padding: 10px 15px;
          border-top: 1px solid #273449;
          color: #64748b;
          font-size: 9px;
          text-align: center;
        }

        /* ================================================
           PROFILE + CONTACT MODALS
        ================================================ */

        .modal-backdrop {
          position:fixed; inset:0; z-index:10000; display:flex; align-items:center; justify-content:center; padding:22px;
          background:rgba(2,6,23,.74); backdrop-filter:blur(18px); animation:modalFade .18s ease;
        }
        .profile-modal {
          width:min(760px,96vw); max-height:min(88vh,780px); overflow:auto; padding:24px; border-radius:24px;
          background:linear-gradient(145deg,rgba(18,27,42,.98),rgba(9,15,25,.98)); border:1px solid rgba(148,163,184,.16);
          box-shadow:0 35px 110px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.04); color:#f8fafc;
        }
        .profile-modal.compact { width:min(470px,94vw); }
        .modal-title-row { display:flex; align-items:flex-start; justify-content:space-between; gap:15px; margin-bottom:20px; }
        .modal-title-row h2 { margin:4px 0 0; font-size:24px; letter-spacing:-.035em; }
        .modal-title-row > button { width:34px; height:34px; border:1px solid rgba(148,163,184,.12); border-radius:10px; background:#1e293b; color:#cbd5e1; cursor:pointer; }
        .eyebrow { color:#818cf8; font-size:9px; font-weight:900; letter-spacing:.18em; }
        .profile-avatar-large { width:92px; height:92px; margin:2px auto 10px; border-radius:50%; display:flex; align-items:center; justify-content:center; overflow:hidden;
          background:linear-gradient(145deg,#4f46e5,#0ea5e9); font-size:31px; font-weight:900; border:3px solid rgba(255,255,255,.15); box-shadow:0 15px 40px rgba(79,70,229,.22); }
        .profile-avatar-large img { width:100%; height:100%; object-fit:cover; }
        .avatar-change-button { display:block; margin:0 auto 20px; border:1px solid rgba(148,163,184,.13); background:#182235; color:#dbeafe; border-radius:10px; padding:8px 12px; cursor:pointer; font-size:11px; font-weight:700; }
        .profile-modal label { display:block; color:#94a3b8; font-size:10px; font-weight:700; margin-top:12px; }
        .profile-modal input,.profile-modal textarea,.profile-modal select,.modal-search {
          width:100%; margin-top:6px; border:1px solid rgba(148,163,184,.14); border-radius:11px; background:#111b2c; color:#f8fafc;
          padding:11px 12px; outline:none; font:inherit; font-size:12px; box-sizing:border-box;
        }
        .profile-modal textarea { resize:vertical; min-height:78px; }
        .profile-modal input:focus,.profile-modal textarea:focus,.profile-modal select:focus,.modal-search:focus { border-color:rgba(99,102,241,.7); box-shadow:0 0 0 3px rgba(99,102,241,.08); }
        .primary-modal-button { width:100%; margin-top:17px; padding:12px 14px; border:0; border-radius:12px; color:#fff; font-size:12px; font-weight:800; cursor:pointer;
          background:linear-gradient(135deg,#4f46e5,#7c3aed); box-shadow:0 10px 28px rgba(79,70,229,.22); }
        .primary-modal-button:hover { filter:brightness(1.08); transform:translateY(-1px); }
        .modal-help { color:#718096; font-size:11px; margin:0 0 4px; line-height:1.5; }
        .modal-search { margin-top:12px; height:45px; }
        @keyframes modalFade { from{opacity:0} to{opacity:1} }

        /* ================================================
           PROFESSIONAL COMMUNICATION UX
        ================================================ */

        .contact-options-menu, .theme-picker-popover {
          position: absolute; right: 18px; top: 72px; z-index: 40;
          background: rgba(15,23,42,.98); border: 1px solid #334155;
          border-radius: 13px; padding: 7px; box-shadow: 0 18px 50px rgba(0,0,0,.35);
          min-width: 180px;
        }
        .contact-options-menu button, .theme-choice {
          width: 100%; border: 0; background: transparent; color: #e2e8f0;
          padding: 10px 11px; border-radius: 9px; text-align: left; cursor: pointer; font-size: 12px;
        }
        .contact-options-menu button:hover, .theme-choice:hover, .theme-choice.active { background: #1e293b; }
        .theme-picker-popover { right: 55px; }
        .theme-choice { display:flex; align-items:center; gap:9px; }
        .theme-dot { width:12px; height:12px; border-radius:50%; display:inline-block; border:1px solid rgba(255,255,255,.25); }
        .theme-midnight { background:#263b66; }.theme-ocean{background:#075985}.theme-emerald{background:#065f46}.theme-violet{background:#5b21b6}.theme-graphite{background:#303030}.theme-rose{background:#831843}
        .chat-theme-ocean .messages-area{background:#071b2a}.chat-theme-whatsapp .messages-area{background:#0b141a;background-image:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px);background-size:18px 18px}.chat-theme-amoled .messages-area{background:#000}.chat-theme-whatsapp .message-bubble.mine{background:#005c4b;border-color:#087e6b}.chat-theme-amoled .message-bubble.mine{background:#202c33;border-color:#33434d}.chat-theme-emerald .messages-area{background:#071c17}.chat-theme-violet .messages-area{background:#160d25}.chat-theme-graphite .messages-area{background:#151515}.chat-theme-rose .messages-area{background:#220f18}
        .chat-theme-ocean .message-bubble.mine{background:#075985;border-color:#0e7490}.chat-theme-emerald .message-bubble.mine{background:#065f46;border-color:#047857}.chat-theme-violet .message-bubble.mine{background:#5b21b6;border-color:#6d28d9}.chat-theme-graphite .message-bubble.mine{background:#303030;border-color:#525252}.chat-theme-rose .message-bubble.mine{background:#831843;border-color:#9d174d}
        .header-menu-button.active { background:#334155 !important; }
        .media-capture-overlay { position:fixed; inset:0; z-index:10001; background:rgba(2,6,23,.86); backdrop-filter:blur(12px); display:flex; align-items:center; justify-content:center; padding:18px; }
        .media-capture-card,.call-history-card { width:min(720px,96vw); background:#0f172a; border:1px solid #334155; border-radius:22px; overflow:hidden; box-shadow:0 30px 90px rgba(0,0,0,.5); color:#f8fafc; }
        .media-capture-header { display:flex; align-items:center; justify-content:space-between; padding:17px 19px; border-bottom:1px solid #273449; }
        .media-capture-header small { display:block; color:#64748b; margin-top:3px; font-size:10px; }
        .media-capture-header button { width:34px;height:34px;border:0;border-radius:9px;background:#1e293b;color:#fff;cursor:pointer; }
        .camera-preview-wrap { background:#020617; aspect-ratio:16/9; display:flex; align-items:center; justify-content:center; }
        .camera-preview-wrap video { width:100%; height:100%; object-fit:cover; transform:scaleX(-1); }
        .media-capture-controls { display:flex; justify-content:center; gap:10px; padding:17px; }
        .media-capture-controls button { border:0; border-radius:11px; padding:11px 16px; background:#334155;color:#fff;cursor:pointer;font-weight:600; }
        .media-capture-controls .capture-primary { background:linear-gradient(135deg,#2563eb,#7c3aed); }.media-capture-controls .capture-stop{background:#dc2626}
        .call-history-list { max-height:65vh; overflow:auto; padding:10px; }
        .history-item { display:flex; align-items:center; gap:12px; padding:12px; border-radius:13px; margin-bottom:5px; background:#111c2e; }
        .history-icon { width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#1e293b; }
        .history-icon.incoming{background:#064e3b}.history-icon.outgoing{background:#172554}
        .history-main { flex:1; min-width:0; }.history-main strong{display:block;font-size:13px}.history-main span{display:block;color:#94a3b8;font-size:10px;margin-top:3px}.history-meta{text-align:right}.history-meta span{display:block;font-size:11px}.history-meta small{display:block;color:#64748b;font-size:9px;margin-top:3px}
        .history-empty{padding:55px 20px;text-align:center;color:#64748b;display:flex;flex-direction:column;gap:7px}.history-empty strong{color:#f8fafc}.history-empty span{font-size:11px}

        /* ================================================
           RECORDING
        ================================================ */

        .recording-bar {
          min-height: 68px;
          border-top: 1px solid #273449;
          background: #111827;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 18px;
        }

        .recording-left {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #f87171;
          font-size: 14px;
        }

        .recording-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #ef4444;
          animation: pulse 1s infinite;
        }

        @keyframes pulse {
          0% {
            opacity: 1;
          }

          50% {
            opacity: 0.3;
          }

          100% {
            opacity: 1;
          }
        }

        .recording-actions {
          display: flex;
          gap: 8px;
        }

        .recording-actions button {
          border: none;
          border-radius: 8px;
          padding: 9px 14px;
          cursor: pointer;
        }

        .cancel-recording {
          background: #334155;
          color: white;
        }

        .send-recording {
          background: #2563eb;
          color: white;
        }

        .message-search-strip {
          display:flex; align-items:center; gap:9px; padding:9px 13px; border-bottom:1px solid rgba(148,163,184,.1);
          background:rgba(13,20,31,.92); backdrop-filter:blur(16px); position:relative; z-index:2;
        }
        .message-search-strip > span { font-size:14px; opacity:.8; }
        .message-search-strip input { flex:1; min-width:0; border:0; outline:0; background:transparent; color:#f8fafc; font-size:12px; }
        .message-search-strip input::placeholder { color:#64748b; }
        .message-search-strip small { color:#64748b; font-size:9px; white-space:nowrap; }
        .message-search-strip button { width:29px; height:29px; border:1px solid rgba(148,163,184,.1); border-radius:8px; background:#1e293b; color:#cbd5e1; cursor:pointer; }

        /* ================================================
           INPUT
        ================================================ */

        .message-input-area {
          min-height:76px; border-top:1px solid rgba(148,163,184,.11); background:rgba(10,16,25,.92);
          display:flex; align-items:center; gap:8px; padding:12px 14px; position:relative; z-index:3; backdrop-filter:blur(22px);
        }

        .message-input-area textarea {
          flex:1; min-height:44px; max-height:120px; resize:none; background:rgba(30,41,59,.74);
          border:1px solid rgba(148,163,184,.13); border-radius:14px; padding:12px 14px; color:white; outline:none;
          font-size:13px; font-family:inherit; box-shadow:inset 0 1px 0 rgba(255,255,255,.025); transition:.2s ease;
        }
        .message-input-area textarea:focus { border-color:rgba(99,102,241,.62); box-shadow:0 0 0 3px rgba(99,102,241,.08); }
        .send-button,.voice-button { width:44px; height:44px; min-width:44px; border:none; border-radius:13px; color:white; cursor:pointer; font-size:17px; }
        .send-button { background:linear-gradient(135deg,#4f46e5,#7c3aed); box-shadow:0 8px 24px rgba(79,70,229,.24); }
        .voice-button { background:#243147; border:1px solid rgba(148,163,184,.1); }
        .send-button:hover { filter:brightness(1.08); transform:translateY(-1px); }
        .voice-button:hover { background:#334155; }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* ================================================
           MOBILE
        ================================================ */

        @media (max-width: 1000px) {

          .ai-panel {
            width: 320px;
            min-width: 320px;
          }

          @keyframes aiPanelOpen {
            from {
              width: 0;
              min-width: 0;
              opacity: 0;
              transform: translateX(15px);
            }

            to {
              width: 320px;
              min-width: 320px;
              opacity: 1;
              transform: translateX(0);
            }
          }

        }

        @media (max-width: 800px) {

          .communication-sidebar {
            width: 260px;
            min-width: 260px;
          }

          .message-bubble {
            max-width: 85%;
          }

          .chat-actions button {
            width: 34px;
            height: 34px;
          }

          .ai-panel {
            width: 300px;
            min-width: 300px;
          }

        }

        @media (max-width: 600px) {

          .communication-sidebar {
            width: 100px;
            min-width: 100px;
          }

          .sidebar-header h2 {
            font-size: 14px;
          }

          .connection-status {
            font-size: 9px;
          }

          .contact-search {
            margin: 8px;
          }

          .contact-search input {
            display: none;
          }

          .contact-item {
            justify-content: center;
            padding: 8px;
          }

          .contact-info {
            display: none;
          }

          .messages-area {
            padding: 12px;
          }

          .message-bubble {
            max-width: 90%;
          }

          .voice-message {
            min-width: 200px;
          }

          .file-message {
            min-width: 200px;
          }

          .file-image-preview {
            max-width: 220px;
          }

          .chat-header {
            padding: 10px;
          }

          .chat-actions button:nth-child(1),
          .chat-actions button:nth-child(2) {
            display: none;
          }

          .message-input-area {
            padding: 8px;
          }

          .input-action {
            width: 34px;
            min-width: 34px;
          }

          .ai-panel {
            position: absolute;
            right: 0;
            top: 0;
            bottom: 0;
            width: min(88vw, 340px);
            min-width: 0;
            z-index: 20;
            box-shadow:
              -10px 0 30px rgba(
                0,
                0,
                0,
                0.35
              );
          }

          @keyframes aiPanelOpen {
            from {
              width: 0;
              opacity: 0;
              transform: translateX(20px);
            }

            to {
              width: min(88vw, 340px);
              opacity: 1;
              transform: translateX(0);
            }
          }

        }


.ai-generated-tasks {
  margin-top: 15px;
}

.generated-task-title {
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 10px;
  color: #f8fafc;
}

.generated-task-card {
  background: #182235;
  border: 1px solid #334155;
  border-radius: 10px;
  padding: 11px;
  margin-bottom: 8px;
}

.generated-task-card strong {
  font-size: 12px;
  color: #f8fafc;
}

.generated-task-card p {
  margin: 5px 0;
  color: #94a3b8;
  font-size: 11px;
  line-height: 1.5;
}

.generated-task-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 7px;
}

.generated-task-meta span {
  background: #273449;
  color: #cbd5e1;
  border-radius: 6px;
  padding: 4px 7px;
  font-size: 9px;
}

.create-ai-tasks-button {
  width: 100%;
  margin-top: 8px;
  border: none;
  border-radius: 9px;
  padding: 11px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.create-ai-tasks-button:hover {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}

.create-ai-tasks-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}


        /* FULL-SCREEN PREMIUM CALL EXPERIENCE */
        .call-experience-overlay { position:fixed; inset:0; z-index:99999; width:100vw; height:100vh; background:#030712; color:#fff; overflow:hidden; }
        .incoming-call-screen,.active-call-screen{position:relative;width:100%;height:100%;min-height:100vh}
        .incoming-call-backdrop{position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,rgba(79,70,229,.34),transparent 38%),radial-gradient(circle at 20% 80%,rgba(14,165,233,.2),transparent 34%),#030712}
        .incoming-call-backdrop:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.72));backdrop-filter:blur(12px)}
        .incoming-call-content{position:relative;z-index:2;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 24px 70px}
        .incoming-brand{font-weight:900;letter-spacing:.28em;font-size:13px;opacity:.85;margin-bottom:52px}.incoming-brand span{opacity:.55}
        .incoming-avatar-wrap{position:relative;width:164px;height:164px;margin-bottom:34px;display:flex;align-items:center;justify-content:center}.incoming-avatar-pulse{position:absolute;inset:0;border-radius:50%;border:1px solid rgba(255,255,255,.18);box-shadow:0 0 0 24px rgba(255,255,255,.035),0 0 0 48px rgba(255,255,255,.018);animation:callPulse 1.65s ease-out infinite}.incoming-avatar{width:132px;height:132px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:48px;font-weight:800;background:linear-gradient(145deg,#4f46e5,#0ea5e9);border:4px solid rgba(255,255,255,.85);box-shadow:0 18px 70px rgba(0,0,0,.45)}
        .incoming-call-label{text-transform:uppercase;letter-spacing:.18em;font-size:12px;color:#cbd5e1;margin-bottom:12px}.incoming-call-content h1{margin:0;font-size:clamp(34px,6vw,68px);line-height:1.05;font-weight:750;letter-spacing:-.035em}.incoming-call-content p{margin:14px 0 18px;color:#cbd5e1;font-size:16px}
        .ringing-pill{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.07);padding:8px 13px;border-radius:999px;font-size:12px;color:#e2e8f0}.ringing-dot{width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 5px rgba(34,197,94,.12);animation:ringDot 1s infinite}
        .incoming-call-actions{display:flex;align-items:center;justify-content:center;gap:62px;margin-top:56px}.call-action{border:0;color:#fff;background:transparent;display:flex;flex-direction:column;align-items:center;gap:11px;cursor:pointer}.call-action span{width:76px;height:76px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 12px 35px rgba(0,0,0,.3);transition:.2s transform}.call-action:hover span{transform:scale(1.08)}.call-action.reject span{background:#ef4444}.call-action.accept span{background:#22c55e}.call-action small{font-size:13px;color:#e2e8f0}.ringtone-note{position:absolute;bottom:30px;font-size:11px;color:#94a3b8}
        .active-call-screen{background:#020617;display:flex;flex-direction:column}.active-call-topbar{height:82px;flex:0 0 82px;display:flex;align-items:center;justify-content:space-between;padding:0 30px;background:rgba(2,6,23,.72);border-bottom:1px solid rgba(255,255,255,.08);backdrop-filter:blur(20px);z-index:4}.active-call-person{display:flex;align-items:center;gap:12px}.call-mini-avatar{width:42px;height:42px;border-radius:50%;background:linear-gradient(145deg,#4f46e5,#0ea5e9);display:flex;align-items:center;justify-content:center;font-weight:800}.active-call-person div:last-child{display:flex;flex-direction:column;gap:3px}.active-call-person strong{font-size:15px}.active-call-person span{font-size:12px;color:#94a3b8}.call-security-pill{font-size:11px;color:#86efac;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.15);padding:7px 11px;border-radius:999px}
        .active-call-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}.video-stage{background:#000}.remote-call-video{width:100%;height:100%;object-fit:cover;background:#020617;position:absolute;inset:0;z-index:1}.remote-placeholder{position:relative;z-index:0;display:flex;flex-direction:column;align-items:center;gap:15px;color:#cbd5e1}.remote-avatar{width:126px;height:126px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,#312e81,#075985);font-size:48px;font-weight:800}
        .local-preview{position:absolute;z-index:3;right:26px;bottom:26px;width:min(25vw,300px);aspect-ratio:16/10;border-radius:18px;overflow:hidden;background:#0f172a;border:1px solid rgba(255,255,255,.18);box-shadow:0 20px 50px rgba(0,0,0,.5)}.local-preview video{width:100%;height:100%;object-fit:cover;display:block}.local-preview.screen-preview{width:min(36vw,520px);aspect-ratio:16/10}.sharing-badge{position:absolute;left:10px;bottom:10px;background:rgba(2,6,23,.82);border:1px solid rgba(255,255,255,.14);padding:7px 9px;border-radius:9px;font-size:11px}
        .voice-stage{background:radial-gradient(circle at 50% 35%,#172554,#020617 58%)}.voice-call-center{display:flex;flex-direction:column;align-items:center;gap:9px}.voice-avatar-ring{padding:14px;border-radius:50%;border:1px solid rgba(255,255,255,.14);box-shadow:0 0 0 24px rgba(79,70,229,.06),0 0 0 48px rgba(79,70,229,.025);animation:callPulse 2s ease-out infinite}.voice-avatar{width:150px;height:150px;border-radius:50%;background:linear-gradient(145deg,#4f46e5,#0ea5e9);display:flex;align-items:center;justify-content:center;font-size:58px;font-weight:800}.voice-call-center h2{margin:12px 0 0;font-size:32px}.voice-call-center span{color:#94a3b8}
        .active-call-controls{min-height:116px;flex:0 0 116px;display:flex;align-items:center;justify-content:center;gap:18px;background:rgba(2,6,23,.92);border-top:1px solid rgba(255,255,255,.08);backdrop-filter:blur(20px)}.round-call-control{width:76px;border:0;background:transparent;color:#fff;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer}.round-call-control span{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#1e293b;font-size:20px;border:1px solid rgba(255,255,255,.08)}.round-call-control small{color:#cbd5e1;font-size:10px;white-space:nowrap}.round-call-control.selected span{background:#334155}.round-call-control.end span{background:#ef4444;transform:rotate(135deg)}
        @keyframes callPulse{0%{transform:scale(.84);opacity:.2}55%{opacity:1}100%{transform:scale(1.16);opacity:0}}@keyframes ringDot{0%,100%{opacity:.5;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
        @media(max-width:700px){.active-call-topbar{padding:0 16px}.call-security-pill{display:none}.active-call-controls{gap:8px;min-height:104px;flex-basis:104px}.round-call-control{width:64px}.round-call-control span{width:48px;height:48px}.local-preview{right:12px;bottom:16px;width:34vw}.local-preview.screen-preview{width:52vw}.incoming-call-actions{gap:48px;margin-top:42px}.call-action span{width:68px;height:68px}}      


        @media (max-width: 900px) {
          .communication-sidebar { width:270px; min-width:270px; }
          .messages-area { padding:20px 16px 24px; }
          .message-bubble { max-width:84%; }
        }

        @media (max-width: 650px) {
          .communication-sidebar { width:92px; min-width:92px; }
          .communication-sidebar::before { display:none; }
          .sidebar-header { padding:24px 10px 14px; }
          .sidebar-header h2 { font-size:13px; text-align:center; }
          .sidebar-header h2::before { display:none; }
          .connection-status { justify-content:center; padding:0; font-size:8px; }
          .sidebar-quick-actions { grid-template-columns:1fr; padding:10px 8px 2px; }
          .sidebar-quick-actions button { font-size:0; min-height:36px; }
          .sidebar-quick-actions button:first-child::before { content:"👤"; font-size:15px; }
          .sidebar-quick-actions button:last-child::before { content:"＋"; font-size:18px; }
          .contact-search { margin:9px 8px; padding:0 9px; justify-content:center; }
          .contact-search input { display:none; }
          .contact-item { justify-content:center; padding:8px 5px; }
          .contact-info { display:none; }
          .chat-header { padding:10px 11px; }
          .chat-actions { gap:4px; }
          .chat-actions button { width:33px; height:33px; font-size:13px; }
          .chat-actions button:nth-child(3), .chat-actions button:nth-child(4) { display:none; }
          .message-input-area { padding:8px; gap:5px; }
          .speech-tools select { max-width:74px; }
          .message-input-area textarea { font-size:12px; }
          .profile-modal { padding:18px; border-radius:19px; }
        }

        .communication-page { background: radial-gradient(circle at 12% 8%, rgba(16,185,129,.13), transparent 28%), radial-gradient(circle at 85% 15%, rgba(34,197,94,.08), transparent 30%), #050908 !important; }
        .communication-sidebar { background: linear-gradient(180deg, rgba(7,18,14,.98), rgba(4,10,8,.99)) !important; border-right-color: rgba(52,211,153,.16) !important; }
        .sidebar-quick-actions button:hover, .contact-item.active { border-color: rgba(52,211,153,.35) !important; background: rgba(16,185,129,.12) !important; }
        .primary-modal-button, .send-button { background: linear-gradient(135deg,#059669,#10b981) !important; }
        .ai-header-button.active { background: rgba(16,185,129,.18) !important; border-color: rgba(52,211,153,.4) !important; }
        .ai-question-box { margin: 12px 0 0; padding: 12px; border: 1px solid rgba(52,211,153,.18); border-radius: 16px; background: rgba(16,185,129,.055); }
        .ai-question-title { font-size: 12px; font-weight: 800; margin-bottom: 8px; color: #a7f3d0; }
        .ai-question-row { display:flex; gap:8px; align-items:center; }
        .ai-question-row input { flex:1; min-width:0; border:1px solid rgba(148,163,184,.18); background:#07100d; color:#f8fafc; border-radius:12px; padding:11px 12px; outline:none; }
        .ai-question-row input:focus { border-color: rgba(52,211,153,.55); box-shadow:0 0 0 3px rgba(16,185,129,.08); }
        .ai-question-row button { width:40px; height:40px; border:0; border-radius:12px; background:#059669; color:white; cursor:pointer; font-size:16px; }
        .ai-question-row button:disabled { opacity:.4; cursor:not-allowed; }
      `}</style>

      {profileOpen && (
        <div className="modal-backdrop" onClick={() => setProfileOpen(false)}>
          <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row"><div><span className="eyebrow">LIFEOS IDENTITY</span><h2>My Profile</h2></div><button onClick={() => setProfileOpen(false)}>✕</button></div>
            <div className="profile-avatar-large">{profile.avatar ? <img src={getFileUrl(profile.avatar)} alt="Profile" /> : (profile.name || "U").slice(0,1).toUpperCase()}</div>
            <input ref={profileAvatarInputRef} type="file" accept="image/*" style={{display:"none"}} onChange={uploadProfileAvatar} />
            <button className="avatar-change-button" onClick={() => profileAvatarInputRef.current?.click()}>📷 Change profile photo</button>
            <label>Name<input value={profile.name} onChange={(e) => setProfile((p) => ({...p, name:e.target.value}))} /></label>
            <label>Gmail / Email<input value={profile.email} onChange={(e) => setProfile((p) => ({...p, email:e.target.value}))} /></label>
            <label>Mobile Number<input value={profile.phone} onChange={(e) => setProfile((p) => ({...p, phone:e.target.value}))} placeholder="+91 98765 43210" /></label>
            <label>About<textarea value={profile.about} onChange={(e) => setProfile((p) => ({...p, about:e.target.value}))} rows={3} placeholder="Hey! I am using LifeOS AI." /></label>
            <label>Preferred Language<select value={profile.language} onChange={(e) => setProfile((p) => ({...p, language:e.target.value}))}><option>English</option><option>Hindi</option><option>Marathi</option><option>Kannada</option></select></label>
            <button className="primary-modal-button" onClick={saveLifeOSProfile} disabled={profileSaving}>{profileSaving ? "Saving..." : "Save Profile"}</button>
          </div>
        </div>
      )}

      {addContactOpen && (
        <div className="modal-backdrop" onClick={() => setAddContactOpen(false)}>
          <div className="profile-modal compact" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row"><div><span className="eyebrow">CONTACTS</span><h2>Add Contact</h2></div><button onClick={() => setAddContactOpen(false)}>✕</button></div>
            <p className="modal-help">Search by name, Gmail or mobile number.</p>
            <input className="modal-search" value={contactQuery} onChange={(e) => setContactQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addContactBySearch()} placeholder="Name, Gmail or mobile..." autoFocus />
            <button className="primary-modal-button" onClick={addContactBySearch}>＋ Add Contact</button>
          </div>
        </div>
      )}

      {cameraOpen && (
        <div className="media-capture-overlay">
          <div className="media-capture-card">
            <div className="media-capture-header"><strong>{cameraMode === "photo" ? "Take a photo" : "Record a live video"}</strong><button onClick={closeCamera}>✕</button></div>
            <div className="camera-preview-wrap"><video ref={cameraVideoRef} autoPlay muted playsInline /></div>
            <div className="media-capture-controls">
              {cameraMode === "photo" ? <button className="capture-primary" onClick={capturePhoto} disabled={sending}>📸 Capture & Send</button> : cameraRecording ? <button className="capture-stop" onClick={stopLiveVideoRecording}>⏹ Stop & Send</button> : <button className="capture-primary" onClick={startLiveVideoRecording} disabled={sending}>🔴 Start Recording</button>}
              <button onClick={closeCamera}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showCallHistory && (
        <div className="media-capture-overlay" onClick={() => setShowCallHistory(false)}>
          <div className="call-history-card" onClick={(e) => e.stopPropagation()}>
            <div className="media-capture-header"><div><strong>Call history</strong><small>Recent LifeOS calls</small></div><button onClick={() => setShowCallHistory(false)}>✕</button></div>
            <div className="call-history-list">
              {callHistory.length === 0 ? <div className="history-empty">📞<strong>No calls yet</strong><span>Your voice and video calls will appear here.</span></div> : callHistory.map((call) => (
                <div className="history-item" key={call.id}>
                  <div className={`history-icon ${call.direction === "incoming" ? "incoming" : "outgoing"}`}>{call.type === "video" ? "🎥" : "📞"}</div>
                  <div className="history-main"><strong>{call.userName}</strong><span>{call.direction === "incoming" ? "Incoming" : "Outgoing"} · {call.status}</span></div>
                  <div className="history-meta"><span>{call.duration ? formatCallDuration(call.duration) : "—"}</span><small>{new Date(call.timestamp).toLocaleString()}</small></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(callState !== "idle" || incomingCall) && (
        <div className={`call-experience-overlay ${incomingCall && callState === "incoming" ? "incoming-mode" : "active-mode"}`}>
          {incomingCall && callState === "incoming" ? (
            <div className="incoming-call-screen">
              <div className="incoming-call-backdrop" />
              <div className="incoming-call-content">
                <div className="incoming-brand">LIFEOS <span>AI</span></div>
                <div className="incoming-avatar-wrap">
                  <div className="incoming-avatar-pulse" />
                  <div className="incoming-avatar">{(incomingCall.senderName || "U").slice(0, 1).toUpperCase()}</div>
                </div>
                <div className="incoming-call-label">Incoming {incomingCall.callType === "video" ? "Video" : "Voice"} Call</div>
                <h1>{incomingCall.senderName || "User"}</h1>
                <p>{incomingCall.callType === "video" ? "Video call" : "LifeOS voice call"} · Calling you now</p>
                <div className="ringing-pill"><span className="ringing-dot" /> Ringing</div>
                <div className="incoming-call-actions">
                  <button className="call-action reject" onClick={rejectCall} aria-label="Reject call"><span>✕</span><small>Decline</small></button>
                  <button className="call-action accept" onClick={acceptCall} aria-label="Accept call"><span>☎</span><small>Accept</small></button>
                </div>
                <div className="ringtone-note">🔔 Premium LifeOS ringtone</div>
              </div>
            </div>
          ) : (
            <div className="active-call-screen">
              <div className="active-call-topbar">
                <div className="active-call-person">
                  <div className="call-mini-avatar">{(callPartnerRef.current?.name || selectedContact?.name || "U").slice(0, 1).toUpperCase()}</div>
                  <div><strong>{callPartnerRef.current?.name || selectedContact?.name || "User"}</strong><span>{callState === "outgoing" ? "Calling…" : `Connected · ${formatCallDuration(callSeconds)}`}</span></div>
                </div>
                <div className="call-security-pill">● Private LifeOS call</div>
              </div>
              <div className={`active-call-stage ${callType === "video" ? "video-stage" : "voice-stage"}`}>
                {callType === "video" ? (
                  <>
                    <video ref={remoteVideoRef} autoPlay playsInline className="remote-call-video" />
                    <div className="remote-placeholder">
                      <div className="remote-avatar">{(callPartnerRef.current?.name || selectedContact?.name || "U").slice(0, 1).toUpperCase()}</div>
                      <strong>{callState === "outgoing" ? "Calling…" : "Connecting video…"}</strong>
                    </div>
                    <div className={`local-preview ${screenSharing ? "screen-preview" : ""}`}>
                      <video ref={localVideoRef} autoPlay muted playsInline />
                      {screenSharing && <div className="sharing-badge">🖥 Live screen sharing</div>}
                    </div>
                  </>
                ) : (
                  <div className="voice-call-center">
                    <div className="voice-avatar-ring"><div className="voice-avatar">{(callPartnerRef.current?.name || selectedContact?.name || "U").slice(0, 1).toUpperCase()}</div></div>
                    <h2>{callPartnerRef.current?.name || selectedContact?.name || "User"}</h2>
                    <span>{callState === "outgoing" ? "Calling…" : formatCallDuration(callSeconds)}</span>
                  </div>
                )}
              </div>
              <div className="active-call-controls">
                <button className={`round-call-control ${callMuted ? "selected" : ""}`} onClick={toggleMute}><span>{callMuted ? "🔇" : "🎙"}</span><small>{callMuted ? "Unmute" : "Mute"}</small></button>
                {callType === "video" && <button className={`round-call-control ${cameraOff ? "selected" : ""}`} onClick={toggleCamera}><span>{cameraOff ? "📷" : "📹"}</span><small>{cameraOff ? "Camera on" : "Camera"}</small></button>}
                {callType === "video" && <button className={`round-call-control ${screenSharing ? "selected" : ""}`} onClick={toggleScreenShare}><span>🖥</span><small>{screenSharing ? "Stop share" : "Share screen"}</small></button>}
                <button className="round-call-control end" onClick={() => finishCall("completed", true)}><span>☎</span><small>End call</small></button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );

}
