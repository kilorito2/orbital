#!/usr/bin/env bash
# Lighthouse móvil, 3 corridas seguidas (nunca en paralelo: se pisan la CPU). bash pruebas/lighthouse.sh <bin lighthouse> <salida> <url>
export MSYS_NO_PATHCONV=1
for n in 1 2 3; do
  "$1" "$3" --quiet --output=json --output-path="$2-$n.json" --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless=new --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist" >/dev/null 2>&1
  node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1])),c=r.categories,a=r.audits;console.log(["performance","accessibility","best-practices","seo"].map(k=>k+" "+Math.round(c[k].score*100)).join(" · "),"| FCP",a["first-contentful-paint"].displayValue,"LCP",a["largest-contentful-paint"].displayValue,"TBT",a["total-blocking-time"].displayValue,"CLS",a["cumulative-layout-shift"].displayValue,"peso",Math.round(a["total-byte-weight"].numericValue/1024)+" KB");if(process.argv[2]==="3")for(const k of Object.keys(c))for(const x of c[k].auditRefs)if(x.weight&&a[x.id].score!==null&&a[x.id].score<0.9)console.log("  ·",k,x.id,a[x.id].displayValue||"")' "$2-$n.json" $n
done
