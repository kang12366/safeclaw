import pandas as pd
import os
from datetime import datetime

# 使用用户上传的文件路径
input_file = "test_scores.csv"

# 检查文件是否存在
if not os.path.exists(input_file):
    print("错误：文件不存在", input_file)
else:
    # 读取文件
    df = pd.read_csv(input_file)
    
    print("成功读取文件：", input_file)
    print("数据形状:", df.shape)
    print("列名:", list(df.columns))
    
    # 自动识别成绩列
    score_columns = [col for col in df.columns if any(keyword in str(col).lower() for keyword in ["成绩", "分数", "score", "grade", "分"])]
    
    # 创建结果 DataFrame
    result_data = {"指标": [], "值": []}
    
    if score_columns:
        score_col = score_columns[0]
        scores = df[score_col].dropna()
        
        result_data["指标"].extend(["平均分", "最高分", "最低分", "及格率", "总人数"])
        result_data["值"].extend([
            "{:.2f}".format(scores.mean()),
            "{:.2f}".format(scores.max()),
            "{:.2f}".format(scores.min()),
            "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100),
            str(len(scores))
        ])
        
        # 【重要】不输出纯文本统计结果到控制台，仅用于调试
        print("\n===", score_col, "统计分析（调试信息）===")
        print("平均分:", "{:.2f}".format(scores.mean()))
        print("最高分:", "{:.2f}".format(scores.max()))
        print("最低分:", "{:.2f}".format(scores.min()))
        print("及格率(>=60分):", "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100))
        print("总人数:", len(scores))
    
    # 生成输出文件名
    base_name = os.path.splitext(os.path.basename(input_file))[0]
    output_file = os.path.join(".", base_name + "_分析结果.xlsx")
    
    # 保存结果到新文件
    result_df = pd.DataFrame(result_data)
    with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="原始数据", index=False)
        result_df.to_excel(writer, sheet_name="统计分析", index=False)
    
    # 获取完整路径用于显示
    abs_output = os.path.abspath(output_file)
    # 【重要】按照固定格式打印生成的文件路径，供前端解析
    print("生成文件路径:", abs_output)