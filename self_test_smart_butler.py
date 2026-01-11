import sys
import os
import json
from chatbot import MultiAgentChatService

def test_smart_butler():
    bot = MultiAgentChatService()
    session_id = "test_user"
    
    # 模拟场景 1: 语义对等与智能关联 (Bill 哥 -> Bill 丁)
    print("--- 测试场景 1: Bill 哥 -> Bill 丁 ---")
    response = bot.chat("明天我要联系一下 bill 哥", session_id)
    print(f"AI 回复: {response['message']}")
    
    if "分析：" in response['message'] or "Analysis:" in response['message']:
        print("❌ 失败: 发现‘分析：’字样")
        return False
    if "检测到写操作" in response['message']:
        print("❌ 失败: 发现呆板拦截文案")
        return False
    if response.get('needs_confirmation'):
        print("❌ 失败: Bill 哥应该直接匹配，不应触发拦截")
        return False
        
    # 模拟场景 2: 隐藏系统标记
    print("\n--- 测试场景 2: 隐藏系统标记 ---")
    # 先手动触发一个边界标记
    bot._add_task_boundary_marker(session_id)
    response = bot.chat("你好", session_id)
    if "[系统通知" in response['message']:
        print("❌ 失败: 系统标记外泄给用户了")
        return False
    print("✅ 成功: 系统标记已隐藏")

    return True

if __name__ == "__main__":
    if test_smart_butler():
        print("\n🎉 所有自测通过！")
        sys.exit(0)
    else:
        print("\n⚠️ 自测失败，需要重启 Aider 重新修改。")
        sys.exit(1)
