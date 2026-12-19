@echo off
for %%I in ("%CD%") do cd /d "%%~sI"
npm exec --prefix api vercel -- dev --yes --listen 3001
