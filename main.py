"""
Relationship Master - FastAPI Backend
All APIs in one file for easy maintenance
Port: 8515
"""

import os
from fastapi import FastAPI, HTTPException, Depends, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse, StreamingResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import sqlite3
import hashlib
import json
import secrets
import csv
import io

# Import AI service
from chatbot import MultiAgentChatService

app = FastAPI(title="Relationship Master API", version="2.0")

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== Database ====================
import os
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(CURRENT_DIR, "users.db")
USER_DATA_PATH = os.path.join(CURRENT_DIR, "user_data")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            is_admin INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            last_login TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# ==================== Models ====================
class UserLogin(BaseModel):
    username: str
    password: str

class UserRegister(BaseModel):
    username: str
    password: str

class Contact(BaseModel):
    name: str
    relation: str = ""
    last_contact: str = ""
    next_contact: str = ""
    chat_history: str = ""
    notes: str = ""
    group_name: str = "默认分组"

class ContactUpdate(BaseModel):
    name: Optional[str] = None
    relation: Optional[str] = None
    last_contact: Optional[str] = None
    next_contact: Optional[str] = None
    chat_history: Optional[str] = None
    notes: Optional[str] = None
    group_name: Optional[str] = None

class Schedule(BaseModel):
    date: str
    content: str
    priority: str = "普通"
    status: str = "待办"
    repeat_type: str = ""

class ScheduleUpdate(BaseModel):
    date: Optional[str] = None
    content: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    repeat_type: Optional[str] = None

class ChatMessage(BaseModel):
    message: str

# ==================== Auth Helpers ====================
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_token(token: str) -> Optional[str]:
    """Verify token and return username"""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT username FROM users WHERE password_hash LIKE ?", (f"%{token[-16:]}%",))
    result = cursor.fetchone()
    conn.close()
    if result:
        return result['username']
    return None

# ==================== User Database Helpers ====================
def get_user_db_path(username: str) -> str:
    user_dir = os.path.join(USER_DATA_PATH, username)
    os.makedirs(user_dir, exist_ok=True)
    return os.path.join(user_dir, "contacts.db")

def init_user_db(username: str):
    """Initialize user database - only create if not exists"""
    db_path = get_user_db_path(username)
    # If database already exists, don't modify it
    if os.path.exists(db_path):
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Contacts table (matching original schema)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            relation TEXT,
            last_contact TEXT,
            next_contact TEXT,
            notes TEXT,
            next_action_plan TEXT,
            chat_history TEXT,
            group_name TEXT DEFAULT '默认分组'
        )
    ''')
    
    # Schedule table (matching original schema - no id column)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS schedule (
            date TEXT,
            content TEXT,
            status TEXT DEFAULT '待办',
            priority TEXT DEFAULT '普通',
            repeat_type TEXT DEFAULT NULL
        )
    ''')
    
    conn.commit()
    conn.close()

def get_user_db(username: str):
    db_path = get_user_db_path(username)
    if not os.path.exists(db_path):
        init_user_db(username)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

