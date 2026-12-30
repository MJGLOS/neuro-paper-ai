#!/bin/zsh
# Mide la Edge Function desplegada (gasta créditos). Uso: eval/medir_funcion.sh archivo.pdf...  (lee la clave anon sin mostrarla)
KEY=$(supabase projects api-keys --project-ref yfnszxyecqwsgncpswqi -o json 2>/dev/null | python3 -c "import json,sys;print(next(k['api_key'] for k in json.load(sys.stdin) if k['name']=='anon'))")
URL=https://yfnszxyecqwsgncpswqi.supabase.co/functions/v1/analyze
for f in "$@"; do
  python3 -c "import base64,json,sys;json.dump({'pdf':base64.b64encode(open(sys.argv[1],'rb').read()).decode()},open('${TMPDIR:-/tmp}/np_body.json','w'))" "$f"
  curl -s -o ${TMPDIR:-/tmp}/np_resp.json -w "%{http_code} %{time_total}s %{size_upload}B" -X POST "$URL" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" --data-binary @${TMPDIR:-/tmp}/np_body.json > ${TMPDIR:-/tmp}/np_code.txt
  echo "$(basename $f): $(cat ${TMPDIR:-/tmp}/np_code.txt) $(python3 -c "import json;d=json.load(open('${TMPDIR:-/tmp}/np_resp.json'));print(d.get('usage') or d)" 2>/dev/null || head -c 200 ${TMPDIR:-/tmp}/np_resp.json)"
done
