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
    
    # 迁移数据库，添加邮箱相关字段
    migrate_users_table()

def migrate_users_table():
    """添加邮箱验证相关字段到 users 表"""
    conn = get_db()
    cursor = conn.cursor()
    
    # 检查字段是否存在，不存在则添加
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN email TEXT")
    except sqlite3.OperationalError:
        pass  # 字段已存在
    
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass
    
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN verification_token TEXT")
    except sqlite3.OperationalError:
        pass
    
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN verification_expires TEXT")
    except sqlite3.OperationalError:
        pass
    
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN reset_token TEXT")
    except sqlite3.OperationalError:
        pass
    
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN reset_expires TEXT")
    except sqlite3.OperationalError:
        pass
    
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

class UserRegisterWithEmail(BaseModel):
    username: str
    password: str
    email: str

class VerifyEmail(BaseModel):
    token: str

class ForgotPassword(BaseModel):
    email: str

class ResetPassword(BaseModel):
    token: str
    new_password: str

class UpdateEmail(BaseModel):
    email: str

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

# ==================== Email Helpers ====================
import resend
resend.api_key = "re_LN19Hn13_K27EHzJ1xtMXfrmrT8JQftaT"

def send_verification_email(to_email: str, token: str):
    """发送邮箱验证邮件"""
    verify_url = f"http://49.235.104.253:8515/api/auth/verify-email?token={token}"
    try:
        resend.Emails.send({
            "from": "noreply@relationshipmaster.top",
            "to": to_email,
            "subject": "验证您的邮箱 - 人脉管理大师",
            "html": f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #6366f1; margin: 0;">人脉管理大师</h1>
                    <p style="color: #6b7280; margin-top: 5px;">AI-Powered Relationship Management</p>
                </div>
                
                <h2 style="color: #374151;">欢迎注册人脉管理大师！</h2>
                <p style="color: #4b5563; line-height: 1.6;">
                    请点击下面的按钮验证您的邮箱地址，以完成注册流程。
                </p>
                
                <div style="text-align: center; margin: 40px 0;">
                    <a href="{verify_url}" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                        验证邮箱地址
                    </a>
                </div>
                
                <p style="color: #6b7280; font-size: 14px; line-height: 1.5;">
                    如果按钮无法点击，您也可以复制以下链接到浏览器地址栏：<br>
                    <a href="{verify_url}" style="color: #6366f1; word-break: break-all;">{verify_url}</a>
                </p>
                
                <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 12px;">
                    <p>此链接将在24小时后失效。</p>
                    <p>如果您没有注册人脉管理大师，请忽略此邮件。</p>
                </div>
            </div>
            """
        })
        return True
    except Exception as e:
        print(f"发送验证邮件失败: {e}")
        return False

def send_reset_password_email(to_email: str, token: str):
    """发送重置密码邮件"""
    reset_url = f"http://49.235.104.253:8515/reset-password?token={token}"
    try:
        resend.Emails.send({
            "from": "noreply@relationshipmaster.top",
            "to": to_email,
            "subject": "重置密码 - 人脉管理大师",
            "html": f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #6366f1; margin: 0;">人脉管理大师</h1>
                    <p style="color: #6b7280; margin-top: 5px;">AI-Powered Relationship Management</p>
                </div>
                
                <h2 style="color: #374151;">重置您的密码</h2>
                <p style="color: #4b5563; line-height: 1.6;">
                    我们收到了您重置密码的请求。请点击下面的按钮设置新密码。
                </p>
                
                <div style="text-align: center; margin: 40px 0;">
                    <a href="{reset_url}" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                        重置密码
                    </a>
                </div>
                
                <p style="color: #6b7280; font-size: 14px; line-height: 1.5;">
                    如果按钮无法点击，您也可以复制以下链接到浏览器地址栏：<br>
                    <a href="{reset_url}" style="color: #6366f1; word-break: break-all;">{reset_url}</a>
                </p>
                
                <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 12px;">
                    <p>此链接将在1小时后失效。</p>
                    <p>如果您没有请求重置密码，请忽略此邮件。</p>
                </div>
            </div>
            """
        })
        return True
    except Exception as e:
        print(f"发送重置密码邮件失败: {e}")
        return False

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
    
    # 支持用户名或邮箱登录
    cursor.execute(
        "SELECT * FROM users WHERE (username = ? OR email = ?) AND password_hash = ?",
        (user.username, user.username, password_hash)
    )
    result = cursor.fetchone()
    
    if result:
        username = result['username']
        has_email = 'email' in result.keys() and result['email']
        email_verified = bool(result['email_verified']) if 'email_verified' in result.keys() else False
        
        # 新用户（有邮箱但未验证）不允许登录
        if has_email and not email_verified:
            conn.close()
            raise HTTPException(
                status_code=403,
                detail="请先验证您的邮箱后再登录。验证邮件已发送到您的邮箱，请查收。"
            )
        
        # Update last login
        cursor.execute(
            "UPDATE users SET last_login = ? WHERE username = ?",
            (datetime.now().isoformat(), username)
        )
        conn.commit()
        conn.close()
        
        # Initialize user database
        init_user_db(username)
        
        token = secrets.token_hex(32)
        return {
            "success": True,
            "token": token,
            "username": username,
            "is_admin": result['is_admin'],
            "email": result['email'] if has_email else None,
            "email_verified": email_verified,
            "needs_email_binding": not has_email  # 老用户没有邮箱，需要绑定
        }
    
    conn.close()
    raise HTTPException(status_code=401, detail="用户名/邮箱或密码错误")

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