# ==================== Auth APIs ====================
@app.post("/api/auth/login")
async def login(user: UserLogin):
    conn = get_db()
    cursor = conn.cursor()
    password_hash = hash_password(user.password)
    cursor.execute(
        "SELECT * FROM users WHERE username = ? AND password_hash = ?",
        (user.username, password_hash)
    )
    result = cursor.fetchone()
    
    if result:
        # Update last login
        cursor.execute(
            "UPDATE users SET last_login = ? WHERE username = ?",
            (datetime.now().isoformat(), user.username)
        )
        conn.commit()
        conn.close()
        
        # Initialize user database
        init_user_db(user.username)
        
        token = secrets.token_hex(32)
        return {
            "success": True,
            "token": token,
            "username": user.username,
            "is_admin": result['is_admin']
        }
    
    conn.close()
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/api/auth/register")
async def register(user: UserRegister):
    conn = get_db()
    cursor = conn.cursor()
    
    # Check if user exists
    cursor.execute("SELECT * FROM users WHERE username = ?", (user.username,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    password_hash = hash_password(user.password)
    cursor.execute(
        "INSERT INTO users (username, password_hash) VALUES (?, ?)",
        (user.username, password_hash)
    )
    conn.commit()
    conn.close()
    
    # Initialize user database
    init_user_db(user.username)
    
    return {"success": True, "message": "Registration successful"}

# ==================== Contacts APIs ====================
@app.get("/api/contacts")
async def get_contacts(username: str, group: str = "all", search: str = ""):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    query = "SELECT * FROM contacts WHERE 1=1"
    params = []
    
    if group and group != "all":
        query += " AND group_name = ?"
        params.append(group)
    
    if search:
        query += " AND name LIKE ?"
        params.append(f"%{search}%")
    
    query += " ORDER BY next_contact ASC"
    cursor.execute(query, params)
    contacts = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return {"contacts": contacts}

@app.post("/api/contacts")
async def create_contact(username: str, contact: Contact):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO contacts (name, relation, last_contact, next_contact, chat_history, notes, group_name) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (contact.name, contact.relation, contact.last_contact, contact.next_contact, contact.chat_history, contact.notes, contact.group_name)
    )
    conn.commit()
    contact_id = cursor.lastrowid
    conn.close()
    
    return {"success": True, "id": contact_id}

@app.put("/api/contacts/{contact_id}")
async def update_contact(contact_id: int, username: str, contact: ContactUpdate):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    updates = []
    params = []
    for field, value in contact.dict(exclude_unset=True).items():
        if value is not None:
            updates.append(f"{field} = ?")
            params.append(value)
    
    if updates:
        params.append(contact_id)
        cursor.execute(f"UPDATE contacts SET {', '.join(updates)} WHERE id = ?", params)
        conn.commit()
    
    conn.close()
    return {"success": True}

@app.delete("/api/contacts/{contact_id}")
async def delete_contact(contact_id: int, username: str):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM contacts WHERE id = ?", (contact_id,))
    conn.commit()
    conn.close()
    
    return {"success": True}

@app.get("/api/contacts/groups")
async def get_contact_groups(username: str):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute("SELECT DISTINCT group_name FROM contacts WHERE group_name != ''")
    groups = [row['group_name'] for row in cursor.fetchall()]
    conn.close()
    
    return {"groups": groups}

# ==================== Schedule APIs ====================
@app.get("/api/schedule")
async def get_schedule(username: str, days: int = 0, status: str = ""):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    today = datetime.now().date()
    
    query = "SELECT rowid as id, * FROM schedule WHERE 1=1"
    params = []
    
    if days > 0:
        end_date = today + timedelta(days=days)
        # Include all tasks up to end_date, including past ones (overdue)
        query += " AND date <= ?"
        params.append(end_date.isoformat())
    
    if status:
        # Handle different status values
        # If status is 'pending', we want to exclude finished tasks
        if status.lower() == 'pending':
            # Exclude tasks with status 'Done', 'done', 'completed', 'Completed'
            query += " AND LOWER(status) NOT IN ('done', 'completed')"
        else:
            query += " AND LOWER(status) = LOWER(?)"
            params.append(status)
    
    query += " ORDER BY date ASC, priority DESC"
    cursor.execute(query, params)
    schedules = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return {"schedules": schedules}

@app.get("/api/schedule/today")
async def get_today_schedule(username: str):
    conn = get_user_db(username)
    cursor = conn.cursor()
    today = datetime.now().date().isoformat()
    
    # Exclude finished tasks
    cursor.execute(
        "SELECT rowid as id, * FROM schedule WHERE date LIKE ? AND LOWER(status) NOT IN ('done', 'completed') ORDER BY priority DESC",
        (f"{today}%",)
    )
    schedules = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return {"schedules": schedules}

@app.post("/api/schedule")
async def create_schedule(username: str, schedule: Schedule):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO schedule (date, content, priority, status, repeat_type) VALUES (?, ?, ?, ?, ?)",
        (schedule.date, schedule.content, schedule.priority, schedule.status, schedule.repeat_type)
    )
    conn.commit()
    schedule_id = cursor.lastrowid
    conn.close()
    
    return {"success": True, "id": schedule_id}

