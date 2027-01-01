from fastapi import (
    FastAPI,
    WebSocket,
    WebSocketDisconnect,
    HTTPException,
    UploadFile,
    File,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from datetime import datetime, timezone
from dotenv import load_dotenv
from google import genai

import json
import os
import hashlib
import uuid


# =====================================================
# ENVIRONMENT
# =====================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if GEMINI_API_KEY:
    print("✅ Gemini API key loaded")
else:
    print("⚠️ GEMINI_API_KEY not found")


# =====================================================
# GEMINI CLIENT
# =====================================================

gemini_client = None

if GEMINI_API_KEY:

    try:

        gemini_client = genai.Client(
            api_key=GEMINI_API_KEY
        )

        print("🤖 Gemini client initialized")

    except Exception as error:

        print(
            "❌ Gemini initialization error:",
            repr(error)
        )


GEMINI_MODEL = "gemini-3.6-flash"


# =====================================================
# APP
# =====================================================

app = FastAPI(
    title="LifeOS AI API",
    description="Real-Time Communication + Intelligent Workspace",
    version="5.1.0",
)


# =====================================================
# CORS
# =====================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "https://rcp-ai.vercel.app",
    "https://rcp-ai-1.onrender.com",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================================
# DATABASE FILES
# =====================================================

USERS_FILE = "users.json"
MESSAGES_FILE = "messages.json"


# =====================================================
# FILE STORAGE
# =====================================================

UPLOAD_DIR = "uploads"

os.makedirs(
    UPLOAD_DIR,
    exist_ok=True
)


# =====================================================
# STATIC FILES
# =====================================================

app.mount(
    "/uploads",
    StaticFiles(directory=UPLOAD_DIR),
    name="uploads"
)


# =====================================================
# ALLOWED FILE EXTENSIONS
# =====================================================

ALLOWED_EXTENSIONS = {

    # Images
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp",
    ".bmp",

    # Documents
    ".pdf",
    ".doc",
    ".docx",
    ".txt",

    # Spreadsheets
    ".xls",
    ".xlsx",
    ".csv",

    # Presentations
    ".ppt",
    ".pptx",

    # Audio
    ".mp3",
    ".wav",
    ".ogg",
    ".m4a",

    # Video
    ".mp4",
    ".webm",
    ".mov",

    # Archives
    ".zip",
    ".rar",
    ".7z",
}


# =====================================================
# MAX FILE SIZE
# =====================================================

MAX_FILE_SIZE = 25 * 1024 * 1024


# =====================================================
# JSON HELPERS
# =====================================================

def load_json(filename, default):

    if not os.path.exists(filename):
        return default

    try:

        with open(
            filename,
            "r",
            encoding="utf-8"
        ) as file:

            return json.load(file)

    except Exception as error:

        print(
            f"⚠️ JSON load error ({filename}):",
            repr(error)
        )

        return default


def save_json(filename, data):

    with open(
        filename,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            data,
            file,
            indent=4,
            ensure_ascii=False
        )


# =====================================================
# USERS
# =====================================================

def load_users():

    data = load_json(
        USERS_FILE,
        []
    )

    if isinstance(data, list):
        return data

    return []


def save_users(users):

    save_json(
        USERS_FILE,
        users
    )


# =====================================================
# MESSAGES
# =====================================================

def load_messages():

    data = load_json(
        MESSAGES_FILE,
        []
    )

    if isinstance(data, list):
        return data

    return []


def save_messages(messages):

    save_json(
        MESSAGES_FILE,
        messages
    )


# =====================================================
# PASSWORD HASH
# =====================================================

def hash_password(password: str):

    return hashlib.sha256(
        password.encode("utf-8")
    ).hexdigest()


# =====================================================
# REQUEST MODELS
# =====================================================

class RegisterRequest(BaseModel):

    name: str
    email: str
    password: str
    phone: str = ""
    language: str = "English"


class LoginRequest(BaseModel):

    email: str = ""
    phone: str = ""
    email_or_phone: str = ""
    password: str


class ProfileUpdateRequest(BaseModel):

    name: str = ""
    email: str = ""
    phone: str = ""
    about: str = ""
    language: str = "English"
    avatar: str = ""


class ContactAddRequest(BaseModel):

    contact_id: str


class MessageRequest(BaseModel):

    senderId: str
    receiverId: str
    text: str


# =====================================================
# AI REQUEST
# =====================================================

class AIRequest(BaseModel):

    mode: str
    messages: list


# =====================================================
# AI ACTION REQUEST
# =====================================================

class AIActionRequest(BaseModel):

    messages: list


class AIAskRequest(BaseModel):

    question: str
    messages: list = []


# =====================================================
# CONNECTION MANAGER
# =====================================================

class ConnectionManager:

    def __init__(self):

        self.active_connections = {}


    def disconnect(self, user_id: str):

        if user_id in self.active_connections:

            del self.active_connections[user_id]

            print(
                f"🔴 USER DISCONNECTED: {user_id}"
            )

            print(
                f"👥 Active Users: "
                f"{len(self.active_connections)}"
            )


    async def send_to_user(
        self,
        user_id: str,
        message: dict
    ):

        if user_id not in self.active_connections:

            print(
                f"⚠️ User not connected: {user_id}"
            )

            return

        socket = (
            self.active_connections[user_id]["socket"]
        )

        try:

            await socket.send_json(
                message
            )

        except Exception as error:

            print(
                "❌ Send error:",
                repr(error)
            )

            self.disconnect(
                user_id
            )


    async def broadcast(
        self,
        message: dict
    ):

        disconnected = []

        for user_id, connection in list(
            self.active_connections.items()
        ):

            try:

                await connection["socket"].send_json(
                    message
                )

            except Exception:

                disconnected.append(
                    user_id
                )

        for user_id in disconnected:

            self.disconnect(
                user_id
            )


manager = ConnectionManager()


# =====================================================
# HOME
# =====================================================

@app.get("/")
def home():

    return {

        "message":
            "LifeOS AI Backend is running!",

        "status":
            "online",

        "version":
            "4.1.0",

        "gemini":
            "configured"
            if gemini_client
            else "not configured",

        "gemini_model":
            GEMINI_MODEL,

    }


# =====================================================
# API STATUS
# =====================================================

@app.get("/api/status")
def api_status():

    return {

        "backend":
            "online",

        "websocket":
            "available",

        "registered_users":
            len(load_users()),

        "stored_messages":
            len(load_messages()),

        "active_connections":
            len(manager.active_connections),

        "file_sharing": "available",
        "profile": "available",
        "contacts": "available",

        "ai":
            "available"
            if gemini_client
            else "not_configured",

        "ai_model":
            GEMINI_MODEL,

        "ai_actions":
            "available"
            if gemini_client
            else "not_configured",

    }


# =====================================================
# REGISTER
# =====================================================

@app.post("/api/register")
def register_user(
    data: RegisterRequest
):

    name = data.name.strip()

    email = data.email.strip().lower()

    password = data.password.strip()
    phone = data.phone.strip()

    if not name:

        raise HTTPException(
            status_code=400,
            detail="Name is required"
        )

    if not email:

        raise HTTPException(
            status_code=400,
            detail="Email is required"
        )

    if len(password) < 6:

        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 6 characters"
        )

    users = load_users()

    for user in users:

        if user.get("email", "").lower() == email:
            raise HTTPException(status_code=400, detail="Email already registered")
        if phone and user.get("phone", "") == phone:
            raise HTTPException(status_code=400, detail="Mobile number already registered")

    user_id = (
        "user_"
        + uuid.uuid4().hex[:12]
    )

    new_user = {

        "id":
            user_id,

        "name":
            name,

        "email":
            email,

        "password":
            hash_password(password),

        "phone": phone,
        "about": "Hey! I am using LifeOS AI.",
        "language": data.language or "English",
        "avatar": "",
        "contacts": [],

    }

    users.append(
        new_user
    )

    save_users(
        users
    )

    print(
        f"🆕 USER REGISTERED: "
        f"{name} ({user_id})"
    )

    return {

        "success":
            True,

        "message":
            "Registration successful",

        "user": {

            "id":
                user_id,

            "name":
                name,

            "email":
                email,
            "phone": phone,
            "about": "Hey! I am using LifeOS AI.",
            "language": data.language or "English",
            "avatar": "",

        },

    }


