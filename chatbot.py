"""
AI 关系管家 - 多Agent聊天服务 (V5 优化版 - 合并Agent + 并行执行)
优化架构：
1. 统一Agent (UnifiedAgent) - 直接从用户意图生成SQL（合并Dispatcher + SQL）
2. 并行执行多个SQL任务
3. 对话Agent (ConversationAgent) - 生成友好回复

优化效果：从 2+N 次API调用 → 最多2次API调用
"""

import json
import os
import sqlite3
import concurrent.futures
from datetime import datetime
from typing import Any, Dict, List, Tuple

import pandas as pd
from openai import OpenAI

# ==========================================
# AI 配置
# ==========================================
# Get API key from environment variable or use default
import os
AI_CONFIG = {
    "api_key": os.environ.get("DEEPSEEK_API_KEY", "sk-158d53332cc240449710157006f2d2d0"),
    "base_url": "https://api.deepseek.com",
    "model": "deepseek-chat",
    "temperature": 0.3
}


def get_today_date():
    return datetime.now().strftime("%Y-%m-%d")


class MultiAgentChatService:
    def __init__(self, db_path: str = "", history_path: str = ""):
        self.db_path = db_path
        self.history_path = history_path
        self.client = OpenAI(api_key=AI_CONFIG["api_key"], base_url=AI_CONFIG["base_url"])
        self.model = AI_CONFIG["model"]
        self.temperature = AI_CONFIG["temperature"]

    def _get_connection(self):
        if not self.db_path:
            return None
        # Ensure the directory exists
        db_dir = os.path.dirname(self.db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
        # Connect to database
        try:
            return sqlite3.connect(self.db_path)
        except Exception as e:
            print(f"Database connection error: {e}")
            return None

    def _get_chat_history(self, limit: int = 5) -> List[Dict[str, str]]:
        """获取最近的聊天历史"""
        if not self.history_path or not os.path.exists(self.history_path):
            return []
        try:
            with open(self.history_path, 'r', encoding='utf-8') as f:
                history = json.load(f)
            return history[-limit * 2:] if len(history) > limit * 2 else history
        except:
            return []

    def _get_schema_and_samples(self) -> str:
        """获取数据库结构和示例数据"""
        conn = self._get_connection()
        if not conn:
            return "数据库连接失败"
        
        result = []
        # Only include tables that exist
        tables = ['contacts', 'schedule']
        
        for table in tables:
            try:
                # Check if table exists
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

    def _execute_sql(self, sql: str, query_type: str, table_name: str) -> Dict[str, Any]:
        """执行单条SQL"""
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
            
            # 记录操作日志 - only if operation_logs table exists
            try:
                # Check if operation_logs table exists
                cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='operation_logs'")
                if cursor.fetchone():
                    log_sql = f"""
                    INSERT INTO operation_logs (timestamp, operation_type, table_name, details, status)
                    VALUES (DATETIME('now'), '{query_type}', '{table_name}', '{sql[:500]}', 'success')
                    """
                    cursor.execute(log_sql)
                    conn.commit()
            except:
                pass
            
            conn.close()
            return {'success': True, 'data': result_data, 'error': None}
        except Exception as e:
            conn.close()
            return {'success': False, 'error': str(e), 'data': None}

    # --- 优化: 统一Agent (合并 Dispatcher + SQL Agent) ---
    def _unified_agent(self, user_input: str) -> Dict[str, Any]:
        """
        统一Agent - 直接从用户意图生成SQL
        一次API调用完成：意图理解 + 任务拆解 + SQL生成
        """
        chat_history = self._get_chat_history(5)
        schema_and_samples = self._get_schema_and_samples()
        
        system_prompt = f'''你是一个智能数据库助手，具备深度语义理解和SQL生成能力。

当前日期: {get_today_date()}

数据库结构和示例数据:
{schema_and_samples}

你的任务：
1. 理解用户的自然语言请求
2. 分析用户的真实意图，预判可能的歧义
3. 直接生成需要执行的SQL语句
4. 给出每个操作的摘要

---
**【重要】复杂语义理解指南：**

当用户的请求涉及复杂的筛选逻辑时，你需要：

1. **理解真实意图**：用户说的话可能有多种理解方式，你要选择最合理的那个。

2. **预判SQL歧义**：思考如果直接把用户的话翻译成SQL，可能会产生什么错误。

**常见歧义示例：**

| 用户说的话 | 错误理解 | 正确理解 |
|-----------|---------|---------|
| "只发过节日祝福没联系过的人" | chat_history包含"祝福"关键词 | chat_history为空，或只有祝福类内容没有实质交流 |
| "最近没联系的人" | last_contact为空 | last_contact距今较久（如超过30天） |
| "重要但没跟进的人" | relation包含"重要" | relation标签为Key/Core类，但最近没有交流记录 |

**判断"实质性交流"的关键词**：讨论、聊了、电话、会面、见面、约、合作、项目、进展、回复、确认、安排
**判断"非实质性交流"的关键词**：祝福、问候、节日、元旦、春节、圣诞、新年、生日快乐

---
**【联动更新原则 - 非常重要】**

当用户安排日程时，需要判断是否涉及具体的人：

1. **涉及人的日程**（如"约张三吃饭"、"和李总开会"、"联系王经理"、"见吴志雄"）：
   - 操作1: 在 schedule 表添加该事项
   - 操作2: 更新 contacts 表中该联系人的 next_contact 字段为约定日期
   - **两个操作都必须生成！**

2. **不涉及人的日程**（如"去上海出差"、"提交报告"、"参加会议"）：
   - 只需要在 schedule 表添加日程

---
**SQL生成规则：**
1. 日期格式使用 'YYYY-MM-DD'
2. 模糊匹配使用 `LIKE '%...%'`
3. 更新 notes 或 chat_history 字段时，使用追加方式: `字段 = 字段 || CHAR(10) || '[日期] 新内容'`
4. 复杂筛选用 `NOT LIKE` 或组合条件来排除

---
输出格式 (JSON):
{{
    "analysis": "简要分析用户意图（1-2句话）",
    "operations": [
        {{
            "table": "contacts 或 schedule",
            "query_type": "read 或 write",
            "sql": "完整的SQL语句",
            "summary": "这条SQL做了什么（简短描述）"
        }}
    ]
}}

如果用户的请求不需要数据库操作（如闲聊、问候），返回：
{{
    "analysis": "用户在闲聊/问候",
    "operations": []
}}
'''
        messages = [
            {"role": "system", "content": system_prompt},
        ]
        messages.extend(chat_history)
        messages.append({"role": "user", "content": user_input})
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0,  # SQL生成用0温度确保准确性
                response_format={"type": "json_object"}
            )
            result = json.loads(response.choices[0].message.content)
            return result
        except Exception as e:
            return {'error': f"统一Agent出错: {e}"}

    # --- 优化: 并行执行SQL任务 ---
    def _execute_operations_parallel(self, operations: List[Dict]) -> List[Dict]:
        """
        并行执行多个SQL操作
        使用线程池同时执行独立的SQL任务
        """
        if len(operations) <= 1:
            # 单个操作直接执行，不需要并行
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
        
        # 多个操作并行执行
        results = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
            future_to_op = {
                executor.submit(
                    self._execute_sql, 
                    op['sql'], 
                    op['query_type'], 
                    op['table']
                ): op for op in operations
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

    # --- Agent Layer 2: ConversationAgent (保持不变) ---
    def _conversation_agent(self, user_input: str, execution_log: str) -> str:
        """对话Agent - 生成友好回复"""
        system_prompt = '''
你是一位资深的人际关系管理大师，擅长帮助用户维护和发展人脉关系。

你的职责是：
1. 总结系统刚才为用户完成的所有操作和查询结果。
2. 用温暖、专业的语气与用户对话。
3. 如果合适，给出人际关系维护的建议或引导下一步操作。

风格要求：亲切但专业、简洁明了、主动引导。
'''
        user_content = f'''
用户的原始请求是: "{user_input}"

系统已经执行了以下操作，并取得了如下结果：
{execution_log}

现在，请根据以上所有信息，生成一个友好、清晰、专业的回复给用户。
注意：如果查询结果中有具体数据，请准确地告诉用户。
'''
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

    # --- 优化: 简单结果模板回复 ---
    def _template_response(self, results: List[Dict]) -> str:
        """
        对于简单结果，使用模板生成回复，不调用AI
        """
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
        """判断结果是否简单，可以用模板回复"""
        # 如果所有操作都是写操作，用模板
        if all(r['query_type'] == 'write' for r in results):
            return True
        
        # 如果只有一个读操作且结果不超过5条，用模板
        read_results = [r for r in results if r['query_type'] == 'read']
        if len(read_results) == 1:
            data = read_results[0]['result'].get('data', [])
            if isinstance(data, list) and len(data) <= 5:
                return True
        
        return False

    # --- 流式对话Agent ---
    def _conversation_agent_stream(self, user_input: str, execution_log: str):
        """对话Agent - 流式生成友好回复"""
        system_prompt = '''你是一位资深的人际关系管理大师，擅长帮助用户维护和发展人脉关系。

你的职责是：
1. 总结系统刚才为用户完成的所有操作和查询结果。
2. 用温暖、专业的语气与用户对话。
3. 如果合适，给出人际关系维护的建议或引导下一步操作。

风格要求：亲切但专业、简洁明了、主动引导。
'''
        user_content = f'''用户的原始请求是: "{user_input}"

系统已经执行了以下操作，并取得了如下结果：
{execution_log}

现在，请根据以上所有信息，生成一个友好、清晰、专业的回复给用户。
注意：如果查询结果中有具体数据，请准确地告诉用户。
'''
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
                stream=True  # 启用流式
            )
            
            for chunk in response:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        except Exception as e:
            yield f"抱歉，生成回复时出错了: {e}"

    # --- 流式处理主入口 ---
    def process_message_stream(self, user_input: str):
        """
        流式处理用户消息
        生成器函数，逐步yield进度事件
        """
        # 发送开始事件
        yield {
            'type': 'start',
            'data': {'message': '开始处理您的请求...', 'icon': '🚀', 'progress': 0}
        }
        
        # 阶段1: 分析意图
        yield {
            'type': 'analyzing',
            'data': {'message': '正在分析您的意图...', 'icon': '🎯', 'progress': 10}
        }
        
        unified_result = self._unified_agent(user_input)
        
        if 'error' in unified_result:
            yield {
                'type': 'error',
                'data': {'error': unified_result['error'], 'icon': '❌'}
            }
            return
        
        yield {
            'type': 'analyzed',
            'data': {'message': '意图分析完成', 'icon': '✅', 'progress': 30}
        }
        
        operations = unified_result.get('operations', [])
        
        if not operations:
            # 无需数据库操作，直接生成回复
            yield {
                'type': 'generating',
                'data': {'message': '正在生成回复...', 'icon': '💬', 'progress': 50}
            }
            
            for chunk in self._conversation_agent_stream(user_input, "用户的问题不需要查询数据库，请直接友好地回复。"):
                yield {
                    'type': 'content_chunk',
                    'data': {'content': chunk}
                }
            
            yield {
                'type': 'complete',
                'data': {'message': '完成', 'icon': '✅', 'progress': 100}
            }
            return
        
        # 阶段2: 执行SQL任务
        total_tasks = len(operations)
        yield {
            'type': 'executing',
            'data': {
                'message': f'正在执行 {total_tasks} 个任务...',
                'icon': '⚙️',
                'progress': 40,
                'totalTasks': total_tasks
            }
        }
        
        results = []
        for idx, op in enumerate(operations):
            # 发送任务进度
            yield {
                'type': 'task_progress',
                'data': {
                    'taskName': op['summary'],
                    'taskIndex': idx + 1,
                    'totalTasks': total_tasks,
                    'icon': '🔄',
                    'progress': 40 + int((idx / total_tasks) * 30)
                }
            }
            
            # 执行SQL
            exec_result = self._execute_sql(op['sql'], op['query_type'], op['table'])
            results.append({
                'summary': op['summary'],
                'table': op['table'],
                'query_type': op['query_type'],
                'result': exec_result
            })
            
            # 任务完成
            yield {
                'type': 'task_complete',
                'data': {
                    'taskName': op['summary'],
                    'taskIndex': idx + 1,
                    'success': exec_result['success'],
                    'icon': '✅' if exec_result['success'] else '❌'
                }
            }
        
        # 阶段3: 生成友好回复
        yield {
            'type': 'generating',
            'data': {'message': '正在生成回复...', 'icon': '💬', 'progress': 75}
        }
        
        # 构建执行日志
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
        
        # 流式输出回复内容
        for chunk in self._conversation_agent_stream(user_input, "\n".join(execution_log)):
            yield {
                'type': 'content_chunk',
                'data': {'content': chunk}
            }
        
        # 完成
        yield {
            'type': 'complete',
            'data': {'message': '完成', 'icon': '🎉', 'progress': 100}
        }

    # --- Main Processing Logic (优化版) ---
    def process_message(self, user_input: str) -> str:
        """
        处理用户消息的主入口 - 优化版
        最多2次API调用：统一Agent + 对话Agent
        """
        progress_steps = []
        
        # ========== 第1次调用：统一Agent（分析+生成SQL）==========
        progress_steps.append("🎯 Analyzing")
        
        unified_result = self._unified_agent(user_input)
        
        if 'error' in unified_result:
            return f"❌ Error: {unified_result['error']}"
        
        progress_steps[-1] = "✅ Analyzed"
        
        operations = unified_result.get('operations', [])
        
        if not operations:
            # 没有数据库操作，直接用对话Agent回复
            progress_steps.append("💬 Responding")
            final_response = self._conversation_agent(user_input, "用户的问题不需要查询数据库，请直接友好地回复。")
            progress_steps[-1] = "✅ Done"
            progress_line = " → ".join(progress_steps)
            return f"*{progress_line}*\n\n---\n\n{final_response}"
        
        # ========== 本地并行执行SQL ==========
        progress_steps.append(f"⚙️ Executing {len(operations)} task(s)")
        
        results = self._execute_operations_parallel(operations)
        
        # 统计成功/失败
        success_count = sum(1 for r in results if r['result']['success'])
        fail_count = len(results) - success_count
        
        if fail_count == 0:
            progress_steps[-1] = f"✅ {success_count} task(s) done"
        else:
            progress_steps[-1] = f"⚠️ {success_count} ok, {fail_count} failed"
        
        # ========== 第2次调用（可选）：生成友好回复 ==========
        if self._is_simple_result(results):
            # 简单结果用模板，不调用AI
            final_response = self._template_response(results)
        else:
            # 复杂结果调用对话Agent
            progress_steps.append("💬 Responding")
            
            # 构建执行日志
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
            
            final_response = self._conversation_agent(user_input, "\n".join(execution_log))
            progress_steps[-1] = "✅ Done"
        
        # 构建输出
        progress_line = " → ".join(progress_steps)
        
        return f"*{progress_line}*\n\n---\n\n{final_response}"