@app.put("/api/schedule/{schedule_id}")
async def update_schedule(schedule_id: int, username: str, schedule: ScheduleUpdate):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    updates = []
    params = []
    for field, value in schedule.dict(exclude_unset=True).items():
        if value is not None:
            updates.append(f"{field} = ?")
            params.append(value)
    
    if updates:
        params.append(schedule_id)
        cursor.execute(f"UPDATE schedule SET {', '.join(updates)} WHERE id = ?", params)
        conn.commit()
    
    conn.close()
    return {"success": True}

@app.delete("/api/schedule/{schedule_id}")
async def delete_schedule(schedule_id: int, username: str):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM schedule WHERE rowid = ?", (schedule_id,))
    conn.commit()
    conn.close()
    
    return {"success": True}

@app.post("/api/schedule/{schedule_id}/complete")
async def complete_schedule(schedule_id: int, username: str, chat_content: str = "", next_action_plan: str = "", next_contact_date: str = "", contact_name: str = ""):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    # Get the task
    cursor.execute("SELECT rowid as id, * FROM schedule WHERE rowid = ?", (schedule_id,))
    task = cursor.fetchone()
    
    if not task:
        conn.close()
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Update status to Done
    cursor.execute("UPDATE schedule SET status = 'Done' WHERE rowid = ?", (schedule_id,))
    
    # Update contact if contact_name is provided
    if contact_name:
        # Find the contact by name
        cursor.execute("SELECT * FROM contacts WHERE name = ?", (contact_name,))
        contact = cursor.fetchone()
        if contact:
            # Update chat history
            current_history = contact['chat_history'] if contact['chat_history'] else ""
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            new_entry = f"[{timestamp}] {chat_content}"
            updated_history = current_history + "\n" + new_entry if current_history else new_entry
            
            # Update the contact
            cursor.execute(
                """UPDATE contacts 
                   SET chat_history = ?, 
                       next_action_plan = ?, 
                       last_contact = ?, 
                       next_contact = ? 
                   WHERE name = ?""",
                (updated_history, 
                 next_action_plan, 
                 datetime.now().date().isoformat(), 
                 next_contact_date, 
                 contact_name)
            )
    
    # Create a new schedule task for next contact if next_contact_date is provided
    if next_contact_date and next_action_plan:
        # Determine priority from the original task
        priority = task['priority'] if task['priority'] else '普通'
        # Create a new schedule entry
        cursor.execute(
            """INSERT INTO schedule (date, content, priority, status, repeat_type)
               VALUES (?, ?, ?, '待办', '')""",
            (next_contact_date,
             f"Follow up with {contact_name}: {next_action_plan}" if contact_name else next_action_plan,
             priority)
        )
    
    # Handle repeat tasks
    if task['repeat_type'] and task['repeat_type'] != 'none':
        next_date = None
        current_date = datetime.strptime(task['date'], '%Y-%m-%d').date()
        
        if task['repeat_type'] == 'daily':
            next_date = current_date + timedelta(days=1)
        elif task['repeat_type'] == 'weekly':
            next_date = current_date + timedelta(weeks=1)
        elif task['repeat_type'] == 'monthly':
            next_date = current_date + timedelta(days=30)
        elif task['repeat_type'] == 'yearly':
            next_date = current_date + timedelta(days=365)
        
        if next_date:
            # Fix: use 'content' instead of 'task'
            cursor.execute(
                """INSERT INTO schedule (date, content, priority, status, repeat_type)
                   VALUES (?, ?, ?, '待办', ?)""",
                (next_date.isoformat(),
                 task['content'],
                 task['priority'] if task['priority'] else '普通',
                 task['repeat_type'])
            )
    
    conn.commit()
    conn.close()
    
    return {"success": True}

class InteractionData(BaseModel):
    contact_name: Optional[str] = None
    chat_summary: Optional[str] = None
    next_action_plan: Optional[str] = None
    next_contact_date: Optional[str] = None
    create_follow_up: bool = True

