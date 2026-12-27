import json,subprocess,hashlib,platform,sys
from pathlib import Path
def run(*a):return subprocess.check_output(a,text=True).strip()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def data(k):return json.loads(Path('public/data/'+k+'.json').read_text())
m=data('places')
Path('reports/baseline/baseline.json').write_text(json.dumps(dict(commit=run('git','rev-parse','HEAD'),status='workspace originally without .git, tracked tree matches origin/main; local extras excluded',os=platform.platform(),python=sys.version,node=run('node','-v'),npm=run('npm','-v'),hashes={p:sha(p) for p in ['package-lock.json','model/requirements.txt','public/data/places.json','public/data/plans.json','public/data/radii.json','StadtQuelle-Berlin-Web.zip']},version=m['version'],links=['#ziel=reach','#ansicht=compare&von=reach&zu=heat','#ort='+m['sites'][617]['key']],plans=data('plans'),sensitivity=data('radii')),ensure_ascii=False))
