#!/usr/bin/env python3
"""Aplica a integração experimental no index.html existente, sem alterar o layout."""
from pathlib import Path
p = Path(__file__).with_name("index.html")
source = p.read_text(encoding="utf-8")
old = "answers[q.key]=value;addBubble(value,'user');surveyIndex++;"
new = "answers[q.key]=value;addBubble(value,'user');if(q.free&&window.pbBuddySurveyReply)window.pbBuddySurveyReply({question:q.q,answer:value,answers:{...answers},nextIndex:surveyIndex+1});surveyIndex++;"
marker = '<script id="pb-three-minute-open-analysis">'
tag = '<script defer src="./buddy-ai-integration.js?v=1"></script>\n'
if source.count(old) != 1 or source.count(marker) != 1:
    raise SystemExit("Estrutura inesperada do index.html. Nenhuma alteração realizada.")
if "buddy-ai-integration.js" in source:
    raise SystemExit("Integração já aplicada.")
updated = source.replace(old,new,1).replace(marker,tag+marker,1)
p.write_text(updated,encoding="utf-8")
print("Integração aplicada ao index.html.")
