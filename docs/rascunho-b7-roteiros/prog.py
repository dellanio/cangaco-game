# junta um trecho no fim do PROGRESS.md, no final de linha original
import sys
s=open('PROGRESS.md','rb').read().decode('utf8'); nl='\r\n' if '\r\n' in s else '\n'
t=open(sys.argv[1],encoding='utf8').read().replace('\r\n','\n').strip('\n')
open('PROGRESS.md','wb').write((s.replace('\r\n','\n').rstrip('\n')+'\n'+t+'\n').replace('\n',nl).encode('utf8'))
