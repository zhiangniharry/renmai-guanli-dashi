#!/usr/bin/env python3
"""
Generate test data for user 'test' with 100 contacts and schedule items.
"""

import os
import sqlite3
import random
from datetime import datetime, timedelta

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
USER_DATA_PATH = os.path.join(CURRENT_DIR, "user_data")
USERNAME = "test"

def get_user_db_path(username: str) -> str:
    user_dir = os.path.join(USER_DATA_PATH, username)
    os.makedirs(user_dir, exist_ok=True)
    return os.path.join(user_dir, "contacts.db")

def init_user_db(username: str):
    """Initialize user database - only create if not exists"""
    db_path = get_user_db_path(username)
    if os.path.exists(db_path):
        print(f"Database for {username} already exists at {db_path}")
        return
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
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
    print(f"Created database for {username}")

# Lists for generating names
CHINESE_SURNAMES = ["张", "王", "李", "赵", "刘", "陈", "杨", "黄", "周", "吴", "徐", "孙", "胡", "朱", "高", "林", "何", "郭", "马", "罗", "梁", "宋", "郑", "谢", "韩", "唐", "冯", "于", "董", "萧", "程", "曹", "袁", "邓", "许", "傅", "沈", "曾", "彭", "吕"]
CHINESE_GIVEN_NAMES = ["伟", "芳", "娜", "秀英", "敏", "静", "丽", "强", "磊", "军", "洋", "勇", "艳", "杰", "娟", "涛", "明", "超", "秀兰", "霞", "平", "刚", "桂英", "建华", "俊", "芳芳", "丹", "红", "玲", "建平", "亮", "健", "婷", "玉兰", "雪", "秀珍", "桂兰", "桂芳", "文", "英", "兰", "秀云", "成", "秀华", "秀荣", "秀芳", "秀梅", "秀霞"]

AMERICAN_FIRST_NAMES = ["James", "John", "Robert", "Michael", "William", "David", "Richard", "Joseph", "Thomas", "Charles", "Mary", "Patricia", "Jennifer", "Linda", "Elizabeth", "Barbara", "Susan", "Jessica", "Sarah", "Karen"]
AMERICAN_LAST_NAMES = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"]

RELATIONS = ["朋友", "同事", "家人", "同学", "合作伙伴", "导师", "客户", "邻居", "亲戚", "校友"]
GROUPS = ["默认分组", "亲友", "工作", "同学", "客户", "其他"]

def random_date(start_date, end_date):
    """Generate a random date between start and end (inclusive)."""
    delta = end_date - start_date
    random_days = random.randint(0, delta.days)
    return start_date + timedelta(days=random_days)

def random_chinese_name():
    surname = random.choice(CHINESE_SURNAMES)
    given = random.choice(CHINESE_GIVEN_NAMES)
    return surname + given

def random_american_name():
    first = random.choice(AMERICAN_FIRST_NAMES)
    last = random.choice(AMERICAN_LAST_NAMES)
    return f"{first} {last}"

def generate_contacts(num=100):
    """Generate contact records."""
    contacts = []
    # Ensure some duplicates
    chosen_names = []
    for i in range(num):
        # 60% Chinese, 40% American
        if random.random() < 0.6:
            name = random_chinese_name()
        else:
            name = random_american_name()
        # 10% chance to reuse an existing name (same name)
        if chosen_names and random.random() < 0.1:
            name = random.choice(chosen_names)
        chosen_names.append(name)
        
        # relation
        relation = random.choice(RELATIONS)
        # last contact within past 2 years
        today = datetime.now().date()
        last_contact_start = today - timedelta(days=730)
        last_contact = random_date(last_contact_start, today).isoformat()
        # next contact within next year
        next_contact_start = today + timedelta(days=1)
        next_contact_end = today + timedelta(days=365)
        next_contact = random_date(next_contact_start, next_contact_end).isoformat()
        # notes
        notes = f"备注信息 {i+1}"
        # next action plan
        next_action_plan = f"下一步计划：{random.choice(['电话联系', '见面吃饭', '发送邮件', '合作洽谈', '节日问候'])}"
        # chat history (simulate a few entries)
        chat_history = ""
        num_entries = random.randint(1, 5)
        for j in range(num_entries):
            entry_date = random_date(datetime.strptime(last_contact, "%Y-%m-%d").date(), today)
            chat_history += f"[{entry_date.isoformat()}] {random.choice(['讨论了项目进展', '问候近况', '约了下次见面', '发送了文件', '节日祝福'])}\n"
        chat_history = chat_history.strip()
        # group
        group = random.choice(GROUPS)
        
        contacts.append((
            name, relation, last_contact, next_contact,
            notes, next_action_plan, chat_history, group
        ))
    return contacts

