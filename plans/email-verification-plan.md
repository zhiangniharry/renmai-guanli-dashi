# 邮箱验证功能实现计划

## 目标
1. 新用户注册时需要填写邮箱并验证
2. 支持忘记密码功能
3. 兼容现有用户（无邮箱）

## 数据库改动

### users 表新增字段
```sql
ALTER TABLE users ADD COLUMN email TEXT;
ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN verification_token TEXT;
ALTER TABLE users ADD COLUMN verification_expires TEXT;
ALTER TABLE users ADD COLUMN reset_token TEXT;
ALTER TABLE users ADD COLUMN reset_expires TEXT;
```

### 对现有用户的影响
- 现有用户的 email 字段为 NULL，可以正常登录
- 可以在用户下次登录时提示补充邮箱
- 或者保持现状，只对新用户强制要求邮箱

## 实现步骤

### 后端 (main.py)

- [ ] 1. 数据库迁移：添加新字段到 users 表
- [ ] 2. 添加邮件发送工具函数（使用 Resend）
- [ ] 3. 修改注册 API：
  - 接收 email 参数
  - 生成验证 token
  - 发送验证邮件
  - 用户状态设为未验证
- [ ] 4. 新增验证邮箱 API：`/api/auth/verify-email?token=xxx`
- [ ] 5. 新增忘记密码 API：`/api/auth/forgot-password`
- [ ] 6. 新增重置密码 API：`/api/auth/reset-password`
- [ ] 7. 修改登录 API：检查邮箱是否已验证

### 前端 (App.tsx)

- [ ] 8. 修改注册表单：添加邮箱输入框
- [ ] 9. 添加"验证邮件已发送"提示页面
- [ ] 10. 添加邮箱验证成功页面
- [ ] 11. 添加忘记密码页面
- [ ] 12. 添加重置密码页面

## 注册流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant B as 后端
    participant R as Resend邮件服务
    participant E as 用户邮箱

    U->>F: 填写用户名、邮箱、密码
    F->>B: POST /api/auth/register
    B->>B: 创建用户 email_verified=0
    B->>B: 生成验证token
    B->>R: 发送验证邮件
    R->>E: 验证邮件
    B->>F: 返回成功，提示查收邮件
    F->>U: 显示"请查收验证邮件"
    U->>E: 打开邮件，点击验证链接
    E->>B: GET /api/auth/verify-email?token=xxx
    B->>B: 验证token，设置email_verified=1
    B->>U: 重定向到登录页，显示验证成功
```

## 忘记密码流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant B as 后端
    participant R as Resend
    participant E as 邮箱

    U->>F: 点击忘记密码
    F->>U: 显示输入邮箱表单
    U->>F: 输入邮箱
    F->>B: POST /api/auth/forgot-password
    B->>B: 生成重置token，有效期1小时
    B->>R: 发送重置邮件
    R->>E: 重置密码邮件
    B->>F: 返回成功
    F->>U: 显示"重置邮件已发送"
    U->>E: 打开邮件，点击重置链接
    E->>F: 打开重置密码页面
    U->>F: 输入新密码
    F->>B: POST /api/auth/reset-password
    B->>B: 验证token，更新密码
    B->>F: 返回成功
    F->>U: 重定向到登录页
```

## 关键代码示例

### 邮件发送函数
```python
import resend
resend.api_key = "re_LN19Hn13_K27EHzJ1xtMXfrmrT8JQftaT"

def send_verification_email(to_email: str, token: str):
    verify_url = f"https://你的域名/verify?token={token}"
    resend.Emails.send({
        "from": "noreply@relationshipmaster.top",
        "to": to_email,
        "subject": "验证您的邮箱 - 人脉管理大师",
        "html": f"""
        <h2>欢迎注册人脉管理大师！</h2>
        <p>请点击下面的链接验证您的邮箱：</p>
        <a href="{verify_url}">验证邮箱</a>
        <p>链接24小时内有效。</p>
        """
    })
```

## 现有用户处理策略

**推荐方案：渐进式迁移**
1. 现有用户可以继续使用用户名密码登录
2. 登录后在设置页面提示"绑定邮箱以启用密码找回功能"
3. 新用户必须验证邮箱才能登录

## 安全考虑

1. 验证 token 使用 `secrets.token_urlsafe(32)` 生成
2. token 有效期：验证邮箱 24 小时，重置密码 1 小时
3. 重置密码 token 使用后立即失效
4. 限制发送频率，防止滥用
