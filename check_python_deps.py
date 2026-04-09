#!/usr/bin/env python3
"""
检查 SafeClaw 学术技能所需的 Python 库是否已安装
"""

required_packages = {
    'python-docx': '实验报告生成、论文排版',
    'pdfplumber': '文献笔记整理',
    'python-pptx': 'PPT自动生成',
    'openpyxl': '教学辅助（成绩分析）',
    'pillow': '图片处理',
    'pandas': '数据分析（可选）',
    'matplotlib': '生成图表（可选）',
}

optional_packages = {
    'PyPDF2': 'PDF 读取（pdfplumber 的替代）',
}

def check_package(package_name):
    try:
        __import__(package_name)
        return True
    except ImportError:
        return False

print("=== SafeClaw Python 依赖检查 ===\n")

missing = []
for package, description in required_packages.items():
    if check_package(package):
        print(f"✓ {package} - {description}")
    else:
        print(f"✗ {package} - {description} [未安装]")
        missing.append(package)

print("\n--- 可选依赖 ---")
for package, description in optional_packages.items():
    if check_package(package):
        print(f"✓ {package} - {description}")
    else:
        print(f"○ {package} - {description} [可选]")

if missing:
    print(f"\n=== 需要安装的库 ===")
    print("请运行以下命令安装缺失的库：")
    print(f"pip install {' '.join(missing)}")
else:
    print("\n✓ 所有必需依赖已安装！")

# 尝试导入并测试
print("\n=== 功能测试 ===")
test_results = []

try:
    import docx
    test_results.append(("python-docx", True, ""))
except Exception as e:
    test_results.append(("python-docx", False, str(e)))

try:
    import pdfplumber
    test_results.append(("pdfplumber", True, ""))
except Exception as e:
    test_results.append(("pdfplumber", False, str(e)))

try:
    import pptx
    test_results.append(("python-pptx", True, ""))
except Exception as e:
    test_results.append(("python-pptx", False, str(e)))

try:
    import openpyxl
    test_results.append(("openpyxl", True, ""))
except Exception as e:
    test_results.append(("openpyxl", False, str(e)))

for name, success, error in test_results:
    if success:
        print(f"✓ {name} 功能正常")
    else:
        print(f"✗ {name} 功能异常: {error}")