def generate_schedules(num_per_month=2):
    """Generate schedule items for each month of 2026, plus some expired."""
    schedules = []
    today = datetime.now().date()
    # months of 2026
    for month in range(1, 13):
        for _ in range(num_per_month):
            # random day in month
            try:
                date = datetime(2026, month, random.randint(1, 28)).date()
            except ValueError:
                continue
            # status: 30% done, 70% pending
            status = "Done" if random.random() < 0.3 else "待办"
            # priority
            priority = random.choice(["普通", "重要", "紧急"])
            # content
            content = f"与{random.choice(['客户', '朋友', '家人'])} {random.choice(['开会', '聚餐', '电话', '项目讨论'])}"
            repeat_type = ""
            schedules.append((date.isoformat(), content, priority, status, repeat_type))
    # add some expired schedules (past dates, status pending)
    for _ in range(10):
        past_date = random_date(today - timedelta(days=365), today - timedelta(days=1))
        content = f"过期任务：{random.choice(['跟进', '回复邮件', '提交报告'])}"
        priority = random.choice(["普通", "重要"])
        status = "待办"  # overdue
        repeat_type = ""
        schedules.append((past_date.isoformat(), content, priority, status, repeat_type))
    # add some completed past schedules
    for _ in range(5):
        past_date = random_date(today - timedelta(days=365), today - timedelta(days=1))
        content = f"已完成任务：{random.choice(['会议', '电话', '邮件'])}"
        priority = "普通"
        status = "Done"
        repeat_type = ""
        schedules.append((past_date.isoformat(), content, priority, status, repeat_type))
    return schedules

def main():
    # Ensure database exists
    init_user_db(USERNAME)
    db_path = get_user_db_path(USERNAME)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Clear existing data (optional)
    cursor.execute("DELETE FROM contacts")
    cursor.execute("DELETE FROM schedule")
    print("Cleared existing data")
    
    # Generate and insert contacts
    contacts = generate_contacts(100)
    cursor.executemany(
        """INSERT INTO contacts 
           (name, relation, last_contact, next_contact, notes, next_action_plan, chat_history, group_name) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        contacts
    )
    print(f"Inserted {len(contacts)} contacts")
    
    # Generate and insert schedules
    schedules = generate_schedules(num_per_month=3)
    cursor.executemany(
        """INSERT INTO schedule (date, content, priority, status, repeat_type)
           VALUES (?, ?, ?, ?, ?)""",
        schedules
    )
    print(f"Inserted {len(schedules)} schedule items")
    
    conn.commit()
    conn.close()
    print("Data generation complete")
    
    # Also create chat_history.json with some sample messages
    import json
    history_path = os.path.join(USER_DATA_PATH, USERNAME, "chat_history.json")
    chat_messages = [
        {"role": "user", "content": "你好"},
        {"role": "assistant", "content": "你好！我是关系管家，有什么可以帮助您的吗？"},
        {"role": "user", "content": "帮我看看最近的日程"},
        {"role": "assistant", "content": "您最近有3个待办日程，需要我为您展示详情吗？"},
    ]
    with open(history_path, "w", encoding="utf-8") as f:
        json.dump(chat_messages, f, ensure_ascii=False, indent=2)
    print(f"Created chat history at {history_path}")

if __name__ == "__main__":
    main()