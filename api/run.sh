#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
mvn "$@" -q compile dependency:build-classpath -Dmdep.outputFile=target/classpath.txt
exec java -cp "target/classes:$(cat target/classpath.txt)" roam.Roam