# =====================================================
# LOGIN
# =====================================================

@app.post("/api/login")
def login_user(
    data: LoginRequest
):

    login_value = (data.email_or_phone or data.email or data.phone).strip()
    email = login_value.lower()
    phone = login_value
    password = data.password.strip()

    users = load_users()

    password_hash = hash_password(password)

    for user in users:

        matches_identity = (
            user.get("email", "").lower() == email
            or user.get("phone", "") == phone
        )

        if matches_identity and user.get("password") == password_hash:

            print(
                f"🔐 USER LOGIN: "
                f"{user['name']} ({user['id']})"
            )

            return {

                "success":
                    True,

                "message":
                    "Login successful",

                "user": {

                    "id":
                        user["id"],

                    "name":
                        user["name"],

                    "email": user.get("email", ""),
                    "phone": user.get("phone", ""),
                    "about": user.get("about", ""),
                    "language": user.get("language", "English"),
                    "avatar": user.get("avatar", ""),

                },

            }

    raise HTTPException(
        status_code=401,
        detail="Invalid email or password"
    )


# =====================================================
# GET USERS
# =====================================================

@app.get("/api/users")
def get_users():

    users = load_users()

    result = []

    for user in users:

        user_id = user["id"]

        result.append({

            "id":
                user_id,

            "name":
                user["name"],

            "email": user.get("email", ""),
            "phone": user.get("phone", ""),
            "about": user.get("about", ""),
            "language": user.get("language", "English"),
            "avatar": user.get("avatar", ""),

            "online":
                user_id
                in manager.active_connections,

        })

    return {

        "success":
            True,

        "users":
            result,

    }


# =====================================================
# PROFILE UPDATE
# =====================================================

