const fs = require('fs');
const path = require('path');

console.log('=== 简单测试脚本 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 创建测试数据
const testData = '姓名,Scores,班级\n张三,85,一班\n李四,92,二班\n王五,78,一班\n赵六,95,二班\n钱七,88,一班';
const csvPath = path.join(sandboxDir, 'test_data.csv');
fs.writeFileSync(csvPath, testData);
console.log('测试数据已创建:', csvPath);

// 创建简单的Python脚本
const pythonCode = `import pandas as pd
import os

input_file = r'${csvPath.replace('\\', '\\\\')}'

if os.path.exists(input_file):
    df = pd.read_csv(input_file)
    print('数据形状:', df.shape)
    print('列名:', list(df.columns))
    
    # 智能识别成绩列
    score_cols = []
    for col in df.columns:
        if any(key in str(col).lower() for key in ['成绩', '分数', 'score', 'grade', '分', 'mark', 'point']):
            score_cols.append(col)
    
    if not score_cols:
        print('寻找数值列...')
        for col in df.columns:
            try:
                pd.to_numeric(df[col], errors='raise')
                score_cols.append(col)
            except:
                continue
    
    if score_cols:
        score_col = score_cols[0]
        print('使用列:', score_col)
        
        # 转换为数值类型
        scores = pd.to_numeric(df[score_col], errors='coerce').dropna()
        
        if len(scores) > 0:
            print('平均分:', scores.mean())
            print('最高分:', scores.max())
            print('最低分:', scores.min())
            
            # 保存结果
            result = {
                '指标': ['平均分', '最高分', '最低分', '及格率', '总人数'],
                '值': [
                    '{:.2f}'.format(scores.mean()),
                    '{:.2f}'.format(scores.max()),
                    '{:.2f}'.format(scores.min()),
                    '{:.1f}%'.format((scores >= 60).sum() / len(scores) * 100),
                    str(len(scores))
                ]
            }
            
            result_df = pd.DataFrame(result)
            output_file = os.path.join(os.path.dirname(input_file), 'test_result.xlsx')
            
            with pd.ExcelWriter(output_file, engine='openpyxl') as writer:
                df.to_excel(writer, sheet_name='原始数据', index=False)
                result_df.to_excel(writer, sheet_name='统计分析', index=False)
            
            print('生成文件路径:', os.path.abspath(output_file))
        else:
            print('无法转换为数值')
    else:
        print('未找到成绩列')
else:
    print('文件不存在')
`;

const pyPath = path.join(sandboxDir, 'test_script.py');
fs.writeFileSync(pyPath, pythonCode);
console.log('Python脚本已创建:', pyPath);

// 运行Python脚本
const { execSync } = require('child_process');
try {
    const result = execSync(`python "${pyPath}"`, { encoding: 'utf8' });
    console.log('\n脚本执行结果:');
    console.log(result);
    
    // 验证结果
    const resultPath = path.join(sandboxDir, 'test_result.xlsx');
    if (fs.existsSync(resultPath)) {
        console.log('\n✅ 测试成功！Excel文件已生成:', resultPath);
    } else {
        console.log('\n❌ 测试失败：文件未生成');
    }
    
} catch (error) {
    console.error('脚本执行失败:', error.message);
    if (error.stderr) console.log('错误输出:', error.stderr.toString());
}