@app.post("/api/schedule/{schedule_id}/complete_with_interaction")
async def complete_schedule_with_interaction(
    schedule_id: int, 
    username: str, 
    interaction: InteractionData
):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    # Get the task
    cursor.execute("SELECT rowid as id, * FROM schedule WHERE rowid = ?", (schedule_id,))
    task = cursor.fetchone()
    
    if not task:
        conn.close()
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Update status to Done
    cursor.execute("UPDATE schedule SET status = 'Done' WHERE rowid = ?", (schedule_id,))
    
    # If we have contact information, update the contact
    if interaction.contact_name and interaction.create_follow_up:
        # Find the contact
        cursor.execute("SELECT * FROM contacts WHERE name = ?", (interaction.contact_name,))
        contact = cursor.fetchone()
        
        if contact:
            # Update chat_history and next_action_plan
            current_chat_history = contact['chat_history'] or ""
            current_next_action_plan = contact['next_action_plan'] or ""
            
            # Append new information
            new_chat_history = f"{current_chat_history}\n{datetime.now().strftime('%Y-%m-%d')}: {interaction.chat_summary or ''}".strip()
            new_next_action_plan = interaction.next_action_plan or current_next_action_plan
            
            cursor.execute(
                "UPDATE contacts SET chat_history = ?, next_action_plan = ?, last_contact = ? WHERE id = ?",
                (new_chat_history, new_next_action_plan, datetime.now().date().isoformat(), contact['id'])
            )
            
            # Create a new task for next contact if date is provided
            if interaction.next_contact_date:
                cursor.execute(
                    "INSERT INTO schedule (date, content, priority, status, repeat_type) VALUES (?, ?, ?, 'Pending', 'none')",
                    (interaction.next_contact_date, f"Follow up with {interaction.contact_name}", "Medium",)
                )
    
    # Handle repeat tasks (original functionality)
    if task['repeat_type'] and task['repeat_type'] != 'none':
        next_date = None
        current_date = datetime.strptime(task['date'], '%Y-%m-%d').date()
        
        if task['repeat_type'] == 'daily':
            next_date = current_date + timedelta(days=1)
        elif task['repeat_type'] == 'weekly':
            next_date = current_date + timedelta(weeks=1)
        elif task['repeat_type'] == 'monthly':
            next_date = current_date + timedelta(days=30)
        elif task['repeat_type'] == 'yearly':
            next_date = current_date + timedelta(days=365)
        
        if next_date:
            cursor.execute(
                "INSERT INTO schedule (date, content, priority, status, repeat_type) VALUES (?, ?, ?, 'Pending', ?)",
                (next_date.isoformat(), task['content'], task['priority'], task['repeat_type'])
            )
    
    conn.commit()
    conn.close()
    
    return {"success": True}

# ==================== Chat API ====================
def get_chat_history_path(username: str) -> str:
    """获取用户聊天历史文件路径"""
    user_dir = os.path.join(USER_DATA_PATH, username)
    os.makedirs(user_dir, exist_ok=True)
    return os.path.join(user_dir, "chat_history.json")

def save_chat_message(username: str, role: str, content: str):
    """保存单条聊天消息到历史记录"""
    history_path = get_chat_history_path(username)
    
    messages = []
    if os.path.exists(history_path):
        try:
            with open(history_path, "r", encoding="utf-8") as f:
                messages = json.load(f)
        except:
            messages = []
    
    messages.append({"role": role, "content": content})
    
    with open(history_path, "w", encoding="utf-8") as f:
        json.dump(messages, f, ensure_ascii=False, indent=2)

@app.get("/api/chat/history")
async def get_chat_history(username: str):
    """获取用户的聊天历史记录"""
    history_path = get_chat_history_path(username)
    
    if os.path.exists(history_path):
        try:
            with open(history_path, "r", encoding="utf-8") as f:
                messages = json.load(f)
            return {"success": True, "messages": messages}
        except Exception as e:
            return {"success": True, "messages": []}
    
    return {"success": True, "messages": []}

@app.delete("/api/chat/history")
async def clear_chat_history(username: str):
    """清空用户的聊天历史记录"""
    history_path = get_chat_history_path(username)
    
    try:
        with open(history_path, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False)
        return {"success": True}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/api/chat")
async def chat(username: str, message: ChatMessage):
    db_path = get_user_db_path(username)
    
    try:
        # 保存用户消息
        save_chat_message(username, "user", message.message)
        
        chat_service = MultiAgentChatService(db_path)
        response = chat_service.process_message(message.message)
        
        # 保存 AI 回复
        save_chat_message(username, "assistant", response)
        
        return {"success": True, "response": response}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.get("/api/chat/stream")