@app.put("/api/users/{user_id}")
def update_profile(user_id: str, data: ProfileUpdateRequest):

    users = load_users()
    target = None
    for user in users:
        if str(user.get("id")) == str(user_id):
            target = user
            break

    if target is None:
        raise HTTPException(status_code=404, detail="User not found")

    name = data.name.strip() or target.get("name", "User")
    email = data.email.strip().lower() or target.get("email", "")
    phone = data.phone.strip()

    for user in users:
        if str(user.get("id")) == str(user_id):
            continue
        if email and user.get("email", "").lower() == email:
            raise HTTPException(status_code=400, detail="Email already registered")
        if phone and user.get("phone", "") == phone:
            raise HTTPException(status_code=400, detail="Mobile number already registered")

    target.update({
        "name": name,
        "email": email,
        "phone": phone,
        "about": data.about.strip(),
        "language": data.language or "English",
        "avatar": data.avatar or target.get("avatar", ""),
        "contacts": target.get("contacts", []),
    })
    save_users(users)

    return {"success": True, "user": {
        "id": target["id"], "name": target["name"], "email": target["email"],
        "phone": target.get("phone", ""), "about": target.get("about", ""),
        "language": target.get("language", "English"), "avatar": target.get("avatar", ""),
    }}


# =====================================================
# ADD / GET CONTACTS
# =====================================================

@app.post("/api/contacts/{user_id}")
def add_contact(user_id: str, data: ContactAddRequest):
    users = load_users()
    owner = next((u for u in users if str(u.get("id")) == str(user_id)), None)
    contact = next((u for u in users if str(u.get("id")) == str(data.contact_id)), None)
    if not owner or not contact:
        raise HTTPException(status_code=404, detail="User or contact not found")
    contacts = [str(x) for x in owner.get("contacts", [])]
    if str(contact["id"]) not in contacts:
        contacts.append(str(contact["id"]))
    owner["contacts"] = contacts
    save_users(users)
    return {"success": True, "contacts": contacts}


@app.get("/api/contacts/{user_id}")
def get_contacts(user_id: str):
    users = load_users()
    owner = next((u for u in users if str(u.get("id")) == str(user_id)), None)
    if not owner:
        raise HTTPException(status_code=404, detail="User not found")
    ids = {str(x) for x in owner.get("contacts", [])}
    result = [u for u in users if str(u.get("id")) in ids]
    return {"success": True, "contacts": [{
        "id": u["id"], "name": u.get("name", "User"), "email": u.get("email", ""),
        "phone": u.get("phone", ""), "about": u.get("about", ""), "language": u.get("language", "English"),
        "avatar": u.get("avatar", ""), "online": str(u["id"]) in manager.active_connections
    } for u in result]}


# =====================================================
# GET CHAT HISTORY
# =====================================================

@app.get(
    "/api/messages/{user_id}/{contact_id}"
)
def get_chat_history(
    user_id: str,
    contact_id: str
):

    messages = load_messages()

    conversation = []

    for message in messages:

        sender = message.get(
            "senderId"
        )

        receiver = message.get(
            "receiverId"
        )

        same_conversation = (

            sender == user_id
            and
            receiver == contact_id

        ) or (

            sender == contact_id
            and
            receiver == user_id

        )

        if same_conversation:

            conversation.append(
                message
            )

    conversation.sort(
        key=lambda item:
        item.get(
            "timestamp",
            ""
        )
    )

    return {

        "success":
            True,

        "messages":
            conversation,

    }


# =====================================================
# FILE UPLOAD
# =====================================================

@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...)
):

    if not file.filename:

        raise HTTPException(
            status_code=400,
            detail="No file selected"
        )

    original_filename = (
        os.path.basename(
            file.filename
        )
    )

    extension = os.path.splitext(
        original_filename
    )[1].lower()

    if extension not in ALLOWED_EXTENSIONS:

        raise HTTPException(
            status_code=400,
            detail=(
                "File type not supported. "
                "Allowed files include images, "
                "PDF, DOC, DOCX, XLS, XLSX, "
                "audio, video and ZIP files."
            )
        )

    unique_name = (
        uuid.uuid4().hex
        + extension
    )

    file_path = os.path.join(
        UPLOAD_DIR,
        unique_name
    )

    total_size = 0

    try:

        with open(
            file_path,
            "wb"
        ) as buffer:

            while True:

                chunk = await file.read(
                    1024 * 1024
                )

                if not chunk:
                    break

                total_size += len(
                    chunk
                )

                if total_size > MAX_FILE_SIZE:

                    buffer.close()

                    if os.path.exists(
                        file_path
                    ):

                        os.remove(
                            file_path
                        )

                    raise HTTPException(
                        status_code=413,
                        detail=(
                            "File is too large. "
                            "Maximum size is 25 MB."
                        )
                    )

                buffer.write(
                    chunk
                )

    except HTTPException:

        raise

    except Exception as error:

        if os.path.exists(
            file_path
        ):

            os.remove(
                file_path
            )

        print(
            "❌ File upload error:",
            repr(error)
        )

        raise HTTPException(
            status_code=500,
            detail="File upload failed"
        )

    file_url = (
        f"/uploads/{unique_name}"
    )

    print(
        f"📎 FILE UPLOADED: "
        f"{original_filename} "
        f"({total_size} bytes)"
    )

    return {

        "success":
            True,

        "message":
            "File uploaded successfully",

        "file": {

            "originalName":
                original_filename,

            "filename":
                unique_name,

            "size":
                total_size,

            "extension":
                extension,

            "url":
                file_url,

        },

    }


