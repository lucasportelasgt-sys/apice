import sys, os
src=open('index.src.html').read()
css=open('style.css').read(); eng=open('engine.js').read(); app=open('app.js').read()
def build(jspdf, autot, stub=''):
    h=src.replace('/*CSS*/',css).replace('/*ENGINE*/',eng).replace('/*APP*/',app)
    h=h.replace('JSPDF_URL',jspdf).replace('AUTOTABLE_URL',autot).replace('<!--TESTSTUB-->',stub)
    return h
os.makedirs('dist',exist_ok=True)
open('dist/index.html','w').write(build('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'))
stub='''<script>window.__saved=[];window.claude={use:async(n)=>n==='downloads'?{save:async({filename,data})=>{window.__saved.push({filename,size:data.size||data.length,blob:data});return{status:'saved'}}}:null};</script>'''
open('dist/test.html','w').write(build('lib/jspdf.umd.min.js','lib/jspdf.plugin.autotable.min.js',stub))
print('ok', os.path.getsize('dist/index.html'))
