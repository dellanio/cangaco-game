import sys; sys.path.insert(0, sys.argv[sys.argv.index('--')+1])
import poses
for r in poses.conferir_apoio() + poses.conferir_ritmo(): print('RUIM', r)
print('FIM')
