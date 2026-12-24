import sys,re,os; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from junta import junta
def lista(a,b):
    x=re.findall(r"'(tools/[^']+)'",a); y=re.findall(r"'(tools/[^']+)'",b); t=[q for q in dict.fromkeys(x+y) if os.path.exists(q)]
    return a[:a.index('[')+1]+', '.join(f"'{q}'" for q in t)+a[a.rindex(']'):]
junta('eslint.config.mjs',[lista])