# =====================================================
# AI ANALYSIS
# =====================================================

@app.post("/api/ai/analyze")
def analyze_chat(
    data: AIRequest
):

    print(
        "🧠 AI ANALYSIS REQUEST RECEIVED"
    )

    print(
        "📌 Requested mode:",
        data.mode
    )

    if not gemini_client:

        raise HTTPException(
            status_code=503,
            detail=(
                "Gemini AI is not configured. "
                "Check GEMINI_API_KEY in backend/.env"
            )
        )

    if not data.messages:

        raise HTTPException(
            status_code=400,
            detail="No messages provided"
        )

    mode = data.mode.strip().lower()

    allowed_modes = {
        "summary",
        "key_points",
        "tasks",
    }

    if mode not in allowed_modes:

        raise HTTPException(
            status_code=400,
            detail="Invalid AI analysis mode"
        )

    clean_messages = []

    for message in data.messages:

        if not isinstance(
            message,
            dict
        ):
            continue

        message_type = message.get(
            "type",
            "message"
        )

        if message_type != "message":
            continue

        if message.get(
            "deleted",
            False
        ):
            continue

        text = str(
            message.get(
                "text",
                ""
            )
        ).strip()

        if not text:
            continue

        sender_name = str(
            message.get(
                "senderName",
                "User"
            )
        )

        clean_messages.append(
            f"{sender_name}: {text}"
        )

    if not clean_messages:

        raise HTTPException(
            status_code=400,
            detail="No text messages available for AI analysis"
        )

    conversation = "\n".join(
        clean_messages[-100:]
    )

    # =================================================
    # AI INSTRUCTIONS
    # =================================================

    if mode == "summary":

        instruction = """
Summarize the following conversation clearly.

Give:

1. A short overview.
2. Main discussion points.
3. Important decisions or conclusions.
4. Any unresolved points.

Keep the response concise and useful.
"""

    elif mode == "key_points":

        instruction = """
Analyze the following conversation and extract the most important key points.

Use bullet points.

Do not invent information.

Only use information present in the conversation.
"""

    else:

        instruction = """
Analyze the following conversation and extract actionable tasks.

For each task provide:

- Task
- Person responsible, if clearly mentioned
- Deadline, if clearly mentioned

If no task exists, clearly say that no actionable tasks were found.

Do not invent deadlines or responsible people.
"""

    # =================================================
    # GEMINI PROMPT
    # =================================================

    prompt = f"""
You are LifeOS AI, an intelligent communication assistant.

{instruction}

Conversation:

{conversation}
"""

    print(
        "🤖 Sending request to Gemini..."
    )

    print(
        f"🧠 Gemini model: {GEMINI_MODEL}"
    )

    try:

        response = gemini_client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )

        print(
            "✅ Gemini response received"
        )

        result = (
            response.text
            if response and response.text
            else "AI returned an empty response."
        )

        print(
            "✅ AI analysis completed successfully"
        )

        return {

            "success":
                True,

            "mode":
                mode,

            "model":
                GEMINI_MODEL,

            "result":
                result.strip(),

        }

    except Exception as error:

        print(
            "❌ GEMINI API ERROR:"
        )

        print(
            repr(error)
        )

        error_message = str(
            error
        ).strip()

        if not error_message:

            error_message = (
                "Unknown Gemini API error"
            )

        raise HTTPException(
            status_code=500,
            detail=(
                "Gemini API error: "
                + error_message
            )
        )


# =====================================================
# AI ASK - FREE QUESTION
# =====================================================

@app.post("/api/ai/ask")
def ask_lifeos_ai(data: AIAskRequest):

    if not gemini_client:
        raise HTTPException(status_code=503, detail="Gemini AI is not configured. Check GEMINI_API_KEY in backend/.env")

    question = str(data.question or "").strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question is required")

    context_lines = []
    for message in (data.messages or [])[-100:]:
        if not isinstance(message, dict) or message.get("deleted", False):
            continue
        text = str(message.get("text", "")).strip()
        if text:
            sender = str(message.get("sender", message.get("senderName", "User")))
            context_lines.append(f"{sender}: {text}")

    context = "\n".join(context_lines) or "No conversation context is available."
    prompt = f"""You are LifeOS AI, a helpful communication assistant. Answer the user's question clearly and accurately. Use the conversation context when relevant. Do not invent facts that are not supported by the context when the question is about the conversation. If the question is general, answer normally.\n\nConversation context:\n{context}\n\nUser question:\n{question}"""

    try:
        response = gemini_client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        result = response.text.strip() if response and response.text else "AI returned an empty response."
        return {"success": True, "model": GEMINI_MODEL, "result": result}
    except Exception as error:
        print("❌ GEMINI ASK ERROR:", repr(error))
        raise HTTPException(status_code=500, detail=f"Gemini API error: {str(error).strip() or 'Unknown Gemini API error'}")


