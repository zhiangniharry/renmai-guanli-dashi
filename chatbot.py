"""
AI 关系管家 - 多Agent聊天服务
使用 MiniMax API (MiniMax-M2.7 模型)
"""

import json
import os
import re
import sqlite3
import concurrent.futures
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

import pandas as pd

# MiniMax OpenAI-compatible API
from openai import OpenAI

# ==========================================
# AI 配置 - MiniMax
# ==========================================
MINIMAX_API_KEY = os.environ.get("MINIMAX_API_KEY", "")
MINIMAX_BASE_URL = "https://api.minimaxi.com/v1"
MINIMAX_MODEL = "MiniMax-M2.7"


def get_today_date():
    return datetime.now().strftime("%Y-%m-%d")


class MultiAgentChatService:
    def __init__(self, db_path: str = "", history_path: str = ""):
        self.db_path = db_path
        self.history_path = history_path
        self.client = OpenAI(
            api_key=MINIMAX_API_KEY,
            base_url=MINIMAX_BASE_URL,
        )
        self.model = MINIMAX_MODEL
        self.temperature = 0.3

    def _get_connection(self):
        if not self.db_path:
            return None
        db_dir = os.path.dirname(self.db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
        try:
            return sqlite3.connect(self.db_path)
        except Exception as e:
            print(f"Database connection error: {e}")
            return None

    def _get_chat_history(self, limit: int = 5) -> List[Dict[str, str]]:
        if not self.history_path or not os.path.exists(self.history_path):
            return []
        try:
            with open(self.history_path, 'r', encoding='utf-8') as f:
                history = json.load(f)
            return history[-limit * 2:] if len(history) > limit * 2 else history
        except:
            return []

    def _get_schema_and_samples(self) -> str:
        conn = self._get_connection()
        if not conn:
            return "数据库连接失败"

        result = []
        for table in ['contacts', 'schedule']:
            try:
                cursor = conn.cursor()
                cursor.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{table}'")
                if not cursor.fetchone():
                    result.append(f"### 表: {table} - 不存在")
                    continue
                schema = pd.read_sql(f'PRAGMA table_info({table});', conn)
                samples = pd.read_sql(f'SELECT * FROM {table} LIMIT 5;', conn)
                result.append(f"### 表: {table}")
                result.append(f"**结构**: {schema[['name', 'type']].to_string(index=False)}")
                result.append(f"**示例数据 (前5条)**:\n{samples.to_string()}")
                result.append("")
            except Exception as e:
                result.append(f"### 表: {table} - 读取失败: {e}")
        conn.close()
        return "\n".join(result)

    def _build_contact_context(self) -> str:
        conn = self._get_connection()
        if not conn:
            return "无联系人数据"
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT name, relation, notes FROM contacts ORDER BY name")
            contacts = cursor.fetchall()
            if not contacts:
                return "联系人列表为空"
            context = "用户的联系人列表:\n"
            for contact in contacts:
                name = contact[0]
                relation = contact[1] if len(contact) > 1 else ''
                notes = contact[2] if len(contact) > 2 else ''
                context += f"- {name}"
                if relation:
                    context += f" ({relation})"
                if notes and len(notes) > 0:
                    context += f" - 备注: {notes[:50]}"
                context += "\n"
            return context
        except Exception as e:
            return f"读取联系人失败: {e}"
        finally:
            conn.close()

    def _execute_sql(self, sql: str, query_type: str, table_name: str) -> Dict[str, Any]:
        conn = self._get_connection()
        if not conn:
            return {'success': False, 'error': '数据库连接失败', 'data': None}
        try:
            cursor = conn.cursor()
            if query_type == 'read':
                cursor.execute(sql)
                columns = [desc[0] for desc in cursor.description] if cursor.description else []
                rows = cursor.fetchall()
                result_data = [dict(zip(columns, row)) for row in rows]
            else:
                cursor.execute(sql)
                conn.commit()
                result_data = {'affected_rows': cursor.rowcount}
            try:
                cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='operation_logs'")
                if cursor.fetchone():
                    log_sql = f"INSERT INTO operation_logs (timestamp, operation_type, table_name, details, status) VALUES (DATETIME('now'), '{query_type}', '{table_name}', '{sql[:500]}', 'success')"
                    cursor.execute(log_sql)
                    conn.commit()
            except:
                pass
            conn.close()
            return {'success': True, 'data': result_data, 'error': None}
        except Exception as e:
            conn.close()
            return {'success': False, 'error': str(e), 'data': None}

    def _unified_agent(self, user_input: str) -> Dict[str, Any]:
        """智能意图Agent"""
        chat_history = self._get_chat_history(5)
        schema_and_samples = self._get_schema_and_samples()
        contact_context = self._build_contact_context()

        today = datetime.now()
        tomorrow = (today + timedelta(days=1)).strftime('%Y-%m-%d')
        day_after_tomorrow = (today + timedelta(days=2)).strftime('%Y-%m-%d')

        system_prompt = f'''你是一个智能人际关系助手，具备深度语义理解和智能匹配能力。

当前日期: {get_today_date()}
明天: {tomorrow}
后天: {day_after_tomorrow}

{contact_context}

数据库结构:
{schema_and_samples}

---
**智能能力:**

1. **名称匹配智能** - 理解称呼变体、模糊匹配
2. **歧义处理** - 同名联系人必须询问用户确认
3. **联动操作** - 自动识别 schedule + contacts 联动操作

---
**输出格式 (JSON):**
{{
    "intent": "schedule_contact | query_contacts | update_contact | chat",
    "analysis": "简要分析",
    "mentioned_entities": [
        {{
            "text": "用户说的原文",
            "type": "person | date | action",
            "matched_contact": "数据库中的准确名称 or null",
            "confidence": 0.0-1.0,
            "alternatives": ["其他可能的匹配"]
        }}
    ],
    "ambiguous": true/false,
    "disambiguation_question": "如果ambiguous=true，问用户的问题",
    "operations": [
        {{
            "table": "contacts | schedule",
            "query_type": "read | write",
            "sql": "完整的SQL语句",
            "summary": "操作说明"
        }}
    ]
}}

**关键规则:**
- 日期格式: YYYY-MM-DD
- 明天 = {tomorrow}
- 后天 = {day_after_tomorrow}
- 如果联系人不存在，只生成 schedule 操作
'''
        messages = [{"role": "system", "content": system_prompt}]
        messages.extend(chat_history)
        messages.append({"role": "user", "content": user_input})

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.1,
                response_format={"type": "json_object"}
            )
            raw = response.choices[0].message.content or ""
            stripped = re.sub(r'<think>.*?</think>', '', raw, flags=re.DOTALL).strip()
            # Try direct parse first
            try:
                result = json.loads(stripped)
            except (json.JSONDecodeError, ValueError):
                # Fallback: extract first JSON object
                match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', stripped, re.DOTALL)
                if match:
                    result = json.loads(match.group())
                else:
                    # 模型未返回JSON，回退为对话模式
                    return {
                        'intent': 'chat',
                        'analysis': stripped[:200] if stripped else '无法解析意图',
                        'mentioned_entities': [],
                        'ambiguous': False,
                        'disambiguation_question': None,
                        'operations': []
                    }
            return result
        except Exception as e:
            return {'error': f"智能Agent出错: {e}"}

    def _handle_disambiguation(self, intent_result: Dict, user_input: str) -> Optional[Dict]:
        if not intent_result.get('ambiguous'):
            return None
        question = intent_result.get('disambiguation_question', '请确认您指的是哪一位？')
        alternatives = []
        for entity in intent_result.get('mentioned_entities', []):
            if entity.get('alternatives'):
                alternatives.extend(entity['alternatives'])
        clarification = f"{question}\n\n"
        for i, alt in enumerate(alternatives, 1):
            clarification += f"{i}. {alt}\n"
        return {
            "needs_clarification": True,
            "message": clarification,
            "alternatives": alternatives,
            "pending_operations": intent_result.get('operations', [])
        }

    def _execute_operations_parallel(self, operations: List[Dict]) -> List[Dict]:
        if len(operations) <= 1:
            results = []
            for op in operations:
                exec_result = self._execute_sql(op['sql'], op['query_type'], op['table'])
                results.append({
                    'summary': op['summary'],
                    'table': op['table'],
                    'query_type': op['query_type'],
                    'result': exec_result
                })
            return results
        results = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
            future_to_op = {
                executor.submit(self._execute_sql, op['sql'], op['query_type'], op['table']): op
                for op in operations
            }
            for future in concurrent.futures.as_completed(future_to_op):
                op = future_to_op[future]
                try:
                    exec_result = future.result()
                    results.append({
                        'summary': op['summary'],
                        'table': op['table'],
                        'query_type': op['query_type'],
                        'result': exec_result
                    })
                except Exception as e:
                    results.append({
                        'summary': op['summary'],
                        'table': op['table'],
                        'query_type': op['query_type'],
                        'result': {'success': False, 'error': str(e), 'data': None}
                    })
        return results

    def _conversation_agent(self, user_input: str, execution_log: str) -> str:
        system_prompt = '''你是一位资深的人际关系管理大师，擅长帮助用户维护和发展人脉关系。
你的职责是总结系统刚才为用户完成的所有操作和查询结果，用温暖、专业的语气与用户对话。'''
        user_content = f'''用户的原始请求是: "{user_input}"
系统已经执行了以下操作：{execution_log}
请根据以上信息，生成一个友好、清晰、专业的回复给用户。'''
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content}
        ]
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=self.temperature,
                max_tokens=1500
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"抱歉，总结回复时出错了: {e}"

    def _template_response(self, results: List[Dict]) -> str:
        responses = []
        for r in results:
            if not r['result']['success']:
                responses.append(f"❌ {r['summary']} - 失败: {r['result']['error']}")
                continue
            if r['query_type'] == 'read':
                data = r['result']['data']
                if not data:
                    responses.append(f"📭 {r['summary']} - 没有找到符合条件的记录")
                elif len(data) <= 10:
                    df = pd.DataFrame(data)
                    responses.append(f"✅ {r['summary']}\n\n找到 {len(data)} 条记录：\n\n{df.to_markdown(index=False)}")
                else:
                    df = pd.DataFrame(data[:10])
                    responses.append(f"✅ {r['summary']}\n\n找到 {len(data)} 条记录，显示前10条：\n\n{df.to_markdown(index=False)}")
            else:
                responses.append(f"✅ {r['summary']} - 操作成功")
        return "\n\n---\n\n".join(responses)

    def _is_simple_result(self, results: List[Dict]) -> bool:
        if all(r['query_type'] == 'write' for r in results):
            return True
        read_results = [r for r in results if r['query_type'] == 'read']
        if len(read_results) == 1:
            data = read_results[0]['result'].get('data', [])
            if isinstance(data, list) and len(data) <= 5:
                return True
        return False

    def _conversation_agent_stream(self, user_input: str, execution_log: str):
        """对话Agent - 流式生成回复"""
        system_prompt = '''你是一位资深的人际关系管理大师，擅长帮助用户维护和发展人脉关系。
你的职责是总结系统刚才为用户完成的所有操作和查询结果，用温暖、专业的语气与用户对话。'''
        user_content = f'''用户的原始请求是: "{user_input}"
系统已经执行了以下操作：{execution_log}
请根据以上信息，生成一个友好、清晰、专业的回复给用户。'''
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content}
        ]
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=self.temperature,
                max_tokens=1500,
                stream=True
            )
            buffer = ""
            in_thinking = False
            for chunk in response:
                if chunk.choices[0].delta.content:
                    buffer += chunk.choices[0].delta.content
                    # Remove complete thinking blocks from buffer
                    buffer = re.sub(r'<think>.*?</think>', '', buffer, flags=re.DOTALL)
                    # If buffer has content, yield up to the last complete thought
                    if buffer:
                        # Yield everything except trailing incomplete thinking start
                        parts = buffer.split('<think>')
                        if len(parts) > 1:
                            # Buffer ends with incomplete thinking block
                            yield parts[0]
                            buffer = '<think>' + parts[-1]
                        else:
                            yield buffer
                            buffer = ""
        except Exception as e:
            yield f"抱歉，生成回复时出错了: {e}"

    def process_message_stream(self, user_input: str):
        """流式处理主入口"""
        yield {'type': 'start', 'data': {'message': '开始处理您的请求...', 'icon': '🚀', 'progress': 0}}
        yield {'type': 'analyzing', 'data': {'message': '智能分析中...', 'icon': '🎯', 'progress': 10}}

        unified_result = self._unified_agent(user_input)

        if 'error' in unified_result:
            yield {'type': 'error', 'data': {'error': unified_result['error'], 'icon': '❌'}}
            return

        disambiguation = self._handle_disambiguation(unified_result, user_input)

        if disambiguation:
            yield {'type': 'generating', 'data': {'message': '需要确认...', 'icon': '❓', 'progress': 50}}
            clarification_text = disambiguation['message']
            for i in range(0, len(clarification_text), 10):
                yield {'type': 'content_chunk', 'data': {'content': clarification_text[i:i+10]}}
            yield {'type': 'complete', 'data': {'message': '等待确认', 'icon': '⏸️', 'progress': 100}}
            return

        yield {'type': 'analyzed', 'data': {'message': '分析完成', 'icon': '✅', 'progress': 30}}

        operations = unified_result.get('operations', [])

        if not operations:
            yield {'type': 'generating', 'data': {'message': '正在生成回复...', 'icon': '💬', 'progress': 50}}
            for chunk in self._conversation_agent_stream(user_input, "用户的问题不需要查询数据库，请直接友好地回复。"):
                yield {'type': 'content_chunk', 'data': {'content': chunk}}
            yield {'type': 'complete', 'data': {'message': '完成', 'icon': '✅', 'progress': 100}}
            return

        total_tasks = len(operations)
        yield {'type': 'executing', 'data': {'message': f'正在执行 {total_tasks} 个任务...', 'icon': '⚙️', 'progress': 40, 'totalTasks': total_tasks}}

        results = []
        for idx, op in enumerate(operations):
            yield {'type': 'task_progress', 'data': {
                'taskName': op['summary'], 'taskIndex': idx + 1, 'totalTasks': total_tasks,
                'icon': '🔄', 'progress': 40 + int((idx / total_tasks) * 30)
            }}
            exec_result = self._execute_sql(op['sql'], op['query_type'], op['table'])
            results.append({
                'summary': op['summary'], 'table': op['table'],
                'query_type': op['query_type'], 'result': exec_result
            })
            yield {'type': 'task_complete', 'data': {
                'taskName': op['summary'], 'taskIndex': idx + 1,
                'success': exec_result['success'], 'icon': '✅' if exec_result['success'] else '❌'
            }}

        yield {'type': 'generating', 'data': {'message': '正在生成回复...', 'icon': '💬', 'progress': 75}}

        execution_log = []
        for r in results:
            if r['result']['success']:
                if r['query_type'] == 'read' and r['result']['data']:
                    df = pd.DataFrame(r['result']['data'])
                    execution_log.append(f"{r['summary']}\n查询结果:\n{df.to_string()}")
                else:
                    execution_log.append(f"{r['summary']} - 成功")
            else:
                execution_log.append(f"{r['summary']} - 失败: {r['result']['error']}")

        for chunk in self._conversation_agent_stream(user_input, "\n".join(execution_log)):
            yield {'type': 'content_chunk', 'data': {'content': chunk}}

        yield {'type': 'complete', 'data': {'message': '完成', 'icon': '🎉', 'progress': 100}}

    def process_message(self, user_input: str) -> str:
        """处理用户消息主入口"""
        unified_result = self._unified_agent(user_input)
        if 'error' in unified_result:
            return f"❌ Error: {unified_result['error']}"

        disambiguation = self._handle_disambiguation(unified_result, user_input)
        if disambiguation:
            return f"❓ 需要确认: {disambiguation['message']}"

        operations = unified_result.get('operations', [])

        if not operations:
            final_response = self._conversation_agent(user_input, "用户的问题不需要查询数据库，请直接友好地回复。")
            return f"*{'🎯 Analyzed → 💬 Done'}*\n\n---\n\n{final_response}"

        results = self._execute_operations_parallel(operations)
        success_count = sum(1 for r in results if r['result']['success'])
        fail_count = len(results) - success_count

        if self._is_simple_result(results):
            final_response = self._template_response(results)
        else:
            execution_log = []
            for r in results:
                if r['result']['success']:
                    if r['query_type'] == 'read' and r['result']['data']:
                        df = pd.DataFrame(r['result']['data'])
                        execution_log.append(f"{r['summary']}\n查询结果:\n{df.to_string()}")
                    else:
                        execution_log.append(f"{r['summary']} - 成功")
                else:
                    execution_log.append(f"{r['summary']} - 击败: {r['result']['error']}")
            final_response = self._conversation_agent(user_input, "\n".join(execution_log))

        return f"*{f'⚙️ {len(operations)} task(s) → ✅ Done'}*\n\n---\n\n{final_response}"
