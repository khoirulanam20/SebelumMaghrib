# cek8.sh <nama>   dijalankan dari dalam salinan kerja. Semua harus 0.
T="$(cygpath -m "$TEMP")/cek-$1"; mkdir -p "$T"; run(){ n=$1; shift; ( "$@" >"$T/$n.log" 2>&1 </dev/null; echo "$n $?" ) & }
run tsc npx tsc --noEmit; run misi npm run cek-misi; run peta npm run cek-peta; run lang npm run cek-langkah; wait
run seb npm run cek-seberang; run suara npm run suara -- --cek; run dialog npm run dialog -- --cek; run build npx vite build --outDir "$T/build" --emptyOutDir; wait; echo "log di $T"
