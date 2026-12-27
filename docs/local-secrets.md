# 2026-12-27 — Keep local credentials out of Git

[Support index](Implementation-Support.md)

## Purpose and implementation

The root .gitignore already excluded .env files but missed Spring YAML. It now excludes application.yaml, application.yml, their dashed profiles, application-*.properties and common private key and keystore extensions throughout the project. Shared profiles with those names are also ignored. Keep the tracked api/src/main/resources/application.properties limited to non-secret settings.

## Setup and diagnosis

Follow the [provider setup](../README.md). Next reads SUPADATA_API_KEY from web/.env.local on the server. Restart Next after changing it. Spring does not need this key. Use environment variables for credentials. No migration or new dependency is required.

Run git check-ignore -v web/.env.local api/src/main/resources/application.yaml from the project root. Both should point to the root ignore rules. If a file still appears in Git, use git ls-files to check whether it was already tracked. Ignore rules cannot prevent a forced add or protect values pasted into tracked files.

## Recovery and verification

Revoke and replace any exposed credential immediately. Remove a tracked local file from the index with git rm --cached -- followed by its path and review the staged changes. Old commits retain earlier values. Before reverting these rules, move private settings outside the checkout.

Verified both YAML extensions, Spring profiles, environment files and key file patterns with git check-ignore. No tracked files matched the ignore rules. The configured provider key was absent from reachable Git file history checked before this change.
