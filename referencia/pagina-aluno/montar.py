import json,sys
dados=open(sys.argv[1]).read().replace('<','\\u003c')
html=open('modelo.html').read().replace('/*DADOS*/null', dados)
open(sys.argv[2],'w').write(html)
print(len(html))
