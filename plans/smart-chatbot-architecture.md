# Smart AI-Driven Chatbot Architecture

## Philosophy: AI Intelligence, Not Hard-Coded Rules

**Core Principle**: Let the AI understand context, disambiguate names, and make intelligent decisions about database operations.

---

## Problem Examples

### Example 1: Name Variations
```
Database: "Bill 丁"
User says: "明天联系Bill哥"
❌ Old approach: Hard-coded rule to strip "哥"
✅ New approach: AI understands "Bill哥" refers to "Bill 丁"
```

### Example 2: Relationship References
```
Database: "Zoe"
User says: "明天见Zoe母亲" or "联系Zoe老妈"
❌ Old approach: if-else rules for "母亲", "老妈", "妈妈"
✅ New approach: AI understands relationship context
```

### Example 3: Ambiguity Resolution
```
Database: "Bill 丁", "Bill Zhang"
User says: "明天联系Bill"
❌ Old approach: Pick first match or error
✅ New approach: AI asks "您指的是Bill 丁还是Bill Zhang?"
```

---

## New Architecture: AI-First Design

### Current Flow (Too Rigid)
```
User Input → [Unified Agent] → SQL → Execute
                    ↓
            (AI generates SQL directly)
            (No context, no validation)
```

### New Flow (AI-Driven Intelligence)
```
User Input: "明天联系Bill哥"
    ↓
[Context Builder] ← Load all contacts from DB
    ↓
[Smart Intent Agent] ← AI with full contact context
    ↓ Outputs: {
        intent: "schedule_contact",
        mentioned_names: ["Bill哥"],
        matched_contacts: [{name: "Bill 丁", confidence: 0.95}],
        ambiguous: false,
        date: "2026-01-12",
        operations: [...]
      }
    ↓
[Disambiguation Handler] ← If ambiguous, ask user
    ↓
[SQL Generator] ← Generate SQL with confirmed matches
    ↓
[Execute & Respond]
```

---

## Key Components

### 1. Context Builder (NEW)
**Purpose**: Provide AI with complete contact context

```python
def _build_contact_context(self) -> str:
    """
    Load ALL contacts and format for AI context
    Returns rich context string with:
    - Full names
    - Nicknames/aliases
    - Relationships
    - Recent interactions
    """
    conn = self._get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT name, relation, notes FROM contacts")
    contacts = cursor.fetchall()
    
    # Format as natural language for AI
    context = "用户的联系人列表:\n"
    for contact in contacts:
        context += f"- {contact['name']}"
        if contact['relation']:
            context += f" ({contact['relation']})"
        if contact['notes']:
            context += f" - 备注: {contact['notes'][:50]}"
        context += "\n"
    
    return context
```

### 2. Smart Intent Agent (ENHANCED)
**Purpose**: AI understands context and makes intelligent matches

**Enhanced Prompt**:
```python
system_prompt = f'''你是一个智能人际关系助手，具备深度语义理解能力。

当前日期: {get_today_date()}

{contact_context}  # ← Full contact list

数据库结构:
{schema_and_samples}

---
**你的智能能力:**

1. **名称匹配智能**
   - 理解称呼变体: "Bill哥" → "Bill 丁"
   - 理解关系引用: "Zoe母亲" → 查找Zoe的母亲联系人
   - 模糊匹配: "老王" 可能指 "王经理" 或 "王总"

2. **歧义处理智能**
   - 如果有多个匹配 (如两个Bill)，标记为 ambiguous: true
   - 返回所有可能的匹配供用户选择
   - 不要猜测，让用户确认

3. **联动操作智能**
   - 自动识别: "明天联系X" 需要 schedule + contact 两个操作
   - 自动识别: "去上海" 只需要 schedule 一个操作
   - 不需要规则，用你的理解判断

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
            "sql": "SQL语句",
            "summary": "操作说明",
            "depends_on_disambiguation": true/false
        }}
    ]
}}

**示例1: 清晰匹配**
用户: "明天联系Bill哥"
联系人列表中有: "Bill 丁"
→ matched_contact: "Bill 丁", confidence: 0.95, ambiguous: false

**示例2: 歧义**
用户: "明天联系Bill"
联系人列表中有: "Bill 丁", "Bill Zhang"
→ ambiguous: true, alternatives: ["Bill 丁", "Bill Zhang"]
→ disambiguation_question: "您指的是Bill 丁还是Bill Zhang?"
→ operations: [] (等待用户确认)

**示例3: 关系引用**
用户: "联系Zoe妈妈"
联系人列表中有: "Zoe", "李女士 (Zoe的母亲)"
→ matched_contact: "李女士", confidence: 0.90

**示例4: 未找到**
用户: "明天联系张三"
联系人列表中没有张三
→ matched_contact: null, confidence: 0.0
→ 在operations中只生成schedule，不生成contact update
'''
```

### 3. Disambiguation Handler (NEW)
**Purpose**: Handle ambiguous cases gracefully

