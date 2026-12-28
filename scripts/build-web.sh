#!/bin/sh
# Builds the moonii web app for Cloudflare (run by `npx wrangler deploy`, see wrangler.jsonc).
# These two values are Supabase's PUBLIC browser settings (the project address and the
# "anon" key). They end up inside the website anyway and are safe to publish. Never put the
# service role key here.
set -e
export EXPO_PUBLIC_SUPABASE_URL="https://netzxoximwfhnfdzielx.supabase.co"
export EXPO_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ldHp4b3hpbXdmaG5mZHppZWx4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ3OTEyNzYsImV4cCI6MjEwMDM2NzI3Nn0.XhhFmPlhOmMHW4LohmnzC03WFHI7HrsYbclocZd2hgY"
npx expo export --clear --platform web --output-dir dist
# Cloudflare Workers handles page routing itself (not_found_handling below), so the old
# Pages-style redirect file is not needed.
rm -f dist/_redirects
