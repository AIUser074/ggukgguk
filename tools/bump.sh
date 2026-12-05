#!/bin/sh
# bump the build number everywhere: script ?v=, the inline BUILD check, and version.txt
cd "$(dirname "$0")/.." || exit 1
old=$(cat version.txt | tr -d '\n'); new=$((old+1))
sed -i "s/?v=$old/?v=$new/g; s/const BUILD=$old;/const BUILD=$new;/" index.html
echo "$new" > version.txt; echo "v$old -> v$new"