```python
def _handle_disambiguation(self, intent_result: Dict) -> Dict:
    """
    If AI detects ambiguity, pause and ask user
    Returns: {
        "needs_clarification": bool,
        "question": str,
        "options": List[str],
        "pending_operations": List[Dict]
    }
    """
    if not intent_result.get('ambiguous'):
        return {"needs_clarification": False}
    
    return {
        "needs_clarification": True,
        "question": intent_result['disambiguation_question'],
        "options": intent_result['mentioned_entities'][0]['alternatives'],
        "pending_operations": intent_result['operations']
    }
```

### 4. Conversation State Manager (NEW)
**Purpose**: Remember disambiguation context across messages

```python
class ConversationState:
    """Track multi-turn conversations"""
    def __init__(self):
        self.pending_disambiguation = None
        self.last_intent = None
    
    def set_pending(self, question, options, operations):
        self.pending_disambiguation = {
            "question": question,
            "options": options,
            "operations": operations
        }
    
    def resolve(self, user_choice: str) -> List[Dict]:
        """User answered disambiguation question"""
        # Update operations with confirmed choice
        # Return ready-to-execute operations
        pass
```

---

## Implementation Changes

### File: [`chatbot.py`](../chatbot.py)

#### Change 1: Add Context Builder (after line 100)
```python
def _build_contact_context(self) -> str:
    """Build rich contact context for AI"""
    conn = self._get_connection()
    if not conn:
        return "无联系人数据"
    
    cursor = conn.cursor()
    cursor.execute("SELECT name, relation, notes FROM contacts")
    contacts = cursor.fetchall()
    
    if not contacts:
        return "联系人列表为空"
    
    context = "用户的联系人列表:\n"
    for contact in contacts:
        context += f"- {contact['name']}"
        if contact['relation']:
            context += f" ({contact['relation']})"
        context += "\n"
    
    conn.close()
    return context
```

#### Change 2: Enhance Unified Agent (replace lines 142-239)
```python
def _unified_agent(self, user_input: str) -> Dict[str, Any]:
    """
    Smart Intent Agent - AI-driven understanding
    """
    chat_history = self._get_chat_history(5)
    schema_and_samples = self._get_schema_and_samples()
    contact_context = self._build_contact_context()  # ← NEW
    
    system_prompt = f'''你是一个智能人际关系助手，具备深度语义理解能力。

当前日期: {get_today_date()}

{contact_context}

数据库结构:
{schema_and_samples}

---
**你的智能能力:**

1. **名称匹配智能**
   - 理解称呼变体: "Bill哥" → "Bill 丁"
   - 理解关系引用: "Zoe母亲" → 查找Zoe的母亲联系人
   - 模糊匹配: "老王" 可能指 "王经理" 或 "王总"

2. **歧义处理智能**
   - 如果有多个匹配，标记 ambiguous: true
   - 返回所有可能的匹配
   - 不要猜测，让用户确认

3. **联动操作智能**
   - 自动识别需要同时更新 schedule 和 contacts 的场景
   - 不需要规则，用你的理解判断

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
    "disambiguation_question": "如果ambiguous，问用户的问题",
    "operations": [
        {{
            "table": "contacts | schedule",
            "query_type": "read | write",
            "sql": "SQL语句",
            "summary": "操作说明"
        }}
    ]
}}

**关键规则:**
- 如果联系人名称不确定，设置 ambiguous: true，不生成SQL
- 如果联系人不存在，只生成 schedule 操作，不生成 contact 操作
- 日期格式: YYYY-MM-DD
- 明天 = {(datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')}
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
            temperature=0.1,  # Low temp for accuracy
            response_format={"type": "json_object"}
        )
        result = json.loads(response.choices[0].message.content)
        return result
    except Exception as e:
        return {'error': f"AI处理出错: {e}"}
```

#### Change 3: Add Disambiguation Handler (after line 290)
```python
def _handle_disambiguation(self, intent_result: Dict, user_input: str):
    """
    Handle ambiguous cases - ask user for clarification
    Yields SSE events for streaming response
    """
    if not intent_result.get('ambiguous'):
        return None
    
    question = intent_result.get('disambiguation_question', '请确认您指的是哪一位？')
    alternatives = []
    
    for entity in intent_result.get('mentioned_entities', []):
        if entity.get('alternatives'):
            alternatives.extend(entity['alternatives'])
    
    # Format clarification message
    clarification = f"{question}\n\n"
    for i, alt in enumerate(alternatives, 1):
        clarification += f"{i}. {alt}\n"
    
    return {
        "needs_clarification": True,
        "message": clarification,
        "alternatives": alternatives,
        "pending_operations": intent_result.get('operations', [])
    }
```