async def chat_stream(username: str, message: str):
    """
    流式聊天端点 - 使用 Server-Sent Events (SSE)
    """
    db_path = get_user_db_path(username)
    history_path = get_chat_history_path(username)
    
    async def event_generator():
        accumulated_content = ""
        try:
            # 保存用户消息
            save_chat_message(username, "user", message)
            
            chat_service = MultiAgentChatService(db_path, history_path)
            
            # 流式处理消息
            for event in chat_service.process_message_stream(message):
                # 累积内容用于保存
                if event['type'] == 'content_chunk':
                    accumulated_content += event['data'].get('content', '')
                
                # SSE 格式: data: {json}\n\n
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
            
            # 保存完整的 AI 回复
            if accumulated_content:
                save_chat_message(username, "assistant", accumulated_content)
            
        except Exception as e:
            error_event = {
                'type': 'error',
                'data': {'error': str(e), 'icon': '❌'}
            }
            yield f"data: {json.dumps(error_event, ensure_ascii=False)}\n\n"
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

# ==================== Stats APIs (Admin) ====================
@app.get("/api/admin/stats")
async def get_admin_stats(username: str):
    conn = get_db()
    cursor = conn.cursor()
    
    # Check if admin
    cursor.execute("SELECT is_admin FROM users WHERE username = ?", (username,))
    user = cursor.fetchone()
    if not user or not user['is_admin']:
        conn.close()
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get stats
    cursor.execute("SELECT COUNT(*) as total FROM users")
    total_users = cursor.fetchone()['total']
    
    today = datetime.now().date().isoformat()
    cursor.execute("SELECT COUNT(*) as dau FROM users WHERE last_login LIKE ?", (f"{today}%",))
    dau = cursor.fetchone()['dau']
    
    month_start = datetime.now().replace(day=1).date().isoformat()
    cursor.execute("SELECT COUNT(*) as mau FROM users WHERE last_login >= ?", (month_start,))
    mau = cursor.fetchone()['mau']
    
    conn.close()
    
    return {
        "total_users": total_users,
        "dau": dau,
        "mau": mau
    }

@app.get("/api/admin/users")
async def get_admin_users(username: str):
    conn = get_db()
    cursor = conn.cursor()
    
    # Check if admin
    cursor.execute("SELECT is_admin FROM users WHERE username = ?", (username,))
    user = cursor.fetchone()
    if not user or not user['is_admin']:
        conn.close()
        raise HTTPException(status_code=403, detail="Admin access required")
    
    cursor.execute("SELECT id, username, is_admin, created_at, last_login FROM users")
    users = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return {"users": users}

# ==================== Export APIs ====================
@app.get("/api/export/contacts")
async def export_contacts(username: str):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM contacts")
    contacts = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return {"contacts": contacts}

@app.get("/api/export/schedule")
async def export_schedule(username: str):
    conn = get_user_db(username)
    cursor = conn.cursor()
    cursor.execute("SELECT rowid as id, * FROM schedule")
    schedules = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return {"schedules": schedules}

# ==================== Import APIs ====================
@app.post("/api/import/contacts")
async def import_contacts(username: str, contacts: List[Contact]):
    conn = get_user_db(username)
    cursor = conn.cursor()
    
    for contact in contacts:
        cursor.execute(
            "INSERT INTO contacts (name, relation, last_contact, next_contact, chat_history, notes, group_name) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (contact.name, contact.relation, contact.last_contact, contact.next_contact, contact.chat_history, contact.notes, contact.group_name)
        )
    
    conn.commit()
    conn.close()
    
    return {"success": True, "imported": len(contacts)}

# ==================== Health Check ====================
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "version": "2.0-react"}

# ==================== Serve React Frontend ====================
FRONTEND_DIR = os.path.join(CURRENT_DIR, "frontend/dist")

@app.get("/")
async def serve_root():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))

@app.get("/{path:path}")
async def serve_static(path: str):
    file_path = os.path.join(FRONTEND_DIR, path)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return FileResponse(file_path)
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8515)