# =====================================================
# AI ACTION - EXTRACT TASKS
# =====================================================

@app.post("/api/ai/actions/tasks")
def extract_ai_tasks(
    data: AIActionRequest
):

    print(
        "⚡ AI ACTION REQUEST RECEIVED"
    )

    if not gemini_client:

        raise HTTPException(
            status_code=503,
            detail=(
                "Gemini AI is not configured. "
                "Check GEMINI_API_KEY in backend/.env"
            )
        )

    if not data.messages:

        raise HTTPException(
            status_code=400,
            detail="No messages provided"
        )

    clean_messages = []

    for message in data.messages:

        if not isinstance(
            message,
            dict
        ):
            continue

        if message.get(
            "type",
            "message"
        ) != "message":

            continue

        if message.get(
            "deleted",
            False
        ):
            continue

        text = str(
            message.get(
                "text",
                ""
            )
        ).strip()

        if not text:
            continue

        sender_name = str(
            message.get(
                "senderName",
                "User"
            )
        )

        clean_messages.append(
            f"{sender_name}: {text}"
        )

    if not clean_messages:

        raise HTTPException(
            status_code=400,
            detail="No text messages available"
        )

    conversation = "\n".join(
        clean_messages[-100:]
    )

    # =================================================
    # STRUCTURED TASK PROMPT
    # =================================================

    prompt = f"""
You are LifeOS AI Action Engine.

Analyze the following conversation and identify
only actionable tasks.

Return ONLY valid JSON.

Use exactly this structure:

{{
    "tasks": [
        {{
            "title": "Task title",
            "description": "Short description",
            "assignee": "Person name or null",
            "deadline": "Deadline or null",
            "priority": "low"
        }}
    ]
}}

Rules:

1. Do not invent tasks.
2. Do not invent deadlines.
3. Do not invent assignees.
4. If priority is not clear, use "low".
5. Priority can only be:
   "low", "medium", or "high".
6. If there are no actionable tasks, return:
   {{
       "tasks": []
   }}
7. Do not add markdown.
8. Return JSON only.

Conversation:

{conversation}
"""

    print(
        "🤖 Sending action request to Gemini..."
    )

    print(
        f"🧠 Gemini model: {GEMINI_MODEL}"
    )

    try:

        response = gemini_client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )

        print(
            "✅ Gemini action response received"
        )

        result = (
            response.text
            if response and response.text
            else ""
        ).strip()

        if not result:

            raise HTTPException(
                status_code=500,
                detail="Gemini returned an empty response"
            )

        # =================================================
        # REMOVE MARKDOWN CODE FENCES
        # =================================================

        if result.startswith("```"):

            result = result.replace(
                "```json",
                ""
            )

            result = result.replace(
                "```JSON",
                ""
            )

            result = result.replace(
                "```",
                ""
            )

            result = result.strip()

        # =================================================
        # PARSE JSON
        # =================================================

        try:

            parsed_result = json.loads(
                result
            )

        except json.JSONDecodeError:

            print(
                "❌ Gemini returned invalid JSON:"
            )

            print(
                result
            )

            raise HTTPException(
                status_code=500,
                detail="Gemini returned invalid task JSON"
            )

        tasks = parsed_result.get(
            "tasks",
            []
        )

        if not isinstance(
            tasks,
            list
        ):

            tasks = []

        # =================================================
        # CLEAN TASK DATA
        # =================================================

        clean_tasks = []

        for task in tasks:

            if not isinstance(
                task,
                dict
            ):
                continue

            title = str(
                task.get(
                    "title",
                    ""
                )
            ).strip()

            if not title:
                continue

            description = task.get(
                "description"
            )

            assignee = task.get(
                "assignee"
            )

            deadline = task.get(
                "deadline"
            )

            priority = str(
                task.get(
                    "priority",
                    "low"
                )
            ).lower().strip()

            if priority not in {
                "low",
                "medium",
                "high"
            }:

                priority = "low"

            clean_tasks.append({

                "title":
                    title,

                "description":
                    str(
                        description
                    ).strip()
                    if description
                    else "",

                "assignee":
                    assignee
                    if assignee
                    else None,

                "deadline":
                    deadline
                    if deadline
                    else None,

                "priority":
                    priority,

            })

        print(
            f"✅ AI extracted "
            f"{len(clean_tasks)} task(s)"
        )

        return {

            "success":
                True,

            "model":
                GEMINI_MODEL,

            "tasks":
                clean_tasks,

        }

    except HTTPException:

        raise

    except Exception as error:

        print(
            "❌ AI ACTION ERROR:"
        )

        print(
            repr(error)
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Gemini AI Action error: "
                + str(error)
            )
        )


# =====================================================
# DELETE MESSAGE
# =====================================================

@app.delete(
    "/api/messages/{message_id}"
)
def delete_message(
    message_id: str
):

    messages = load_messages()

    for message in messages:

        if message.get(
            "id"
        ) == message_id:

            message["deleted"] = True

            message["text"] = (
                "This message was deleted."
            )

            if message.get(
                "type"
            ) == "voice_message":

                message["audioData"] = None

            if message.get(
                "type"
            ) == "file_message":

                message["fileUrl"] = None

            save_messages(
                messages
            )

            return {

                "success":
                    True,

                "message":
                    "Message deleted",

            }

    raise HTTPException(
        status_code=404,
        detail="Message not found"
    )


