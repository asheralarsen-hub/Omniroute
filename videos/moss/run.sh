#!/bin/sh
# run.sh <episode folder> <script> [args]: puts the episode's own files first on the path
here=$(cd "$(dirname "$0")" && pwd); ep=$1; s=$2; shift 2; PYTHONPATH="$here/$ep:$here" exec "${PY:-python3}" "$here/$s" "$@"
