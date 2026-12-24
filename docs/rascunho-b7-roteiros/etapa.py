import subprocess, sys
clone=r'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1'
arqs=sys.argv[1:]
d=subprocess.run(['git','-C',clone,'diff','--binary','5f53e92a','HEAD','--',*arqs],capture_output=True).stdout
r=subprocess.run(['git','apply','--whitespace=nowarn','--3way','-'],input=d,capture_output=True)
print(r.returncode, r.stderr.decode()[-1500:])