# =====================================================
# EDIT MESSAGE
# =====================================================

@app.put(
    "/api/messages/{message_id}"
)
def edit_message(
    message_id: str,
    data: MessageRequest
):

    messages = load_messages()

    for message in messages:

        if message.get(
            "id"
        ) == message_id:

            message["text"] = (
                data.text.strip()
            )

            message["edited"] = True

            message["editedAt"] = (
                datetime.now(
                    timezone.utc
                ).isoformat()
            )

            save_messages(
                messages
            )

            return {

                "success":
                    True,

                "message":
                    message,

            }

    raise HTTPException(
        status_code=404,
        detail="Message not found"
    )


# =====================================================
# CLEAR CHAT
# =====================================================

@app.delete(
    "/api/chat/{user_id}/{contact_id}"
)
def clear_chat(
    user_id: str,
    contact_id: str
):

    messages = load_messages()

    remaining = []

    for message in messages:

        sender = message.get(
            "senderId"
        )

        receiver = message.get(
            "receiverId"
        )

        same_chat = (

            sender == user_id
            and
            receiver == contact_id

        ) or (

            sender == contact_id
            and
            receiver == user_id

        )

        if not same_chat:

            remaining.append(
                message
            )

    save_messages(
        remaining
    )

    return {

        "success":
            True,

        "message":
            "Chat cleared",

    }


# =====================================================
# USER LIST
# =====================================================

async def send_user_list():

    users = load_users()

    online_users = []

    for user in users:

        user_id = user["id"]

        if user_id in manager.active_connections:

            online_users.append({

                "id":
                    user_id,

                "name":
                    user["name"],

                "email":
                    user["email"],

                "online":
                    True,

            })

    await manager.broadcast({

        "type":
            "user_list",

        "users":
            online_users,

    })


# =====================================================
# WEBSOCKET CHAT
# =====================================================