@app.post("/api/auth/register-with-email")
async def register_with_email(user: UserRegisterWithEmail):
    """新用户注册（需要邮箱验证）"""
    conn = get_db()
    cursor = conn.cursor()
    
    # 检查用户名是否已存在
    cursor.execute("SELECT * FROM users WHERE username = ?", (user.username,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # 检查邮箱是否已被使用
    cursor.execute("SELECT * FROM users WHERE email = ?", (user.email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # 创建用户（邮箱未验证状态）
    password_hash = hash_password(user.password)
    verification_token = secrets.token_urlsafe(32)
    verification_expires = (datetime.now() + timedelta(hours=24)).isoformat()
    
    cursor.execute(
        """INSERT INTO users (username, password_hash, email, email_verified, verification_token, verification_expires)
           VALUES (?, ?, ?, 0, ?, ?)""",
        (user.username, password_hash, user.email, verification_token, verification_expires)
    )
    conn.commit()
    conn.close()
    
    # 发送验证邮件
    send_verification_email(user.email, verification_token)
    
    # 初始化用户数据库
    init_user_db(user.username)
    
    return {
        "success": True,
        "message": "Registration successful. Please check your email to verify your account.",
        "email": user.email
    }

@app.get("/api/auth/verify-email")
async def verify_email(token: str):
    """验证邮箱"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute(
        "SELECT * FROM users WHERE verification_token = ? AND verification_expires > ?",
        (token, datetime.now().isoformat())
    )
    result = cursor.fetchone()
    
    if not result:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    
    # 更新用户状态为已验证
    cursor.execute(
        "UPDATE users SET email_verified = 1, verification_token = NULL, verification_expires = NULL WHERE id = ?",
        (result['id'],)
    )
    conn.commit()
    conn.close()
    
    # 返回HTML页面，显示验证成功
    html_content = """
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>邮箱验证成功 - 人脉管理大师</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0;
                padding: 20px;
            }
            .container {
                background: white;
                border-radius: 20px;
                padding: 40px;
                text-align: center;
                box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                max-width: 500px;
                width: 100%;
            }
            .success-icon {
                font-size: 80px;
                margin-bottom: 20px;
            }
            h1 {
                color: #10b981;
                margin-bottom: 10px;
            }
            p {
                color: #6b7280;
                line-height: 1.6;
                margin-bottom: 30px;
            }
            .button {
                display: inline-block;
                background: linear-gradient(135deg, #6366f1, #8b5cf6);
                color: white;
                padding: 14px 32px;
                text-decoration: none;
                border-radius: 10px;
                font-weight: bold;
                font-size: 16px;
                transition: transform 0.2s, box-shadow 0.2s;
            }
            .button:hover {
                transform: translateY(-2px);
                box-shadow: 0 10px 25px rgba(99, 102, 241, 0.4);
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="success-icon">✅</div>
            <h1>邮箱验证成功！</h1>
            <p>您的邮箱地址已成功验证。现在您可以登录并使用人脉管理大师的所有功能了。</p>
            <a href="/" class="button">前往登录</a>
        </div>
    </body>
    </html>
    """
    
    return HTMLResponse(content=html_content)

@app.post("/api/auth/forgot-password")
async def forgot_password(data: ForgotPassword):
    """忘记密码 - 发送重置邮件"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM users WHERE email = ?", (data.email,))
    result = cursor.fetchone()
    
    if not result:
        conn.close()
        raise HTTPException(status_code=404, detail="Email not found")
    
    # 生成重置token
    reset_token = secrets.token_urlsafe(32)
    reset_expires = (datetime.now() + timedelta(hours=1)).isoformat()
    
    cursor.execute(
        "UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?",
        (reset_token, reset_expires, result['id'])
    )
    conn.commit()
    conn.close()
    
    # 发送重置邮件
    send_reset_password_email(data.email, reset_token)
    
    return {
        "success": True,
        "message": "Password reset email sent. Please check your inbox."
    }

@app.get("/reset-password")
async def show_reset_password_page(token: str):
    """显示重置密码页面"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute(
        "SELECT * FROM users WHERE reset_token = ? AND reset_expires > ?",
        (token, datetime.now().isoformat())
    )
    result = cursor.fetchone()
    conn.close()
    
    if not result:
        # 返回错误页面
        html_content = """
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>重置链接无效 - 人脉管理大师</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0;
                    padding: 20px;
                }
                .container {
                    background: white;
                    border-radius: 20px;
                    padding: 40px;
                    text-align: center;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                    max-width: 500px;
                    width: 100%;
                }
                .error-icon {
                    font-size: 80px;
                    margin-bottom: 20px;
                    color: #ef4444;
                }
                h1 {
                    color: #ef4444;
                    margin-bottom: 10px;
                }
                p {
                    color: #6b7280;
                    line-height: 1.6;
                    margin-bottom: 30px;
                }
                .button {
                    display: inline-block;
                    background: linear-gradient(135deg, #6366f1, #8b5cf6);
                    color: white;
                    padding: 14px 32px;
                    text-decoration: none;
                    border-radius: 10px;
                    font-weight: bold;
                    font-size: 16px;
                    transition: transform 0.2s, box-shadow 0.2s;
                }
                .button:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 25px rgba(99, 102, 241, 0.4);
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="error-icon">❌</div>
                <h1>重置链接无效或已过期</h1>
                <p>此重置密码链接已失效。请重新请求密码重置邮件。</p>
                <a href="/" class="button">返回登录</a>
            </div>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
    
    # 返回重置密码表单页面
    html_content = f"""
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>重置密码 - 人脉管理大师</title>
        <style>
            body {{
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0;
                padding: 20px;
            }}
            .container {{
                background: white;
                border-radius: 20px;
                padding: 40px;
                text-align: center;
                box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                max-width: 500px;
                width: 100%;
            }}
            .logo {{
                font-size: 48px;
                margin-bottom: 20px;
            }}
            h1 {{
                color: #374151;
                margin-bottom: 10px;
            }}
            p {{
                color: #6b7280;
                line-height: 1.6;
                margin-bottom: 30px;
            }}
            .form-group {{
                margin-bottom: 20px;
                text-align: left;
            }}
            label {{
                display: block;
                margin-bottom: 8px;
                color: #374151;
                font-weight: 500;
            }}
            input {{
                width: 100%;
                padding: 12px 16px;
                border: 2px solid #e5e7eb;
                border-radius: 10px;
                font-size: 16px;
                transition: border-color 0.2s;
                box-sizing: border-box;
            }}
            input:focus {{
                outline: none;
                border-color: #6366f1;
            }}
            .button {{
                display: inline-block;
                background: linear-gradient(135deg, #6366f1, #8b5cf6);
                color: white;
                padding: 14px 32px;
                text-decoration: none;
                border-radius: 10px;
                font-weight: bold;
                font-size: 16px;
                border: none;
                cursor: pointer;
                transition: transform 0.2s, box-shadow 0.2s;
                width: 100%;
                margin-top: 10px;
            }}
            .button:hover {{
                transform: translateY(-2px);
                box-shadow: 0 10px 25px rgba(99, 102, 241, 0.4);
            }}
            .button:disabled {{
                opacity: 0.6;
                cursor: not-allowed;
            }}
            .message {{
                padding: 15px;
                border-radius: 10px;
                margin-bottom: 20px;
                display: none;
            }}
            .success {{
                background-color: #d1fae5;
                color: #065f46;
                border: 1px solid #a7f3d0;
            }}
            .error {{
                background-color: #fee2e2;
                color: #991b1b;
                border: 1px solid #fecaca;
            }}
            .back-link {{
                display: block;
                margin-top: 20px;
                color: #6366f1;
                text-decoration: none;
            }}
            .back-link:hover {{
                text-decoration: underline;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="logo">🔐</div>
            <h1>重置密码</h1>
            <p id="status-message">请为账户 <strong>{result['username']}</strong> 设置新密码</p>
            
            <div id="success-message" class="message success" style="display: none;">
                密码重置成功！您现在可以使用新密码登录。
            </div>
            
            <div id="error-message" class="message error" style="display: none;">
                重置链接无效或已过期。请重新请求密码重置。
            </div>
            
            <form id="reset-form">
                <div class="form-group">
                    <label for="new-password">新密码</label>
                    <input type="password" id="new-password" required minlength="6" placeholder="请输入新密码">
                </div>
                
                <div class="form-group">
                    <label for="confirm-password">确认密码</label>
                    <input type="password" id="confirm-password" required minlength="6" placeholder="请再次输入新密码">
                </div>
                
                <button type="submit" class="button" id="submit-btn">重置密码</button>
            </form>
            
            <a href="/" class="back-link" id="back-link" style="display: none;">返回登录</a>
        </div>

        <script>
            const token = "{token}";
            
            document.getElementById('reset-form').addEventListener('submit', async function(e) {{
                e.preventDefault();
                
                const newPassword = document.getElementById('new-password').value;
                const confirmPassword = document.getElementById('confirm-password').value;
                
                // 验证密码
                if (newPassword !== confirmPassword) {{
                    alert('两次输入的密码不一致，请重新输入。');
                    return;
                }}
                
                if (newPassword.length < 6) {{
                    alert('密码长度至少为6个字符。');
                    return;
                }}
                
                // 禁用提交按钮
                const submitBtn = document.getElementById('submit-btn');
                submitBtn.disabled = true;
                submitBtn.textContent = '正在重置...';
                
                try {{
                    const response = await fetch('/api/auth/reset-password', {{
                        method: 'POST',
                        headers: {{
                            'Content-Type': 'application/json'
                        }},
                        body: JSON.stringify({{
                            token: token,
                            new_password: newPassword
                        }})
                    }});
                    
                    const result = await response.json();
                    
                    if (result.success) {{
                        // 显示成功消息
                        document.getElementById('success-message').style.display = 'block';
                        document.getElementById('error-message').style.display = 'none';
                        document.getElementById('reset-form').style.display = 'none';
                        document.getElementById('status-message').style.display = 'none';
                        document.getElementById('back-link').style.display = 'block';
                    }} else {{
                        // 显示错误消息
                        document.getElementById('error-message').style.display = 'block';
                        document.getElementById('error-message').textContent = result.detail || '密码重置失败，请重试。';
                        submitBtn.disabled = false;
                        submitBtn.textContent = '重置密码';
                    }}
                }} catch (error) {{
                    console.error('重置密码失败:', error);
                    document.getElementById('error-message').style.display = 'block';
                    document.getElementById('error-message').textContent = '网络错误，请检查连接后重试。';
                    submitBtn.disabled = false;
                    submitBtn.textContent = '重置密码';
                }}
            }});
        </script>
    </body>
    </html>
    """
    return HTMLResponse(content=html_content)

@app.post("/api/auth/reset-password")
async def reset_password(data: ResetPassword):
    """重置密码"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute(
        "SELECT * FROM users WHERE reset_token = ? AND reset_expires > ?",
        (data.token, datetime.now().isoformat())
    )
    result = cursor.fetchone()
    
    if not result:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # 更新密码
    new_password_hash = hash_password(data.new_password)
    cursor.execute(
        "UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?",
        (new_password_hash, result['id'])
    )
    conn.commit()
    conn.close()
    
    return {
        "success": True,
        "message": "Password reset successful. You can now login with your new password."
    }

@app.post("/api/auth/update-email")
async def update_email(username: str, data: UpdateEmail):
    """现有用户绑定邮箱"""
    conn = get_db()
    cursor = conn.cursor()
    
    # 检查邮箱是否已被使用
    cursor.execute("SELECT * FROM users WHERE email = ? AND username != ?", (data.email, username))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # 生成验证token
    verification_token = secrets.token_urlsafe(32)
    verification_expires = (datetime.now() + timedelta(hours=24)).isoformat()
    
    cursor.execute(
        """UPDATE users SET email = ?, email_verified = 0, verification_token = ?, verification_expires = ?
           WHERE username = ?""",
        (data.email, verification_token, verification_expires, username)
    )
    conn.commit()
    conn.close()
    
    # 发送验证邮件
    send_verification_email(data.email, verification_token)
    
    return {
        "success": True,
        "message": "Email updated. Please check your email to verify your new email address."
    }

@app.post("/api/auth/resend-verification")
async def resend_verification(data: ForgotPassword):
    """重新发送验证邮件"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM users WHERE email = ?", (data.email,))
    result = cursor.fetchone()
    
    if not result:
        conn.close()
        raise HTTPException(status_code=404, detail="邮箱未注册")
    
    if result['email_verified']:
        conn.close()
        return {"success": True, "message": "邮箱已验证，无需重新发送"}
    
    # 生成新的验证token
    verification_token = secrets.token_urlsafe(32)
    verification_expires = (datetime.now() + timedelta(hours=24)).isoformat()
    
    cursor.execute(
        "UPDATE users SET verification_token = ?, verification_expires = ? WHERE id = ?",
        (verification_token, verification_expires, result['id'])
    )
    conn.commit()
    conn.close()
    
    # 发送验证邮件
    send_verification_email(data.email, verification_token)
    
    return {"success": True, "message": "验证邮件已重新发送，请查收"}

@app.get("/api/auth/check-email-status")
async def check_email_status(username: str):
    """检查用户邮箱状态"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT email, email_verified FROM users WHERE username = ?", (username,))
    result = cursor.fetchone()
    conn.close()
    
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "has_email": bool(result['email']),
        "email_verified": bool(result.get('email_verified', 0)),
        "email": result['email']
    }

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
