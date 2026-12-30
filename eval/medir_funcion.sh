#!/bin/zsh
# Mide la Edge Function desplegada (gasta créditos y guarda filas en `analyses`).
# La función exige sesión: la clave anon recibe 401. Usa el token de tu sesión en el sitio:
#   en la consola del navegador (con sesión iniciada):
#   copy(JSON.parse(localStorage['sb-yfnszxyecqwsgncpswqi-auth-token']).access_token)
# Uso: NP_TOKEN=<token> eval/medir_funcion.sh archivo.pdf...   (el token dura ~1 hora)
[[ -n $NP_TOKEN ]] || { echo "Falta NP_TOKEN (ver el comentario al inicio de $0)" >&2; exit 1; }
URL=https://yfnszxyecqwsgncpswqi.supabase.co/functions/v1/analyze
T=${TMPDIR:-/tmp}
for f in "$@"; do
  python3 -c "import base64,json,os,sys;json.dump({'pdf':base64.b64encode(open(sys.argv[1],'rb').read()).decode(),'file_name':os.path.basename(sys.argv[1])},open(sys.argv[2],'w'))" "$f" $T/np_body.json
  code=$(curl -s -o $T/np_resp.json -w "%{http_code} %{time_total}s %{size_upload}B" -X POST "$URL" -H "Authorization: Bearer $NP_TOKEN" -H "Content-Type: application/json" --data-binary @$T/np_body.json)
  echo "$(basename $f): $code $(python3 -c "import json,sys;d=json.load(open(sys.argv[1]));print(d.get('id') or d)" $T/np_resp.json 2>/dev/null || head -c 200 $T/np_resp.json)"
done