#### Change 4: Update Stream Processing (modify lines 413-540)
```python
def process_message_stream(self, user_input: str):
    """
    流式处理 - 支持智能歧义处理
    """
    yield {
        'type': 'start',
        'data': {'message': '开始处理...', 'icon': '🚀', 'progress': 0}
    }
    
    yield {
        'type': 'analyzing',
        'data': {'message': '智能分析中...', 'icon': '🎯', 'progress': 10}
    }
    
    unified_result = self._unified_agent(user_input)
    
    if 'error' in unified_result:
        yield {
            'type': 'error',
            'data': {'error': unified_result['error'], 'icon': '❌'}
        }
        return
    
    # Check for disambiguation
    if unified_result.get('ambiguous'):
        disambiguation = self._handle_disambiguation(unified_result, user_input)
        
        yield {
            'type': 'generating',
            'data': {'message': '需要确认...', 'icon': '❓', 'progress': 50}
        }
        
        # Stream clarification question
        for chunk in disambiguation['message']:
            yield {
                'type': 'content_chunk',
                'data': {'content': chunk}
            }
        
        yield {
            'type': 'complete',
            'data': {'message': '等待确认', 'icon': '⏸️', 'progress': 100}
        }
        return
    
    # Continue with normal flow...
    yield {
        'type': 'analyzed',
        'data': {'message': '分析完成', 'icon': '✅', 'progress': 30}
    }
    
    operations = unified_result.get('operations', [])
    
    # ... rest of existing flow
```

---

## Example Scenarios

### Scenario 1: Clear Match
```
User: "明天联系Bill哥"
Contacts DB: ["Bill 丁", "王经理", "Zoe"]

AI Response:
{
  "intent": "schedule_contact",
  "mentioned_entities": [{
    "text": "Bill哥",
    "matched_contact": "Bill 丁",
    "confidence": 0.95,
    "alternatives": []
  }],
  "ambiguous": false,
  "operations": [
    {sql: "INSERT INTO schedule...", summary: "添加日程"},
    {sql: "UPDATE contacts SET next_contact='2026-01-12' WHERE name='Bill 丁'", summary: "更新联系日期"}
  ]
}

Result: ✅ 直接执行两个操作
```

### Scenario 2: Ambiguous Match
```
User: "明天联系Bill"
Contacts DB: ["Bill 丁", "Bill Zhang", "王经理"]

AI Response:
{
  "intent": "schedule_contact",
  "mentioned_entities": [{
    "text": "Bill",
    "matched_contact": null,
    "confidence": 0.5,
    "alternatives": ["Bill 丁", "Bill Zhang"]
  }],
  "ambiguous": true,
  "disambiguation_question": "您指的是哪一位？\n1. Bill 丁\n2. Bill Zhang",
  "operations": []
}

Result: ❓ 询问用户，等待确认
```

### Scenario 3: Relationship Reference
```
User: "联系Zoe妈妈"
Contacts DB: ["Zoe", "李女士 (Zoe的母亲)", "王经理"]

AI Response:
{
  "intent": "schedule_contact",
  "mentioned_entities": [{
    "text": "Zoe妈妈",
    "matched_contact": "李女士",
    "confidence": 0.90,
    "alternatives": []
  }],
  "ambiguous": false,
  "operations": [...]
}

Result: ✅ AI智能理解关系，匹配到"李女士"
```

### Scenario 4: Not Found
```
User: "明天联系张三"
Contacts DB: ["Bill 丁", "王经理", "Zoe"]

AI Response:
{
  "intent": "schedule_contact",
  "mentioned_entities": [{
    "text": "张三",
    "matched_contact": null,
    "confidence": 0.0,
    "alternatives": []
  }],
  "ambiguous": false,
  "operations": [
    {sql: "INSERT INTO schedule...", summary: "添加日程"}
    // 注意: 没有 UPDATE contacts 操作
  ]
}

Result: ✅ 只添加日程，不更新联系人（因为不存在）
```

---

## Benefits of AI-First Approach

### ✅ Advantages
1. **No Hard-Coded Rules**: AI handles all variations naturally
2. **Learns from Context**: Uses full contact list for matching
3. **Handles Ambiguity**: Asks user when uncertain
4. **Understands Relationships**: "Zoe妈妈" → finds Zoe's mother
5. **Flexible**: Works with any naming convention
6. **Maintainable**: No if-else spaghetti code

### ⚠️ Considerations
1. **AI Cost**: Extra API call for context building (minimal)
2. **Latency**: +0.2s for richer prompt (acceptable)
3. **Accuracy**: Depends on AI quality (DeepSeek is good)

---

## Implementation Priority

### Phase 1: Core Intelligence (High Priority)
1. ✅ Add `_build_contact_context()` method
2. ✅ Enhance `_unified_agent()` with smart prompt
3. ✅ Add `_handle_disambiguation()` method
4. ✅ Update `process_message_stream()` for disambiguation

### Phase 2: Polish (Medium Priority)
1. ⚠️ Add conversation state management
2. ⚠️ Improve disambiguation UI in frontend
3. ⚠️ Add confidence threshold tuning

---

## Next Steps

1. Review this AI-first architecture
2. Implement Phase 1 changes
3. Test with real scenarios:
   - "明天联系Bill哥" → Should match "Bill 丁"
   - "联系Zoe妈妈" → Should find Zoe's mother
   - "明天联系Bill" (2 Bills) → Should ask for clarification
4. Iterate based on results

---

**Key Insight**: Let the AI be smart. Don't constrain it with rules. Give it context and let it reason.