@app.websocket("/ws/chat")
async def chat_websocket(
    websocket: WebSocket
):

    user_id = None

    user_name = "User"

    try:

        await websocket.accept()

        print(
            "🔵 New WebSocket connection"
        )

        # =================================================
        # USER JOIN
        # =================================================

        first_data = (
            await websocket.receive_json()
        )

        if (
            first_data.get("type")
            != "user_join"
        ):

            await websocket.close(
                code=1008,
                reason=
                "First message must be user_join"
            )

            return

        user_id = first_data.get(
            "userId"
        )

        user_name = first_data.get(
            "name",
            "User"
        )

        if not user_id:

            await websocket.close(
                code=1008,
                reason="User ID required"
            )

            return

        manager.active_connections[
            user_id
        ] = {

            "socket":
                websocket,

            "name":
                user_name,

        }

        print(
            f"🟢 USER CONNECTED: "
            f"{user_name} ({user_id})"
        )

        print(
            f"👥 Active Users: "
            f"{len(manager.active_connections)}"
        )

        # =================================================
        # CONNECTION SUCCESS
        # =================================================

        await websocket.send_json({

            "type":
                "connection_success",

            "userId":
                user_id,

            "message":
                "Connected to LifeOS AI",

        })

        await send_user_list()

        # =================================================
        # ONLINE
        # =================================================

        await manager.broadcast({

            "type":
                "user_status",

            "status":
                "online",

            "userId":
                user_id,

            "name":
                user_name,

        })

        # =================================================
        # MESSAGE LOOP
        # =================================================

        while True:

            data = (
                await websocket.receive_json()
            )

            message_type = data.get(
                "type"
            )

            # =================================================
            # NORMAL TEXT MESSAGE
            # =================================================

            # =================================================
            # WEBRTC CALL SIGNALING
            # =================================================

            if message_type in {"call_offer", "call_answer", "call_ice", "call_reject", "call_end"}:

                receiver_id = data.get("receiverId")

                if not receiver_id:
                    continue

                signal = {
                    "type": message_type,
                    "senderId": str(data.get("senderId", user_id)),
                    "senderName": data.get("senderName", user_name),
                    "receiverId": str(receiver_id),
                }

                for key in ("callType", "offer", "answer", "candidate", "reason"):
                    if key in data:
                        signal[key] = data[key]

                if str(receiver_id) in manager.active_connections:
                    await manager.send_to_user(str(receiver_id), signal)

                print(f"📞 CALL SIGNAL: {message_type} -> {receiver_id}")

            # =================================================
            # NORMAL TEXT MESSAGE
            # =================================================

            elif message_type == "message":

                sender_id = data.get(
                    "senderId",
                    user_id
                )

                receiver_id = data.get(
                    "receiverId"
                )

                text = data.get(
                    "text",
                    ""
                ).strip()

                if not receiver_id:
                    continue

                if not text:
                    continue

                message_id = (
                    data.get("id")
                    or
                    "msg_"
                    + uuid.uuid4().hex[:16]
                )

                timestamp = (
                    data.get(
                        "timestamp"
                    )
                    or
                    datetime.now(
                        timezone.utc
                    ).isoformat()
                )

                message = {

                    "type":
                        "message",

                    "id":
                        message_id,

                    "senderId":
                        sender_id,

                    "senderName":
                        data.get(
                            "senderName",
                            user_name
                        ),

                    "receiverId":
                        receiver_id,

                    "text":
                        text,

                    "time":
                        data.get(
                            "time",
                            ""
                        ),

                    "timestamp":
                        timestamp,

                    "status":
                        "sent",

                    "edited":
                        False,

                    "deleted":
                        False,

                }

                messages = load_messages()

                messages.append(
                    message
                )

                save_messages(
                    messages
                )

                print(
                    "💾 MESSAGE SAVED:",
                    message
                )

                receiver_online = (
                    receiver_id
                    in manager.active_connections
                )

                if receiver_online:

                    await manager.send_to_user(

                        receiver_id,

                        {

                            **message,

                            "status":
                                "delivered",

                        }

                    )

                await manager.send_to_user(

                    sender_id,

                    {

                        **message,

                        "type":
                            "message_sent",

                        "status":
                            "delivered"
                            if receiver_online
                            else "sent",

                    }

                )

            # =================================================
            # VOICE MESSAGE
            # =================================================

            elif message_type == "voice_message":

                sender_id = data.get(
                    "senderId",
                    user_id
                )

                receiver_id = data.get(
                    "receiverId"
                )

                audio_data = data.get(
                    "audioData"
                )

                mime_type = data.get(
                    "mimeType",
                    "audio/webm"
                )

                duration = data.get(
                    "duration",
                    0
                )

                time_value = data.get(
                    "time",
                    ""
                )

                timestamp = (
                    data.get(
                        "timestamp"
                    )
                    or
                    datetime.now(
                        timezone.utc
                    ).isoformat()
                )

                if not receiver_id:

                    print(
                        "⚠️ Voice message missing receiverId"
                    )

                    continue

                if not audio_data:

                    print(
                        "⚠️ Voice message missing audioData"
                    )

                    continue

                message_id = (
                    data.get("id")
                    or
                    "voice_"
                    + uuid.uuid4().hex[:16]
                )

                voice_message = {

                    "type":
                        "voice_message",

                    "id":
                        message_id,

                    "senderId":
                        sender_id,

                    "senderName":
                        data.get(
                            "senderName",
                            user_name
                        ),

                    "receiverId":
                        receiver_id,

                    "audioData":
                        audio_data,

                    "mimeType":
                        mime_type,

                    "duration":
                        duration,

                    "time":
                        time_value,

                    "timestamp":
                        timestamp,

                    "status":
                        "sent",

                    "edited":
                        False,

                    "deleted":
                        False,

                }

                messages = load_messages()

                messages.append(
                    voice_message
                )

                save_messages(
                    messages
                )

                print(
                    f"🎙️ VOICE MESSAGE SAVED: "
                    f"{sender_id} -> {receiver_id}"
                )

                receiver_online = (
                    receiver_id
                    in manager.active_connections
                )

                if receiver_online:

                    await manager.send_to_user(

                        receiver_id,

                        {

                            **voice_message,

                            "status":
                                "delivered",

                        }

                    )

                    print(
                        f"📤 VOICE SENT TO: "
                        f"{receiver_id}"
                    )

                else:

                    print(
                        f"⚠️ VOICE RECEIVER OFFLINE: "
                        f"{receiver_id}"
                    )

                await manager.send_to_user(

                    sender_id,

                    {

                        **voice_message,

                        "type":
                            "voice_message_sent",

                        "status":
                            "delivered"
                            if receiver_online
                            else "sent",

                    }

                )

            # =================================================
            # FILE MESSAGE
            # =================================================

            elif message_type == "file_message":

                sender_id = data.get(
                    "senderId",
                    user_id
                )

                receiver_id = data.get(
                    "receiverId"
                )

                file_url = data.get(
                    "fileUrl"
                )

                file_name = data.get(
                    "fileName",
                    "File"
                )

                file_size = data.get(
                    "fileSize",
                    0
                )

                file_type = data.get(
                    "fileType",
                    "application/octet-stream"
                )

                extension = data.get(
                    "extension",
                    ""
                )

                time_value = data.get(
                    "time",
                    ""
                )

                timestamp = (
                    data.get(
                        "timestamp"
                    )
                    or
                    datetime.now(
                        timezone.utc
                    ).isoformat()
                )

                if not receiver_id:

                    print(
                        "⚠️ File message missing receiverId"
                    )

                    continue

                if not file_url:

                    print(
                        "⚠️ File message missing fileUrl"
                    )

                    continue

                message_id = (
                    data.get("id")
                    or
                    "file_"
                    + uuid.uuid4().hex[:16]
                )

                file_message = {

                    "type":
                        "file_message",

                    "id":
                        message_id,

                    "senderId":
                        sender_id,

                    "senderName":
                        data.get(
                            "senderName",
                            user_name
                        ),

                    "receiverId":
                        receiver_id,

                    "fileUrl":
                        file_url,

                    "fileName":
                        file_name,

                    "fileSize":
                        file_size,

                    "fileType":
                        file_type,

                    "extension":
                        extension,

                    "text":
                        file_name,

                    "time":
                        time_value,

                    "timestamp":
                        timestamp,

                    "status":
                        "sent",

                    "edited":
                        False,

                    "deleted":
                        False,

                }

                messages = load_messages()

                messages.append(
                    file_message
                )

                save_messages(
                    messages
                )

                print(
                    f"📎 FILE MESSAGE SAVED: "
                    f"{file_name} "
                    f"{sender_id} -> {receiver_id}"
                )

                receiver_online = (
                    receiver_id
                    in manager.active_connections
                )

                if receiver_online:

                    await manager.send_to_user(

                        receiver_id,

                        {

                            **file_message,

                            "status":
                                "delivered",

                        }

                    )

                    print(
                        f"📤 FILE SENT TO: "
                        f"{receiver_id}"
                    )

                else:

                    print(
                        f"⚠️ FILE RECEIVER OFFLINE: "
                        f"{receiver_id}"
                    )

                await manager.send_to_user(

                    sender_id,

                    {

                        **file_message,

                        "type":
                            "file_message_sent",

                        "status":
                            "delivered"
                            if receiver_online
                            else "sent",

                    }

                )

            # =================================================
            # TYPING
            # =================================================

            elif message_type == "typing":

                sender_id = data.get(
                    "senderId",
                    user_id
                )

                receiver_id = data.get(
                    "receiverId"
                )

                if receiver_id:

                    await manager.send_to_user(

                        receiver_id,

                        {

                            "type":
                                "typing",

                            "senderId":
                                sender_id,

                            "senderName":
                                data.get(
                                    "senderName",
                                    user_name
                                ),

                            "receiverId":
                                receiver_id,

                            "isTyping":
                                data.get(
                                    "isTyping",
                                    False
                                ),

                        }

                    )

            # =================================================
            # READ RECEIPT
            # =================================================

            elif message_type == "read":

                message_id = data.get(
                    "messageId"
                )

                receiver_id = data.get(
                    "receiverId"
                )

                messages = load_messages()

                for message in messages:

                    if message.get(
                        "id"
                    ) == message_id:

                        message["status"] = "read"

                        break

                save_messages(
                    messages
                )

                if receiver_id:

                    await manager.send_to_user(

                        receiver_id,

                        {

                            "type":
                                "message_read",

                            "messageId":
                                message_id,

                            "readerId":
                                user_id,

                        }

                    )

            # =================================================
            # EDIT
            # =================================================

            elif message_type == "edit_message":

                message_id = data.get(
                    "messageId"
                )

                new_text = data.get(
                    "text",
                    ""
                ).strip()

                messages = load_messages()

                edited_message = None

                for message in messages:

                    if message.get(
                        "id"
                    ) == message_id:

                        message["text"] = new_text

                        message["edited"] = True

                        edited_message = message

                        break

                if edited_message:

                    save_messages(
                        messages
                    )

                    receiver_id = (
                        edited_message[
                            "receiverId"
                        ]
                    )

                    await manager.send_to_user(

                        receiver_id,

                        {

                            "type":
                                "message_edited",

                            "message":
                                edited_message,

                        }

                    )

                    await manager.send_to_user(

                        user_id,

                        {

                            "type":
                                "message_edited",

                            "message":
                                edited_message,

                        }

                    )

            # =================================================
            # DELETE
            # =================================================

            elif message_type == "delete_message":

                message_id = data.get(
                    "messageId"
                )

                messages = load_messages()

                deleted_message = None

                for message in messages:

                    if message.get(
                        "id"
                    ) == message_id:

                        message["deleted"] = True

                        if message.get(
                            "type"
                        ) == "voice_message":

                            message["audioData"] = None

                        if message.get(
                            "type"
                        ) == "file_message":

                            message["fileUrl"] = None

                        message["text"] = (
                            "This message was deleted."
                        )

                        deleted_message = message

                        break

                if deleted_message:

                    save_messages(
                        messages
                    )

                    receiver_id = (
                        deleted_message[
                            "receiverId"
                        ]
                    )

                    update = {

                        "type":
                            "message_deleted",

                        "messageId":
                            message_id,

                    }

                    await manager.send_to_user(

                        receiver_id,

                        update

                    )

                    await manager.send_to_user(

                        user_id,

                        update

                    )

    except WebSocketDisconnect:

        print(
            "⚠️ WebSocket disconnected"
        )

        if user_id:

            manager.disconnect(
                user_id
            )

            await send_user_list()

            await manager.broadcast({

                "type":
                    "user_status",

                "status":
                    "offline",

                "userId":
                    user_id,

            })

    except Exception as error:

        print(
            "❌ WebSocket error:",
            repr(error)
        )

        if user_id:

            manager.disconnect(
                user_id
            )

            await send_user_list()

            await manager.broadcast({

                "type":
                    "user_status",

                "status":
                    "offline",

                "userId":
                    user_id,

            })